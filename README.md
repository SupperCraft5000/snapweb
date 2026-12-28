# Snapweb

![Snapweb on three phones](doc/img/hero.jpg)

Web client for [Snapcast](https://github.com/snapcast/snapcast), for phones and
desktops, in English and German, light and dark.

> This is an unofficial fork of [snapcast/snapweb](https://github.com/snapcast/snapweb)
> with a new interface. It is offered to the original project in
> [pull request 169](https://github.com/snapcast/snapweb/pull/169).
> Please report problems with this version [here](https://github.com/SupperCraft5000/snapweb/issues), not to the original project.

## Install

Download `snapweb-<version>.tar.gz` from the
[Releases](https://github.com/SupperCraft5000/snapweb/releases) to your snapserver host, then:

```bash
tar -xzf snapweb-*.tar.gz
cd snapweb-*/
sudo sh install.sh
```

The script copies the files to `/usr/local/share/snapweb-fork`, changes `doc_root`
in `/etc/snapserver.conf` and restarts snapserver, which **stops running music for
a moment**. The interface of your package is left alone; `sudo sh install.sh remove`
brings it back. For Docker or other systems, unpack the zip archive and point
`[http] doc_root` to it.

[Website](https://suppercraft5000.github.io/snapweb/) · [Webseite auf Deutsch](https://suppercraft5000.github.io/snapweb/de.html)

## Features

- Rooms with source, title, playback and volume, for one speaker or the whole group
- Groups with a name of their own
- Latency in small steps, audible right away
- Listen in the browser, on request with autoplay (off by default)
- Rename and delete devices, with undo
- Readable source names and a link to the player of a source
- Login for servers with `[authorization]`

## User interface

[Guide](doc/ui.md) · [Anleitung auf Deutsch](doc/ui.de.md)

| Rooms | Groups and latency | Listening and login |
|---|---|---|
| [![Every room at a glance](doc/img/rooms.jpg)](doc/ui.md#rooms) | [![Group, name, fine-tune](doc/img/groups.jpg)](doc/ui.md#groups-and-latency) | [![Listen and lock](doc/img/login.jpg)](doc/ui.md#password) |

## Develop

1. Add your snapserver host as a local environment var
    ```bash
    echo 'VITE_APP_SNAPSERVER_HOST = localhost:1780' > .env.local
    ```
1. Install dependencies
    ```bash
    npm ci
    ```
1. Run local web server and watcher
    ```bash
    npm run dev
    ```

To work without a snapserver, run the simulated one with sample data:
`node dev/mock-server.mjs`, or with a login `node dev/mock-server.mjs --auth`.

The pictures in `doc/img` show the real page with this sample data. To render
them again, run the simulated server twice (`PORT=1781` with `--auth`) and
`npm run dev -- --host 127.0.0.1 --port 5199`, then
`node dev/pictures.mjs <path to Chrome or Edge>`.

### Tests

`npm run build`, then `npm test`. The tests open the built page in the installed Chrome
and use a simulated snapserver, so they need neither speakers nor a server. On GitHub they
run for every push, there also with WebKit, the engine of Safari, in the size of an iPhone.

## Build for production

1. Install dependencies: `npm ci`
1. Build: `npm run build`
1. Copy the created `dist` directory to some path on your snapserver host and
   let the `[http] doc_root` in your `snapserver.conf` point to it
1. Restart `snapserver` and navigate with a browser to
   `http://<snapserver host>:1780`
1. Enjoy :)

Prebuilt versions of this fork are in [Releases](https://github.com/SupperCraft5000/snapweb/releases).

## Setup as WebApp

On Android open `http://<snapserver host>:1780` in Chrome and select in the menu
`Add to homescreen`

## Contributing

Help is welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). This fork depends on one person
at the moment, so we are looking for [maintainers and testers](MAINTAINERS.md)
([Deutsch](doc/maintainers.de.md)). Please report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Contributors

This fork does not collect donations. If you like Snapcast, you can support Johannes Pohl,
the developer of the original project, via [PayPal](https://www.paypal.me/badaix).

Thank you to everyone whose work is part of this fork:

- **Original project:** [Johannes Pohl](https://github.com/badaix) and [all contributors of Snapweb](https://github.com/snapcast/snapweb/graphs/contributors)
- **Code:** [xn101de](https://github.com/xn101de) ([PR 166](https://github.com/snapcast/snapweb/pull/166)), [FelipeTrost](https://github.com/FelipeTrost) ([PR 130](https://github.com/snapcast/snapweb/pull/130), [PR 131](https://github.com/snapcast/snapweb/pull/131))
- **Ideas:** [W-Floyd](https://github.com/W-Floyd) ([PR 160](https://github.com/snapcast/snapweb/pull/160)), [bethesque](https://github.com/bethesque) ([PR 163](https://github.com/snapcast/snapweb/pull/163)), [acfischer42](https://github.com/acfischer42) ([PR 168](https://github.com/snapcast/snapweb/pull/168))
