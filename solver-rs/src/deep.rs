//! Kociemba two-phase search over the project's existing cube.js tables.
//! Coordinate layout/order follows dist/vendor/solve.js (see cubejs-LICENSE).
//! No browser or JS calls in the search tree except an occasional deadline check.
pub const ROWS: [usize; 11] = [
    2187 * 18,
    2048 * 18,
    11880 * 18,
    20160 * 18,
    20160 * 18,
    1320 * 18,
    1320 * 18,
    336 * 336,
    (2187 * 495usize).div_ceil(8),
    2048 * 495 / 8,
    20160 * 48 / 8,
];
pub const PDB2: usize = 20160 * 48 / 8;
pub type Tables = [Vec<u32>; 12];
const G2: [usize; 10] = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
fn legal(prev: usize, m: usize) -> bool {
    m / 3 != prev / 3 && m / 3 + 3 != prev / 3
}
// Each packed pruning entry is four bits. Never add overlapping bounds.
fn strongest(x: usize, y: usize) -> usize {
    crate::judge::tighten(x as u8, y as u8) as usize
}
fn prune(table: &[u32], i: usize) -> usize {
    ((table[i / 8] >> (4 * (i % 8))) & 15) as usize
}
struct Search<'a, F> {
    tbl: &'a Tables,
    coords: [usize; 7],
    moves: [u8; 30],
    cap: usize,
    nodes: u32,
    expired: F,
}
#[derive(Debug)]
pub enum Stop {
    Timeout,
    NoSolution,
    Invalid,
}
type Step = Result<Option<usize>, Stop>;
impl<F: FnMut() -> bool> Search<'_, F> {
    fn tick(&mut self) -> Result<(), Stop> {
        self.nodes = self.nodes.saturating_add(1);
        if self.nodes % 4096 == 1 && (self.expired)() {
            return Err(Stop::Timeout);
        }
        Ok(())
    }
    fn phase1(&mut self, xyz: [usize; 3], prev: usize, i: usize, d: usize) -> Step {
        self.tick()?;
        let [tw, fl, sl] = xyz;
        let t = self.tbl;
        if strongest(prune(&t[8], tw * 495 + sl), prune(&t[9], fl * 495 + sl)) > d {
            return Ok(None);
        }
        if d == 0 {
            if i > 0 && G2.contains(&prev) {
                return Ok(None);
            }
            return self.join(i, prev);
        }
        for m in 0..18 {
            if !legal(prev, m) {
                continue;
            }
            let next = [
                t[0][tw * 18 + m] as usize,
                t[1][fl * 18 + m] as usize,
                t[2][sl * 24 * 18 + m] as usize / 24,
            ];
            self.moves[i] = m as u8;
            if let Some(n) = self.phase1(next, m, i + 1, d - 1)? {
                return Ok(Some(n));
            }
        }
        Ok(None)
    }
    fn join(&mut self, i: usize, prev: usize) -> Step {
        let [_, _, mut fr, mut cp, mut ur, mut ub, mut p] = self.coords;
        let t = self.tbl;
        for &m in &self.moves[..i] {
            let m = m as usize;
            fr = t[2][fr * 18 + m] as usize;
            cp = t[3][cp * 18 + m] as usize;
            ur = t[5][ur * 18 + m] as usize;
            ub = t[6][ub * 18 + m] as usize;
            p ^= 1 - (m % 3 % 2)
        }
        if ur >= 336 || ub >= 336 || fr >= 24 {
            return Err(Stop::Invalid);
        }
        let ep = t[7][ur * 336 + ub] as usize;
        if ep >= 20160 {
            return Err(Stop::Invalid);
        }
        for d in 0..=self.cap - i {
            if let Some(n) = self.phase2([fr, cp, ep, p], prev, i, d)? {
                return Ok(Some(n));
            }
        }
        Ok(None)
    }
    fn phase2(&mut self, q: [usize; 4], prev: usize, i: usize, d: usize) -> Step {
        self.tick()?;
        let [fr, cp, ep, p] = q;
        let t = self.tbl;
        if strongest(
            prune(&t[10], cp * 48 + fr * 2 + p),
            prune(&t[11], ep * 48 + fr * 2 + p),
        ) > d
        {
            return Ok(None);
        }
        if d == 0 {
            return Ok((q == [0; 4]).then_some(i));
        }
        for m in G2 {
            if !legal(prev, m) {
                continue;
            }
            self.moves[i] = m as u8;
            let next = [
                t[2][fr * 18 + m] as usize,
                t[3][cp * 18 + m] as usize,
                t[4][ep * 18 + m] as usize,
                p ^ (1 - (m % 3 % 2)),
            ];
            if let Some(n) = self.phase2(next, m, i + 1, d - 1)? {
                return Ok(Some(n));
            }
        }
        Ok(None)
    }
}
pub fn search(
    t: &Tables,
    c: [usize; 7],
    cap: usize,
    expired: impl FnMut() -> bool,
) -> Result<(Vec<u8>, u32), Stop> {
    let limits = [2187, 2048, 11880, 20160, 1320, 1320, 2];
    if cap > 30
        || c.iter().zip(limits).any(|(v, l)| *v >= l)
        || t.iter()
            .zip(ROWS.into_iter().chain([PDB2]))
            .any(|(a, n)| a.len() != n)
    {
        return Err(Stop::Invalid);
    }
    let mut s = Search {
        tbl: t,
        coords: c,
        moves: [0; 30],
        cap,
        nodes: 0,
        expired,
    };
    for d in 0..=cap {
        if let Some(n) = s.phase1([c[0], c[1], c[2] / 24], 60, 0, d)? {
            return Ok((s.moves[..n].to_vec(), s.nodes));
        }
    }
    Err(Stop::NoSolution)
}
