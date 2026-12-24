//! Cubie order follows the project's cube.js. A full key stores identity and
//! orientation, not a truncated rank. Faces are U,R,F,D,L,B; moves are HTM.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Ord, PartialOrd)]
pub struct State(pub [u8; 20]);
pub const GOAL: State = State([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
// Four destination indices per face, each receiving the preceding cubie.
const CORNERS: [[usize; 4]; 6] = [
    [0, 1, 2, 3],
    [0, 3, 7, 4],
    [0, 4, 5, 1],
    [4, 7, 6, 5],
    [1, 5, 6, 2],
    [2, 6, 7, 3],
];
const EDGES: [[usize; 4]; 6] = [
    [0, 1, 2, 3],
    [0, 11, 4, 8],
    [1, 8, 5, 9],
    [4, 7, 6, 5],
    [2, 9, 6, 10],
    [3, 10, 7, 11],
];
const TWIST: [[u8; 4]; 6] = [
    [0; 4],
    [2, 1, 2, 1],
    [1, 2, 1, 2],
    [0; 4],
    [1, 2, 1, 2],
    [1, 2, 1, 2],
];
pub fn inverse(m: u8) -> u8 {
    m / 3 * 3 + 2 - m % 3
}
fn parity(a: &[u8], n: u8, base: u8) -> Option<bool> {
    let mut mask = 0u16;
    let mut inv = false;
    let mut sum = 0;
    for &v in a {
        if v >= n * base {
            return None;
        }
        let i = v % n;
        if mask & (1 << i) != 0 {
            return None;
        }
        inv ^= (mask >> (i + 1)).count_ones() % 2 == 1;
        mask |= 1 << i;
        sum += v / n;
    }
    (sum % base == 0).then_some(inv)
}
impl State {
    pub fn valid(&self) -> bool {
        matches!((parity(&self.0[..8],8,3),parity(&self.0[8..],12,2)),(Some(a),Some(b)) if a==b)
    }
    pub fn turn(self, m: u8) -> Self {
        let f = (m / 3) as usize;
        let shifts = (m % 3 + 1) as usize;
        let mut out = self;
        for i in 0..4 {
            let src = (i + 4 - shifts) % 4;
            let val = self.0[CORNERS[f][src]];
            let delta = if shifts == 2 { 0 } else { TWIST[f][i] };
            out.0[CORNERS[f][i]] = (val + 8 * delta) % 24;
            let e = self.0[8 + EDGES[f][src]];
            out.0[8 + EDGES[f][i]] = if shifts != 2 && (f == 2 || f == 5) {
                (e + 12) % 24
            } else {
                e
            };
        }
        out
    }
    pub fn replay(self, path: &[u8]) -> Option<Self> {
        path.iter()
            .try_fold(self, |s, &m| (m < 18).then(|| s.turn(m)))
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn group() {
        for i in 0..18 {
            let x = GOAL.turn(i);
            assert!(x.valid());
            assert_eq!(x.turn(inverse(i)), GOAL);
            assert_eq!(
                x,
                GOAL.replay(&vec![i / 3 * 3; usize::from(i % 3 + 1)])
                    .unwrap()
            );
        }
    }
    #[test]
    fn impossible() {
        for (k, n) in [(0, 8), (8, 12), (1, 0), (10, 0)] {
            let mut x = GOAL;
            x.0[k] = n;
            assert!(!x.valid())
        }
        let mut x = GOAL;
        x.0.swap(0, 1);
        assert!(!x.valid());
        assert!(GOAL.replay(&[18]).is_none())
    }
}
