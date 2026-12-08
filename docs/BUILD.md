# Build and run

## Run the application

Open the released `CubeLogicLab-v0.6.10.html` in a current Chromium browser. The standalone file contains the Lab, Learning, Chinese/English UI, scripts, CSS, workers, pruning tables and license notices. The tested offline functions require no other files.

For modular development, run `python3 -m http.server 8000 --directory dist` from the repository root and visit http://localhost:8000/. Web Bluetooth requires a supported device, browser and secure context. This release does not assert hardware compatibility for all platforms.

## Generate the single-file release

Requirements: Node.js 22 (tested 22.23.3), npm, and the pinned esbuild package. Use the lockfile.

```sh
npm ci
npm run build
```

The build embeds the existing, checked-in distribution without rebuilding the solvers. It does not need a private development folder. The output is `CubeLogicLab-v0.6.10.html`. A clean build is deterministic for the same input bytes and esbuild version.

## Rebuild the LBL and CFOP bundles

Requires Git, Node.js and tar. Clone the MIT-licensed upstream and make the pinned commit available:

```sh
git clone https://github.com/ductm54/rubik_solver.git upstream/lbl-duct
git -C upstream/lbl-duct checkout 74b66ff2182d101805f38bca18dcc5276c3cb90c
npm run build:solvers
npm run build
```

The adapter sources in `vendor-src/lbl-duct/` and the build scripts specify the modifications applied to the pinned upstream. The original source checkout is not modified. Rebuilding the existing GAN bundle is not included in this build procedure; the shipped bundle and its license files are preserved.

## Test the offline release

```sh
npx playwright install chromium
npm test
```

The test copies the single HTML to an isolated temporary directory, disables network access, verifies the three solver routes, eighteen-key mapping, history, language switching and embedded lesson handoff. It checks for HTTP requests and page errors. These smoke tests are not the entire internal 38-suite regression or a hardware certification. The low-priority landscape focus issue and native Safari/iOS gaps remain known limitations.
