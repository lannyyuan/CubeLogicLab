<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.**

**English** · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

An interactive laboratory for exploring cube logic and spatial reasoning through play. Learn why different paths can reach the same solved state, rather than simply following moves.

[Try online](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Start

Download the single HTML file and open it in a current Chromium browser. No installation or network is required for the tested offline learning and solver functions. The interface is available in English and Simplified Chinese. For modular development, serve `dist/` with Python 3.

English is the default on first launch; the Chinese/English language choice is retained when browser storage is available.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## What you can do

Explore synchronized nine-ring and 3D cube views; camera rotation is independent of cube state. Revisit states, create branches, replay moves, compare LBL, CFOP and shortest-path search using the same HTM metric, and learn from the current state. The built-in example yields 124 / 57 / 4 HTM; this is one verified case, not a universal guarantee. Enter colors manually or review reconstruction from two opposite-corner photos, processed locally. Export/import cases for reuse. Compatible GAN devices can use beta Web Bluetooth.

![Screenshots: Lab, keyboard guide, route comparison, learning.](assets/routes.png)

## Controls

Open the ! keyboard reference; each key performs a quarter turn, and an apostrophe indicates the inverse. Arrow keys navigate history and branches; Page Up / Page Down select chapters where available; Escape closes the reference.

| Key | Move |
|---|---|
| Q / W | F' / F |
| A / S | S' / S |
| Z / X | B / B' |
| E / R | U' / U |
| D / F | E / E' |
| C / V | D / D' |
| T / Y | R' / R |
| G / H | M / M' |
| B / N | L / L' |

![18 keys · 9 layers](assets/keyboard.png)

## Learning

Choose Learn or start a lesson from a supported experiment state. Compare the expected and current cube, practice the moves, and follow checkpoints.

![Cube Logic Lab · Learn](assets/learning.png)

## Architecture and limits

The model and UI run in the browser; solvers run in workers. The single HTML embeds all runtime assets, including pruning tables. The HUD distinguishes proven optimal results from estimates. Arbitrary states are not guaranteed a globally optimal solution. Version 0.6.10 passed 38 modular regression suites; the offline package has separate Chromium tests. GAN hardware testing was owner-reported on the modular build; the single-file release is not independently hardware-certified. Web Bluetooth requires a supported browser, device, and secure context; native Safari/iOS and low-end-device performance are not certified. A landscape keyboard-focus limitation is known.

## Develop and build

The modular source is in `dist/`. See the build guide for pinned dependencies, single-file packaging and smoke tests.

[Build guide](docs/BUILD.md)

## Credits and licensing

Thanks to the maintainers and contributors of these projects:

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — cube model and ring-view foundation.
- [cubejs](https://github.com/ldez/cubejs) — solver and pruning tables.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL and CFOP solver adapters.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — smart-cube communication.

Original upstream notices are retained. The bundled dependencies keep their respective licenses. See the notices for provenance and applicable terms.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
