/*
 * 3×3 求解器 Worker。协议见 README.md「求解器适配器」。
 * 流程：① 双向 BFS 精确搜索（≤ 8 步时给出可证明的最优解）
 *       ② 否则 Kociemba 两阶段（cubejs）求出 ≤22 步解，再在时间预算内逐步收紧上限缩短解法。
 */
importScripts(...['../../vendor/cube.js', '../../vendor/solve.js', 'model.js', '../../js/core/table-pack.js'].map(p=>p+(self.location?.search||'')));
var ready = false, solvedSide = null, MOVES = null;
var HALF = 4;

function buildMoves() {
  var M = self.CubeModel, out = [];
  M.FACES.split('').forEach(function (f, fi) {
    [['', 1], ['2', 2], ["'", 3]].forEach(function (d) {
      var ident = []; for (var i = 0; i < 54; i++) ident.push(i);
      out.push({ tok: f + d[0], face: fi, src: M.applyMove(ident, { face: f, times: d[1] }), inv: f + (d[0] === '' ? "'" : d[0] === "'" ? '' : '2') });
    });
  });
  return out;
}
function step(s, mv) { var n = new Array(54); for (var i = 0; i < 54; i++) n[i] = s[mv.src[i]]; return n; }
// 从 start 出发 BFS 到 depth 层；返回 Map(key -> {d, path})
function bfs(start, depth, onNode) {
  var seen = new Map(), layer = [{ s: start, path: [], last: -1 }];
  seen.set(start.join(''), { d: 0, path: [] });
  if (onNode && onNode(start, [], 0)) return seen;
  for (var d = 1; d <= depth; d++) {
    var next = [];
    for (var a = 0; a < layer.length; a++) {
      var node = layer[a];
      for (var m = 0; m < MOVES.length; m++) {
        var mv = MOVES[m];
        if (mv.face === node.last) continue;
        var s2 = step(node.s, mv), k = s2.join('');
        if (seen.has(k)) continue;
        var path = node.path.concat(m);
        seen.set(k, { d: d, path: path });
        next.push({ s: s2, path: path, last: mv.face });
      }
    }
    if (onNode) for (var b = 0; b < next.length; b++) if (onNode(next[b].s, next[b].path, d)) return seen;
    layer = next;
  }
  return seen;
}
function shortSearch(facelets) {
  if (!solvedSide) solvedSide = bfs('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'.split(''), HALF);
  var best = null;
  bfs(facelets.split(''), HALF, function (s, path, d) {
    if (best && d >= best.length) return true;
    var hit = solvedSide.get(s.join(''));
    if (hit) {
      var sol = path.map(function (m) { return MOVES[m].tok; })
        .concat(hit.path.slice().reverse().map(function (m) { return MOVES[m].inv; }));
      if (!best || sol.length < best.length) best = sol;
    }
    return false;
  });
  return best;
}

// cubejs 剪枝表从预计算表包加载（puzzles/cube3/cubejs-prune.bin.gz，失败时现场计算）；下载期间先算移动表
var CJ_PRUNE = ['sliceTwist', 'sliceFlip', 'sliceURFtoDLFParity', 'sliceURtoDFParity'], loading = null;
// The default is the unchanged JS implementation. Opt in with ?solver=wasm.
var wasmSolver=null, wasmFailure=null, wasmLoad=null, firstSearchNodes=null;
function fallbackSolver(e){
  wasmFailure=String(e && e.message || e);
  wasmSolver=null;
}
function loadSolver(){
  if(wasmLoad)return wasmLoad;
  const query=self.location?.search || '';
  if(!/(?:[?&])solver=wasm(?:&|$)/.test(query))return Promise.resolve();
  wasmLoad=Promise.resolve().then(()=>{
    importScripts('solver-wasm.js'+query);
    return self.createCube3Wasm('cube3_solver.wasm'+query);
  }).then(s=>{wasmSolver=s;}).catch(fallbackSolver);
  return wasmLoad;
}
function backendInfo(){
  return {engine:wasmSolver?'rust-wasm':'js',fallback:wasmFailure,wasmBytes:wasmSolver?.bytes()||0,firstSearchNodes};
}
function solveDepth(f,cap,deadline){
  if(wasmSolver){
    try{const path=wasmSolver.deep(f,cap,deadline); if(firstSearchNodes===null)firstSearchNodes=wasmSolver.nodes(); return path;}
    catch(e){if(/^(timeout|nosolution)$/.test(e.message))throw e;fallbackSolver(e);}
  }
  return toks(Cube.fromString(f).solve(cap,deadline));
}
function boundedSearch(f){
  if(wasmSolver){
    try{return wasmSolver.exact(f);}catch(e){fallbackSolver(e);}
  }
  const moves=shortSearch(f);
  return moves===null ? {status:'EXHAUSTED',lower:9,moves:null} : {status:'EXACT',lower:moves.length,moves};
}

function ensureAsync() {
  if (ready) return Promise.resolve();
  if (!loading) {
    var p = self.CubeLabTablePack.fetch('cubejs-prune.bin.gz');
    Cube.computeMoveTables();
    loading = Promise.all([p,loadSolver()]).then(function ([pk]) {
      if (pk) CJ_PRUNE.forEach(function (k) { if (pk[k] && Cube.pruningTables[k] === null) Cube.pruningTables[k] = pk[k]; });
      Cube.initSolver(); MOVES = buildMoves(); ready = true;
    });
  }
  return loading;
}
function ensure() { if (!ready) { Cube.initSolver(); MOVES = buildMoves(); ready = true; } }
function toks(s) { return s && s.trim() ? s.trim().split(/\s+/) : []; }

// Cube Logic Lab: keep a verified incumbent; HTM and QTM are distinct.
// Face turns only: exact short-search certificates do not cover middle slices.
var SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
function qtm(moves) { return moves.reduce(function (n,m) { return n + (m.endsWith('2') ? 2 : 1); }, 0); }
function verified(f, moves) {
  return Array.isArray(moves) && moves.every(function (m) { return /^[URFDLB](2|')?$/.test(m); }) &&
    self.CubeModel.applyMoves(f.split(''), moves.join(' ')).join('') === SOLVED;
}
function normalize(moves) {
  var out = [];
  moves.forEach(function (m) {
    var f = m[0], a = m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1;
    if (out.length && out[out.length-1][0] === f) {
      var prev = out.pop(); a = (a + (prev.endsWith('2') ? 2 : prev.endsWith("'") ? 3 : 1)) % 4;
    }
    if (a) out.push(f + ['', '', '2', "'"][a]);
  });
  return out;
}
// Conjugate state by proper 120-degree rotations of coordinate axes,
// relabel face colors, then map the candidate back to the original frame.
function rotatedProblem(f, shift) {
  var M = self.CubeModel, byKey = {}, map = {}, inv = {}, out = new Array(54);
  function rotate(v) { return [v[shift % 3], v[(shift+1)%3], v[(shift+2)%3]]; }
  M.GEOM.forEach(function (g,i) { byKey[g.p.join(',')+'|'+g.n.join(',')] = i; });
  M.FACES.split('').forEach(function (face) {
    var n = rotate(M.FACE_NORMAL[face]).join(',');
    var dest = M.FACES.split('').find(function (x) { return M.FACE_NORMAL[x].join(',') === n; });
    map[face] = dest; inv[dest] = face;
  });
  M.GEOM.forEach(function (g,i) { out[byKey[rotate(g.p).join(',')+'|'+rotate(g.n).join(',')]] = map[f[i]]; });
  return { f: out.join(''), unmap: function (moves) { return moves.map(function (m) { return inv[m[0]] + m.slice(1); }); } };
}
function validateInput(payload) {
  var f = payload.facelets, M = self.CubeModel;
  if (typeof f !== 'string' || !/^[URFDLB]{54}$/.test(f) || !M.CENTERS.every(function (c,i) { return f[c] === M.FACES[i]; }) || !M.validate(f.split('')).ok)
    throw new Error('invalid normalized cube state');
  return f;
}
function solveVerified(payload) {
  firstSearchNodes=null;
  var f = validateInput(payload);
  var t0 = Date.now(), budget = Math.max(0, Math.min(10000, payload.timeBudget == null ? 500 : Number(payload.timeBudget) || 0));
  var metric = payload.metric === 'qtm' ? 'qtm' : 'htm', attempts = 0, rejected = 0, best = null, exact = false, optimizationError = null;
  var cost = function (m) { return metric === 'qtm' ? qtm(m) : m.length; };
  function accept(m) {
    m = normalize(m);
    if (!verified(f,m)) { rejected++; return false; }
    if (best === null || cost(m) < cost(best) || (cost(m) === cost(best) && (metric === 'qtm' ? m.length < best.length : qtm(m) < qtm(best)))) { best = m; return true; }
    return false;
  }
  if (f === SOLVED) { best = []; exact = true; }
  else {
    // A verified first solution always precedes optional optimization.
    // Default 22-face-turn search, with a larger depth fallback.
    var depth = Math.max(1, Math.min(30, Number(payload.maxDepth) || 22));
    for (var bound of [depth,30]) {
      attempts++;
      try { accept(solveDepth(f,bound,Date.now()+5000)); } catch (err) { if (!/timeout|nosolution/.test(String(err))) throw err; }
      if (best !== null) break;
    }
    if (best === null) { var fallback = boundedSearch(f).moves; if (fallback !== null) { accept(fallback); exact = metric === 'htm'; } }
    if (best === null) throw new Error('no verified solution within baseline search limits');
  }
  var first = best.slice(), firstMs = Date.now()-t0;
  if (payload.preview) self.postMessage({id:payload.preview,progress:true,firstMoves:first,firstMs:firstMs,verified:true});
  if (payload.mode !== 'fast' && !exact) {
    try {
    var deadline = Date.now() + budget;
    // The bounded bidirectional search certifies face-turn optimality at depth <= 8.
    // It is not QTM-optimal and does not certify the expanded slice instruction set.
    if (budget > 0) {
      var shortest = boundedSearch(f).moves;
      if (shortest !== null && verified(f,shortest)) {
        accept(shortest);
        exact = metric === 'htm' && best.length === shortest.length;
      }
    }
    // Different phase-1 axes can yield shorter paths; retain the incumbent on timeout.
    for (var shift of [1,2,0]) {
      if (exact || Date.now() >= deadline || best.length <= 1) break;
      var problem = rotatedProblem(f,shift);
      var cap = metric === 'qtm' ? Math.min(22,qtm(best)-1) : best.length-1;
      if (cap < 1) break;
      attempts++;
      try {
        var subdeadline = Math.min(deadline, Date.now()+Math.max(50,Math.floor((deadline-Date.now())/(shift===1?3:shift===2?2:1))));
        accept(problem.unmap(solveDepth(problem.f,cap,subdeadline)));
      } catch (err) { if (!/timeout|nosolution/.test(String(err))) throw err; }
    }
    while (!exact && Date.now()<deadline && best.length>1) {
      var cap2 = best.length-1; attempts++;
      try { if (!accept(solveDepth(f,cap2,deadline))) break; } catch (err) { if (!/timeout|nosolution/.test(String(err))) throw err; break; }
    }
    } catch (err) { optimizationError = String(err && err.message || err); }
  }
  return {moves: best, optimizationError: optimizationError, optimal: exact, optimalMetric: exact ? metric : null, metric:metric, firstLength:first.length, firstQtm:qtm(first), htm:best.length, qtm:qtm(best), firstMoves:first, firstMs:firstMs, attempts:attempts, rejected:rejected, verified:true, ms:Date.now()-t0};
}

self.onmessage = function (e) {
  var d = e.data;
  ensureAsync().then(function () { handle(d); }, function (err) { self.postMessage({ id: d.id, ok: false, error: String(err && err.message || err) }); });
};
function handle(d) {
  try {
    var t0 = Date.now();
    ensure();
    if (d.cmd === 'init') { if(!wasmSolver) shortSearch('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'); return self.postMessage({ id: d.id, ok: true, ms: Date.now() - t0 }); }
    if (d.cmd === 'certify') {
      if (!wasmSolver) throw Error('certificates require the WASM backend');
      var payload = d.payload || {};
      if (payload.metric && payload.metric !== 'htm') throw Error('certificates require HTM');
      var proof = wasmSolver.exact(validateInput(payload), true);
      return self.postMessage(Object.assign({id:d.id,ok:true},proof,backendInfo()), [proof.certificate.buffer]);
    }
    if (d.cmd === 'solve') {
      return self.postMessage(Object.assign({ id: d.id, ok: true }, solveVerified(d.payload || {}),backendInfo()));
    }
  } catch (err) { self.postMessage({ id: d.id, ok: false, error: String(err && err.message || err) }); }
};
