//! Certificate producer. The checker never calls expand() or shortest().
use crate::state::{inverse, State, GOAL};
use std::collections::HashMap;
#[derive(Clone, Copy, Debug)]
pub struct Label {
    pub d: u8,
    pub back: u8,
}
pub type Ball = HashMap<State, Label>;
pub fn expand(root: State, r: u8) -> Ball {
    let mut labels = Ball::with_capacity(46741);
    labels.insert(root, Label { d: 0, back: 255 });
    let mut layer = vec![root];
    for d in 1..=r {
        let mut next = Vec::new();
        for x in layer {
            let back = labels[&x].back;
            for m in 0..18 {
                if m / 3 == back / 3 {
                    continue;
                }
                let y = x.turn(m);
                if let std::collections::hash_map::Entry::Vacant(v) = labels.entry(y) {
                    v.insert(Label {
                        d,
                        back: inverse(m),
                    });
                    next.push(y);
                }
            }
        }
        layer = next;
    }
    labels
}
fn to_root(mut x: State, b: &Ball) -> Vec<u8> {
    let mut v = vec![];
    while b[&x].d > 0 {
        let m = b[&x].back;
        v.push(m);
        x = x.turn(m)
    }
    v
}
pub fn shortest(a: &Ball, b: &Ball) -> Option<Vec<u8>> {
    let x = a
        .iter()
        .filter_map(|(x, l)| b.get(x).map(|t| (l.d + t.d, *x)))
        .min()?
        .1;
    let mut path: Vec<_> = to_root(x, a).into_iter().rev().map(inverse).collect();
    path.extend(to_root(x, b));
    Some(path)
}
pub fn solve(s: State, b: &Ball) -> (Ball, Option<Vec<u8>>) {
    let radius = if b.contains_key(&s) { 0 } else { 4 };
    let a = expand(s, radius);
    let path = shortest(&a, b);
    (a, path)
}
pub fn goal_ball() -> Ball {
    expand(GOAL, 4)
}
