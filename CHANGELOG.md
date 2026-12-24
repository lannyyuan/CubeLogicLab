# Changelog

## 0.6.12

- Pair the nine rings and 3D view below chapter steps, animate turns together and keep the keyboard available in practice.
- Add Starter lessons, six-face photo review and an optional Rust/WASM solver in the modular app.
- Re-read GAN state on reconnect. The original GAN 356 i Carry (Gen2) can accept a reviewed photo state after explicit confirmation. Matching states skip the write.
- Update the standalone HTML and exercise offline learning, case transfers and the three routes. The built-in example now gives 86 / 57 / 4 HTM for LBL, CFOP and search.

## 0.6.11

- English is the default for new browser profiles in Lab and Learn; existing saved Chinese preferences are honored.
- Rebuild the standalone bilingual HTML for this version. No solver or GAN algorithm changes.

## 0.6.10

- Interactive eighteen-key reference for nine cube layers, with live rotation feedback.
- Chinese-first interface and English language switch; corrected English state and branch counts.
- Compact remaining-distance HUD, verified result cache and adaptive background evaluation; stale-model guard.
- Synchronized 3D and nine-ring views, history branches, three solver routes and guided learning.
- GAN beta integration, reconnect and calibration-state handling.
- Fixed mobile keyboard focus scrolling in the reference; landscape keyboard focus remains a known minor limitation.
- Standalone single HTML packaging with embedded workers, tables, learning interface and license notices.

The modular build passed 38 regression suites. The standalone file has separate offline Chromium validation. Native Safari/iOS and low-end-device performance are not certified; the owner's physical GAN check applies to the modular build.
