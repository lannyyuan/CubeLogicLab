# Third-party notices — Cube Logic Lab V0.6.10

The project derives from open-source work. The original MIT copyright and full license are retained in `LICENSE` and `dist/LICENSE`. Each bundled component retains its own license. This inventory describes the actual static application rather than the older upstream distribution.

| Component | Contribution / location | License and provenance |
|---|---|---|
| [neichen/cube-solver](https://github.com/neichen/cube-solver) | Original model and visualization foundation, including model and core helpers | MIT; Nei Chen; upstream commit `1e8fa85acd1012e0a7d01616990e7be39ba21028`; [original license](LICENSE) |
| [cubejs](https://github.com/ldez/cubejs) | `dist/vendor/cube.js`, `solve.js`, precomputed pruning tables | MIT; Petri Lehtinen and Ludovic Fernandez; [license](dist/vendor/cubejs-LICENSE). Inherited solver modification adds a deadline and reports no solution rather than crashing. |
| [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) | LBL / CFOP bundled solvers and adapted teaching and face-grid logic | MIT; `74b66ff2182d101805f38bca18dcc5276c3cb90c`; [license](dist/vendor/lbl-duct/LICENSE), adapters and reproducible patch scripts retained. |
| [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) | GAN beta BLE connection, bundled in `dist/vendor/gan/gan-web-bluetooth.mjs` | MIT; Andy Fedotov; checked upstream commit `65173e2cdd0fa38ef384f237f6da8d76c177ed1e`, package manifest 3.0.2; [license](dist/vendor/gan/GAN-LICENSE.txt) |
| [aes-js](https://github.com/ricmoo/aes-js) | Bundled GAN crypto dependency | MIT; Richard Moore; upstream lock 3.1.2; [license](dist/vendor/gan/AES-LICENSE.txt) |
| [RxJS](https://github.com/ReactiveX/rxjs) | Bundled GAN observable dependency | Apache-2.0; upstream lock 7.8.1; [license](dist/vendor/gan/RXJS-LICENSE.txt) |
| [tslib](https://github.com/microsoft/tslib) | Runtime TypeScript helpers included in GAN bundle | 0BSD; Microsoft Corporation; upstream lock 2.6.3; [license](dist/vendor/gan/TSLIB-LICENSE.txt) |

GAN dependency versions above are from the pinned upstream lockfile; the existing bundle has not been independently rebuilt for byte-identical verification. Its source comments confirm the four included components. The single-file packager embeds all applicable license texts. Upstream rights and copyright statements are not replaced by project branding.

The nine-ring visualization inherits the upstream acknowledgment of the animations by [@jagarikin](https://x.com/jagarikin) and their discovery through [@UnicornBitcoin](https://x.com/UnicornBitcoin). The original historical notice is retained in [docs/UPSTREAM-NOTICES.md](docs/UPSTREAM-NOTICES.md); it describes additional assets in the old upstream project, not the current release. No claim of endorsement or affiliation with GAN or other brands is made.

Cube Logic Lab contributions are licensed under MIT, Copyright (c) 2026 lannyyuan. The original Nei Chen copyright and third-party license terms remain intact. The project owner authorizes public distribution of the project logo, product screenshots and standalone HTML. This distribution authorization does not grant trademark rights.
