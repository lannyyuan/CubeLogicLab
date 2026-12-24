#[cfg(target_arch = "wasm32")]
mod abi;
pub mod balls;
pub mod check;
pub mod deep;
pub mod judge {
    include!(concat!(env!("OUT_DIR"), "/judge.rs"));
    #[test]
    fn shared_functions() {
        for a in 0..=255u8 {
            for b in 0..=255u8 {
                assert_eq!(meet(a, b), a.min(b));
                assert_eq!(tighten(a, b), a.max(b));
            }
        }
    }
}
pub mod state;
#[cfg(test)]
mod tests {
    use super::{balls::*, check::*, state::*};
    #[test]
    fn reachability_and_shortest() {
        let b = goal_ball();
        assert_eq!(b.len(), 46741);
        assert!(ball(&b, GOAL, 4));
        let mut hist = [0; 5];
        for v in b.values() {
            hist[v.d as usize] += 1
        }
        assert_eq!(hist, [1, 18, 243, 3240, 43239]);
        let mut s = GOAL;
        for (i, m) in [0, 3, 6, 9, 12, 15, 0, 3, 6].iter().enumerate() {
            s = s.turn(*m);
            let (a, p) = solve(s, &b);
            let r = if a.len() == 1 { 0 } else { 4 };
            let bytes = encode(s, r, &a, 4, &b, p.as_deref());
            let target = if i < 8 {
                Verdict::Exact(i as u8 + 1)
            } else {
                Verdict::AtLeast(9)
            };
            assert_eq!(verify(&bytes, s), Some(target));
        }
    }
    #[test]
    fn tamper() {
        let s = GOAL.turn(0);
        let mut a = expand(s, 1);
        let b = expand(GOAL, 1);
        let p = [2];
        let bytes = encode(s, 1, &a, 1, &b, Some(&p));
        assert_eq!(verify(&bytes, s), Some(Verdict::Exact(1)));
        for i in [0, 4, 24, 26, 27, 28, 32, 52, 53, bytes.len() - 1] {
            let mut bad = bytes.clone();
            bad[i] ^= 4;
            assert_eq!(verify(&bad, s), None);
        }
        assert!(verify(&bytes[..bytes.len() - 1], s).is_none());
        assert!(!claim(&a, &b, s, Some(&[2, 3, 5]), 4));
        a.remove(&s.turn(3));
        assert!(!ball(&a, s, 1));
    }
}
