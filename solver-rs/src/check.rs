//! Independent verification of two labelled balls. No solver calls.
//! For a path shorter than the sum of the radii we check the minimum
//! intersecting label sum. This also works for asymmetric balls.
use crate::balls::{Ball, Label};
use crate::state::{State, GOAL};
pub fn ball(b: &Ball, root: State, r: u8) -> bool {
    if r > 5 || !root.valid() || b.get(&root).map(|l| l.d) != Some(0) {
        return false;
    }
    for (&x, l) in b {
        if l.d > r {
            return false;
        }
        if l.d == 0 {
            if x != root || l.back != 255 {
                return false;
            }
        } else if l.back >= 18 || b.get(&x.turn(l.back)).map(|p| p.d) != Some(l.d - 1) {
            return false;
        }
        if l.d < r {
            for m in 0..18 {
                if !matches!(b.get(&x.turn(m)),Some(n) if n.d<=l.d+1) {
                    return false;
                }
            }
        }
    }
    true
}
// Precondition: both balls passed ball(). A path of length <= r+s splits
// at a vertex contained in both balls, so a shorter path cannot hide.
pub(crate) fn claim(a: &Ball, b: &Ball, source: State, path: Option<&[u8]>, limit: u8) -> bool {
    let mut min = None;
    for (x, u) in a {
        if let Some(v) = b.get(x) {
            let n = u.d + v.d;
            min = Some(min.map_or(n, |k: u8| crate::judge::meet(k, n)))
        }
    }
    match path {
        Some(p) => {
            p.len() <= limit as usize
                && min == Some(p.len() as u8)
                && source.replay(p) == Some(GOAL)
        }
        None => min.is_none(),
    }
}
// C3V1 binds HTM, goal and move ordering. Entries are sorted and unique.
// Header + source + radii + path length (255 = no intersection) + path
// + two [LE count, (state[20], distance, descending move)*] blocks.
pub fn encode(s: State, r: u8, a: &Ball, t: u8, b: &Ball, path: Option<&[u8]>) -> Vec<u8> {
    let mut out = b"C3V1".to_vec();
    out.extend(s.0);
    out.extend([r, t, path.map_or(255, |p| p.len() as u8)]);
    if let Some(p) = path {
        out.extend(p)
    }
    for map in [a, b] {
        out.extend((map.len() as u32).to_le_bytes());
        let mut entries: Vec<_> = map.iter().collect();
        entries.sort_unstable_by_key(|x| *x.0);
        for (x, l) in entries {
            out.extend(x.0);
            out.extend([l.d, l.back]);
        }
    }
    out
}
fn take<'a>(s: &mut &'a [u8], n: usize) -> Option<&'a [u8]> {
    let (a, b) = s.split_at_checked(n)?;
    *s = b;
    Some(a)
}
fn read_ball(buf: &mut &[u8], root: State, r: u8) -> Option<Ball> {
    let n = u32::from_le_bytes(take(buf, 4)?.try_into().ok()?) as usize;
    if r > 5 || n > [1, 19, 262, 3502, 46741, 621649][r as usize] || n > buf.len() / 22 {
        return None;
    }
    let mut b = Ball::with_capacity(n);
    let mut prev = None;
    for _ in 0..n {
        let data = take(buf, 22)?;
        let x = State(data[..20].try_into().ok()?);
        if !x.valid() || prev.is_some_and(|p| p >= x) {
            return None;
        }
        prev = Some(x);
        b.insert(
            x,
            Label {
                d: data[20],
                back: data[21],
            },
        );
    }
    ball(&b, root, r).then_some(b)
}
#[derive(Debug, PartialEq)]
pub enum Verdict {
    Exact(u8),
    AtLeast(u8),
}
pub fn verify(mut buf: &[u8], expected: State) -> Option<Verdict> {
    if take(&mut buf, 4)? != b"C3V1" || take(&mut buf, 20)? != expected.0 {
        return None;
    }
    let h = take(&mut buf, 3)?;
    let path = if h[2] == 255 {
        None
    } else {
        Some(take(&mut buf, h[2] as usize)?)
    };
    let a = read_ball(&mut buf, expected, h[0])?;
    let b = read_ball(&mut buf, GOAL, h[1])?;
    if !buf.is_empty() || !claim(&a, &b, expected, path, h[0] + h[1]) {
        return None;
    }
    Some(if path.is_some() {
        Verdict::Exact(h[2])
    } else {
        Verdict::AtLeast(h[0] + h[1] + 1)
    })
}
