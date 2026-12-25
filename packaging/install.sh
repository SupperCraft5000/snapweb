#!/bin/sh
# Installs this Snapweb build next to the one of your snapserver package.
#   sudo sh install.sh          install or update
#   sudo sh install.sh remove   go back to the previous interface
# CONF=/path/to/snapserver.conf and TARGET=/some/folder change the defaults.
set -eu
CONF=${CONF:-/etc/snapserver.conf}
TARGET=${TARGET:-/usr/local/share/snapweb-fork}
MARK='#snapweb-fork# '
HERE=$(cd "$(dirname "$0")" && pwd)
OLD=$(mktemp)
NEW=$(mktemp)
trap 'rm -f "$OLD" "$NEW"' EXIT

die() { echo "$1" >&2; exit 1; }

# Value of a key in [http], empty if it is not set
setting() {
  awk -F= -v key="$1" '
    /^\[/ { http = ($0 ~ /^\[http\]/); next }
    http { k = $1; gsub(/[ \t]/, "", k); if (k == key) { v = $2; gsub(/[ \t\r]/, "", v); print v; exit } }' "$CONF"
}

restart() {
  if ! command -v systemctl >/dev/null 2>&1; then
    echo "No systemd here: please restart snapserver yourself."
    return 0
  fi
  systemctl restart snapserver || return 1
  port=$(setting port); port=${port:-1780}
  i=0
  while [ $i -lt 15 ]; do
    sleep 1; i=$((i+1))
    systemctl is-active --quiet snapserver || continue
    [ "$(setting enabled)" = false ] && return 0
    command -v bash >/dev/null 2>&1 || return 0
    bash -c "</dev/tcp/127.0.0.1/$port" 2>/dev/null && return 0
  done
  return 1
}

# Write the new configuration, restart, and undo it if the server does not start
apply() {
  cp "$CONF" "$OLD"
  cat "$NEW" > "$CONF"
  if restart; then return 0; fi
  echo "snapserver does not start, restoring the previous configuration." >&2
  cat "$OLD" > "$CONF"
  restart || true
  exit 1
}

[ -f "$CONF" ] || die "$CONF not found. Set CONF=/path/to/snapserver.conf"
[ -w "$CONF" ] || die "$CONF is not writable. Run this script as root."

if [ "${1:-}" = remove ]; then
  awk -v line="doc_root = $TARGET" -v mark="$MARK" '
    $0 == line { next }
    index($0, mark) == 1 { print substr($0, length(mark) + 1); next }
    { print }' "$CONF" > "$NEW"
  apply
  echo "The previous interface is active again. The files are still in $TARGET."
  exit
fi
[ $# -eq 0 ] || die "Usage: sh install.sh [remove]"

grep -q '^\[http\]' "$CONF" || die "No [http] section in $CONF, nothing changed."
[ -f "$HERE/snapweb/index.html" ] || die "The folder snapweb is missing next to this script."
if [ -e "$TARGET" ] && [ ! -f "$TARGET/.snapweb-fork" ]; then
  die "$TARGET exists and was not made by this script, nothing changed."
fi

rm -rf "$TARGET.new"
mkdir -p "$TARGET.new"
cp -R "$HERE/snapweb/." "$TARGET.new/"
: > "$TARGET.new/.snapweb-fork"
chmod -R u=rwX,go=rX "$TARGET.new"
rm -rf "$TARGET"
mv "$TARGET.new" "$TARGET"

[ -f "$CONF.before-snapweb-fork" ] || cp -p "$CONF" "$CONF.before-snapweb-fork"
awk -v line="doc_root = $TARGET" -v mark="$MARK" '
  /^\[/ { http = ($0 ~ /^\[http\]/); print; if (http) print line; next }
  http && $0 == line { next }
  http && /^[ \t]*doc_root[ \t]*=/ { print mark $0; next }
  { print }' "$CONF" > "$NEW"
apply
echo "Done: the new interface is active, files in $TARGET."
echo "To go back: sh install.sh remove"
