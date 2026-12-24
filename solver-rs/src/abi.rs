//! One synchronous instance per dedicated worker. Pointers are offsets into
//! owned, fixed-size buffers. JS must refresh views after any call that grows memory.
use super::{balls::*, check, deep, state::*};
use std::cell::RefCell;
#[link(wasm_import_module = "clock")]
extern "C" {
    fn now() -> f64;
}
#[derive(Default)]
struct Engine {
    io: [u8; 32],
    target: Option<Ball>,
    tables: deep::Tables,
    cert: Vec<u8>,
    nodes: u32,
}
thread_local! {static ENGINE:RefCell<Engine>=RefCell::new(Engine::default());}
#[no_mangle]
pub extern "C" fn abi_version() -> u32 {
    1
}
#[no_mangle]
pub extern "C" fn io() -> *mut u8 {
    ENGINE.with_borrow_mut(|e| e.io.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn nodes() -> u32 {
    ENGINE.with_borrow(|e| e.nodes)
}
#[no_mangle]
pub extern "C" fn cert_len() -> usize {
    ENGINE.with_borrow(|e| e.cert.len())
}
#[no_mangle]
pub extern "C" fn cert_ptr() -> *const u8 {
    ENGINE.with_borrow(|e| e.cert.as_ptr())
}
#[no_mangle]
pub extern "C" fn table(i: usize, n: usize) -> *mut u32 {
    ENGINE.with_borrow_mut(|e| {
        if i >= 12 || n != deep::ROWS.get(i).copied().unwrap_or(deep::PDB2) {
            return std::ptr::null_mut();
        }
        e.tables[i].resize(n, 0);
        e.tables[i].as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn warm() -> i32 {
    ENGINE.with_borrow_mut(|e| {
        if e.target.is_none() {
            let b = goal_ball();
            if !check::ball(&b, GOAL, 4) {
                return -1;
            }
            e.target = Some(b)
        }
        0
    })
}
#[no_mangle]
pub extern "C" fn exact(export: u32) -> i32 {
    if warm() != 0 {
        return -1;
    }
    ENGINE.with_borrow_mut(|e| {
        e.cert.clear();
        let s = State(e.io[..20].try_into().unwrap());
        if !s.valid() {
            return -1;
        }
        let b = e.target.as_ref().unwrap();
        let (a, p) = solve(s, b);
        let r = if a.len() == 1 { 0 } else { 4 };
        if !check::ball(&a, s, r) || !check::claim(&a, b, s, p.as_deref(), r + 4) {
            return -1;
        }
        if export != 0 {
            e.cert = check::encode(s, r, &a, 4, b, p.as_deref())
        }
        e.nodes = a.len() as u32;
        if let Some(path) = p {
            e.io[..path.len()].copy_from_slice(&path);
            path.len() as i32
        } else {
            -2
        }
    })
}
#[no_mangle]
pub extern "C" fn two_phase(cap: usize, deadline: f64) -> i32 {
    ENGINE.with_borrow_mut(|e| {
        let c =
            std::array::from_fn(|i| u16::from_le_bytes([e.io[i * 2], e.io[i * 2 + 1]]) as usize);
        match deep::search(&e.tables, c, cap, || unsafe { now() } >= deadline) {
            Ok((path, num)) => {
                e.nodes = num;
                e.io[..path.len()].copy_from_slice(&path);
                path.len() as i32
            }
            Err(deep::Stop::Timeout) => -3,
            Err(deep::Stop::NoSolution) => -4,
            Err(deep::Stop::Invalid) => -1,
        }
    })
}
