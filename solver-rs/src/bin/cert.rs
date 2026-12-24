use cube3_solver::{balls::*, check, state::*};
use std::{
    env, fs,
    io::{Read, Write},
};
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<_> = env::args().skip(1).collect();
    if args.len() != 3 {
        return Err("usage: cert make4|make5|verify 'U R2 F' file.c3v1".into());
    }
    let mut s = GOAL;
    for tok in args[1].split_whitespace() {
        let m = (0..18u8)
            .find(|&i| {
                format!(
                    "{}{}",
                    b"URFDLB"[(i / 3) as usize] as char,
                    ["", "2", "'"][(i % 3) as usize]
                ) == tok
            })
            .ok_or("unsupported move")?;
        s = s.turn(m);
    }
    let file = &args[2];
    let buf = match args[0].as_str() {
        "verify" => {
            let mut b = vec![];
            fs::File::open(file)?.take(28_000_001).read_to_end(&mut b)?;
            b
        }
        "make4" | "make5" => {
            let r = if args[0] == "make4" { 4 } else { 5 };
            let a = expand(s, r);
            let b = expand(GOAL, r);
            let path = shortest(&a, &b);
            println!("radius={r} counts={},{} path={path:?}", a.len(), b.len());
            check::encode(s, r, &a, r, &b, path.as_deref())
        }
        _ => return Err("unknown command".into()),
    };
    let verdict = check::verify(&buf, s).ok_or("invalid certificate")?;
    if args[0] != "verify" {
        fs::File::create_new(file)?.write_all(&buf)?;
    }
    println!("{verdict:?} bytes={}", buf.len());
    Ok(())
}
