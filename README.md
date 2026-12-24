<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

[**v0.6.12 · R12.2**](https://github.com/lannyyuan/CubeLogicLab/releases/tag/v0.6.12)

**Play. Reason. Discover.**

**English** · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

Turn a 3×3 cube and watch the same move in the nine rings and the 3D view. Compare three solutions from one starting position, then practice a chapter with a virtual or connected cube.

[Try online](https://cube.lanny-aistudio.chatgpt.site/) · [Offline HTML · 0.6.12](https://github.com/lannyyuan/CubeLogicLab/releases/download/v0.6.12/CubeLogicLab-v0.6.12.html) · [GAN calibration](#gan-calibration) · [Changelog](CHANGELOG.md)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Start

For GAN, open the [HTTPS app](https://cube.lanny-aistudio.chatgpt.site/) in a browser with Web Bluetooth. For offline practice, download the [standalone HTML](https://github.com/lannyyuan/CubeLogicLab/releases/download/v0.6.12/CubeLogicLab-v0.6.12.html) and open it in Chromium. The interface starts in English and remembers your choice of English or Simplified Chinese when browser storage is available.

To run the modular app locally, start this command in the repository root and visit [localhost](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

## What you can do

- **Explore** a position with the keyboard, mouse or cube. Rotate the camera independently, branch from a previous state, replay moves, and export or import cases.
- **Compare** layer-by-layer (LBL), CFOP and shortest-path search. The built-in example gives **86 / 57 / 4 HTM** respectively. A half turn counts as one move. Only results explicitly marked as proven are known to be optimal.
- **Practice** with Starter or select an LBL chapter and choose **Learn current step**. The rings and 3D view move together below the steps.
- **Reconstruct** a position by entering colors, photographing each face, or taking two opposite-corner photos. Images are processed locally. Ordinary photo import creates a case without writing to the cube.

![Lab, keyboard guide, route comparison and learning](assets/routes.png)

## GAN calibration

Use **Connect GAN** or **GAN live** to open the device panel. Disconnect CubeStation and other clients first. Try Chrome on Mac or Bluefy on iPad with the HTTPS app. Photo write-back targets the original **GAN 356 i Carry** with the Gen2 protocol.

**If the display falls behind**, stop turning and choose **⟳ Check cube**. This reads the state stored by GAN. If the colors match the physical cube, resume practice.

**If the stored state is wrong**, you can correct it without solving the cube first.

1. Choose **Calibrate from six photos**. Photograph each face straight on. Rotate the entire cube between shots and keep all layers fixed until verification finishes.
2. Review the colors and orientation. Correct uncertain stickers and choose **Select state · final review**. Pair if prompted.
3. Compare the two nets against the physical cube, white on top and green in front. A legal position can still be the wrong one. Confirm only after checking all six faces.
4. Choose **Write once and sync** if the states differ. **Start live sync** skips the write when they match. Wait for **GAN live**, then turn one face and turn it back.

The app checks consecutive reads before and after a write and keeps previous cases. If interrupted, reconnect and check the stored state before retrying. Use **Reset State · Solved** only when all six faces are physically solved.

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

For a physical run, complete each chapter on the cube and compare the result at the checkpoint. If you take a different path, solve again from the current state.

![Cube Logic Lab · Learn](assets/learning.png)

## Architecture and limits

Solvers run in browser workers. The offline build embeds the JavaScript solvers and pruning tables. Use the modular app for the optional Rust/WASM solver and the GAN session history page. The offline build is tested in Chromium. Automated calibration tests use simulated device events and do not certify a particular browser, firmware or physical cube.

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
