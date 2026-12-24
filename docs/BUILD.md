# Build and run

## Run the application

Open the released `CubeLogicLab-v0.6.12.html` in a current Chromium browser. The standalone file contains the Lab, Learning, Chinese/English UI, scripts, CSS, workers, pruning tables and license notices. The tested offline functions require no other files.

For modular development, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` from the repository root and visit http://localhost:8000/. Web Bluetooth requires a supported device, browser and secure context. This release does not assert hardware compatibility for all platforms.

## Generate the single-file release

Requirements: Node.js 22 (tested 22.23.3), npm, and the pinned esbuild package. Use the lockfile.

```sh
npm ci
npm run build
```

The build embeds the existing, checked-in distribution without rebuilding the solvers. It does not need a private development folder. The output is `CubeLogicLab-v0.6.12.html`. A clean build is deterministic for the same input bytes and esbuild version.

## Rebuild the LBL and CFOP bundles

Requires Git, Node.js and tar. Clone the MIT-licensed upstream and make the pinned commit available:

```sh
git clone https://github.com/ductm54/rubik_solver.git upstream/lbl-duct
git -C upstream/lbl-duct checkout 74b66ff2182d101805f38bca18dcc5276c3cb90c
npm run build:solvers
npm run build
```

The adapter sources in `vendor-src/lbl-duct/` and the build scripts specify the modifications applied to the pinned upstream. The original source checkout is not modified. Rebuilding the existing GAN bundle is not included in this build procedure; the shipped bundle and its license files are preserved.

## Test the application

Use the installed Chromium browser from Playwright. The offline test starts from a temporary directory with the network disabled. It checks the built-in solver results (86 / 57 / 4 HTM), English and Chinese, the keyboard, case transfers, the embedded lesson and the first Starter chapter.

```sh
npx playwright install chromium
npm test
node --test tests/gan-photo.test.mjs
```

With the modular server running on port 8000, run the chapter layout and animation checks in a second terminal.

```sh
TEST_URL=http://127.0.0.1:8000/ node tests/r11-chapter.e2e.cjs
```

The modular app uses JavaScript by default. Open [the WASM variant](http://localhost:8000/?solver=wasm) to try the checked-in solver binary. Rust sources live in `solver-rs/`. The standalone build uses JavaScript and omits the separate GAN session history page.

The GAN tests simulate device reads, turns and interrupted writes. For a hardware check, use a supported device over HTTPS or localhost and follow the [calibration guide](../README.md#gan-calibration). Never mark an unsolved physical cube as solved.
