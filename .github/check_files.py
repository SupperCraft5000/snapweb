#!/usr/bin/env python3
"""Reject every file that cannot be read in a review.

Only text and images are allowed. Everything else (programs, libraries, archives, ...) is an error,
unless it's listed in KNOWN_FILES with its checksum. Usage: check_files.py [directory]
"""

import hashlib
import re
import subprocess
import sys
from pathlib import Path

KNOWN_FILES = {
    # Icon and silent sound of the original project
    "public/favicon.ico": "0a2b1fcc2826a0c8fe8ac76422e5e15121180ce6333cac22d7c8109e287bb781",
    "src/assets/10-seconds-of-silence.mp3": "8d0ffce3eaa1a14489d3cd3745c9ac35652f2af7562a81ca45ff925256332a16",
}
# Start and end of the allowed image types. The end is checked, because other data could be appended to an image.
IMAGES = {
    ".png": (b"\x89PNG\r\n\x1a\n", b"IEND\xaeB`\x82"),
    ".jpg": (b"\xff\xd8\xff", b"\xff\xd9"),
    ".jpeg": (b"\xff\xd8\xff", b"\xff\xd9"),
    ".gif": (b"GIF8", b"\x3b"),
}
# Characters that show code in another order than it's executed, or that are not visible at all
HIDDEN = re.compile("[\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069]")
MAX_LINE = 5000


def check(name: str, mode: str, data: bytes) -> str:
    """Return the reason why a file is rejected, or an empty string"""
    if mode == "160000":
        return "submodules are not allowed"
    if mode == "120000":
        return "symbolic links are not allowed"
    if name in KNOWN_FILES:
        return "" if hashlib.sha256(data).hexdigest() == KNOWN_FILES[name] else "known file was changed"
    image = IMAGES.get(Path(name).suffix.lower())
    if image:
        if not data.startswith(image[0]):
            return "is not an image of this type"
        return "" if data.endswith(image[1]) else "has additional data after the image"
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return "is neither text nor an allowed image"
    if re.search("[\x00-\x08\x0e-\x1f]", text):
        return "contains control characters"
    match = HIDDEN.search(text)
    if match:
        return f"contains the hidden character U+{ord(match.group()):04X}"
    if name.lower().endswith(".svg"):
        # Drawings have long lines, but must not contain code
        return "is a drawing with a script" if re.search(r"<script|\son\w+\s*=|javascript:", text, re.IGNORECASE) else ""
    if any(len(line) > MAX_LINE for line in text.splitlines()):
        return f"has a line with more than {MAX_LINE} characters"
    return ""


def main() -> int:
    """Check all files of the current commit"""
    root = sys.argv[1] if len(sys.argv) > 1 else "."

    def git(*args: str) -> bytes:
        return subprocess.run(["git", "-C", root, *args], check=True, stdout=subprocess.PIPE).stdout

    errors = count = 0
    for entry in git("ls-tree", "-r", "-z", "HEAD").decode("utf-8").split("\0")[:-1]:
        info, name = entry.split("\t", 1)
        mode, kind, sha = info.split()
        reason = check(name, mode, git("cat-file", "blob", sha) if kind == "blob" else b"")
        count += 1
        if reason:
            errors += 1
            print(f"REJECTED: {name!a} {reason}")
    print(f"{count} files checked, {errors} rejected")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
