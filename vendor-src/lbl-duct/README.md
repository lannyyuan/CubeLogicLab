# Beginner solver bundle

The adapter uses MIT-licensed [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) at `74b66ff2182d101805f38bca18dcc5276c3cb90c` and esbuild `0.28.2`. From the repository root, run:

```sh
node tools/build-lbl.cjs
```

The build reads the pinned Git objects from the repository-relative upstream checkout and uses the pinned esbuild package. A positional output path and the LBL_UPSTREAM, LBL_ESBUILD, and LBL_RUN_DIR environment variables support independent rebuilding.

The build captures the pinned solver's localization keys, parameters, and original segment boundaries in the temporary archive. First-layer corner candidates expose their selected setup and insertion while the original move simplification still generates the legacy route. Each solve verifies equality of the two representations. The installed upstream checkout is read-only during the build.
