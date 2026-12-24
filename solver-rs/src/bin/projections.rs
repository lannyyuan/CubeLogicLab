//! Standalone research check. No browser initialization or shared tables.
//! A projection determines its own outgoing edges: orientation deltas depend
//! only on destination and move, and slice membership is simply permuted.
use cube3_solver::{balls::goal_ball, judge::tighten, state::*};
use std::collections::{HashMap, VecDeque};
type Key = fn(State) -> u16;
fn flip(s: State) -> u16 {
    s.0[8..].iter().fold(0, |a, &v| a * 2 + u16::from(v / 12))
}
fn twist(s: State) -> u16 {
    s.0[..8].iter().fold(0, |a, &v| a * 3 + u16::from(v / 8))
}
fn slice(s: State) -> u16 {
    s.0[8..]
        .iter()
        .fold(0, |a, &v| a * 2 + u16::from(v % 12 >= 8))
}
struct Pdb {
    key: Key,
    d: HashMap<u16, u8>,
}
impl Pdb {
    fn new(name: &str, key: Key, size: usize) -> Self {
        let mut d = HashMap::from([(key(GOAL), 0u8)]);
        let mut q = VecDeque::from([GOAL]);
        let mut representatives = vec![];
        while let Some(s) = q.pop_front() {
            representatives.push(s);
            let next = d[&key(s)] + 1;
            for m in 0..18 {
                let y = s.turn(m);
                if let std::collections::hash_map::Entry::Vacant(e) = d.entry(key(y)) {
                    e.insert(next);
                    q.push_back(y);
                }
            }
        }
        assert_eq!(d.len(), size);
        for s in representatives {
            let depth = d[&key(s)];
            let mut descent = depth == 0;
            for m in 0..18 {
                let n = d[&key(s.turn(m))];
                assert!(depth.abs_diff(n) <= 1);
                descent |= n + 1 == depth;
            }
            assert!(descent);
        }
        println!(
            "{name}: {} states, {} directed edges, max {}",
            d.len(),
            18 * d.len(),
            d.values().max().unwrap()
        );
        Self { key, d }
    }
    fn distance(&self, s: State) -> u8 {
        self.d[&(self.key)(s)]
    }
}
struct Search {
    tables: [Pdb; 3],
    nodes: usize,
    limit: usize,
}
impl Search {
    fn h(&self, s: State) -> u8 {
        self.tables.iter().fold(0, |x, t| tighten(x, t.distance(s)))
    }
    // Distinguish a budget stop from a completely explored threshold.
    fn dfs(&mut self, s: State, depth: u8, path: &mut Vec<u8>) -> Result<bool, ()> {
        if self.nodes >= self.limit {
            return Err(());
        }
        self.nodes += 1;
        if self.h(s) > depth {
            return Ok(false);
        }
        if s == GOAL {
            return Ok(true);
        }
        if depth == 0 {
            return Ok(false);
        }
        for m in 0..18u8 {
            if path.last().is_some_and(|p| p / 3 == m / 3) {
                continue;
            }
            path.push(m);
            if self.dfs(s.turn(m), depth - 1, path)? {
                return Ok(true);
            }
            path.pop();
        }
        Ok(false)
    }
}
fn main() {
    let mut q = Search {
        tables: [
            Pdb::new("flip", flip, 2048),
            Pdb::new("twist", twist, 2187),
            Pdb::new("slice", slice, 495),
        ],
        nodes: 0,
        limit: 5_000_000,
    };
    let ball = goal_ball();
    for (s, label) in &ball {
        assert!(q.h(*s) <= label.d)
    }
    println!("PASS all {} radius-four lower bounds", ball.len());
    let s = GOAL.replay(&[0, 3, 6, 9, 12, 15, 0, 3, 6]).unwrap();
    let mut path = vec![];
    for k in q.h(s)..=9 {
        match q.dfs(s, k, &mut path) {
            Ok(true) => {
                assert_eq!(s.replay(&path), Some(GOAL));
                assert_eq!(path.len(), 9);
                println!(
                    "PASS shortest {} HTM nodes={} {path:?}",
                    path.len(),
                    q.nodes
                );
                return;
            }
            Ok(false) => println!("exhausted {k}, lower={} nodes={}", k + 1, q.nodes),
            Err(()) => {
                println!("INCOMPLETE lower={k} nodes={}", q.nodes);
                return;
            }
        }
    }
    panic!("missing known path");
}
