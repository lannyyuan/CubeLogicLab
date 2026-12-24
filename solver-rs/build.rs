// A deliberately tiny shared subset, not a general Rattle compiler.
// Keep signatures and bodies verbatim. Refuse unexpected contract layouts.
use std::{env, fs, path::PathBuf};
fn main() {
    let source = "../verification/rattle/src/lib.rt";
    println!("cargo:rerun-if-changed={source}");
    let rt = fs::read_to_string(source).unwrap();
    let mut rust = String::new();
    let mut count = 0;
    for line in rt.lines() {
        if line == "#[total]" {
            continue;
        }
        if line.starts_with("    ensures { ") && line.ends_with(" }") {
            count += 1;
            continue;
        }
        rust.push_str(line);
        rust.push('\n');
    }
    assert_eq!(count, 2);
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("judge.rs"),
        rust,
    )
    .unwrap();
}
