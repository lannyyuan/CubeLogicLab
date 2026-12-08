/* O10 · Sticker-entry diagnosis shared by GAN calibration, manual six-face entry and photo confirmation.
   Pure model analysis (no DOM) + a small panel renderer. Reuses CubeModel tables and validate().
   Statuses: INCOMPLETE · INVALID · VALID · SOLVER_VERIFIED · SOLVER_UNAVAILABLE.
   A legal or solver-verified state is never proof that it matches the physical cube. */
(function (root) {
  'use strict';
  var M = root.CubeModel || (typeof require === 'function' ? require('../puzzles/cube3/model.js') : null);
  var FACES = M.FACES, CENTERS = M.CENTERS, CF = M.CORNER_F, CC = M.CORNER_C, EF = M.EDGE_F, EC = M.EDGE_C;
  var ORDER = 'UDFBRL', OPP = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' };
  var COLORS = 'WYROGB';

  function std(name) { return name.split('').sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); }).join(''); }
  function slotFaces(stickers) { return stickers.map(function (i) { return FACES[(i / 9) | 0]; }); }
  function stickerName(i) { return FACES[(i / 9) | 0] + ((i % 9) + 1); }

  // Center colors decide what every face letter means; centers are never edited by repair.
  function faceColors(state) {
    var map = {}, used = {};
    for (var f = 0; f < 6; f++) { var c = state[CENTERS[f]]; if (!c || used[c]) return null; used[c] = 1; map[FACES[f]] = c; }
    return map;
  }

  function cornerIdentity(letters) { // letters: face letters at the slot's three stickers
    var ori = letters.findIndex(function (x) { return x === 'U' || x === 'D'; });
    if (ori < 0) return null;
    var name = letters[ori] + letters[(ori + 1) % 3] + letters[(ori + 2) % 3];
    var j = CC.indexOf(name);
    return j < 0 ? null : { id: j, ori: ori };
  }
  function edgeIdentity(letters) {
    for (var e = 0; e < 12; e++) {
      if (EC[e][0] === letters[0] && EC[e][1] === letters[1]) return { id: e, ori: 0 };
      if (EC[e][0] === letters[1] && EC[e][1] === letters[0]) return { id: e, ori: 1 };
    }
    return null;
  }

  // ---- B1 · immediate diagnosis ----
  function diagnose(state) {
    state = Array.prototype.slice.call(state);
    var counts = {}, empty = [], conflicts = [];
    COLORS.split('').forEach(function (c) { counts[c] = 0; });
    state.forEach(function (c, i) { if (!c) empty.push(i); else counts[c] = (counts[c] || 0) + 1; });
    var fc = faceColors(state);
    var result = { status: 'INVALID', counts: counts, empty: empty, conflicts: conflicts, faceColors: fc };
    if (!fc) {
      conflicts.push({ kind: 'centers', certainty: 'certain', stickers: CENTERS.slice(), pieces: [] });
      return result;
    }
    var colorFace = {}; Object.keys(fc).forEach(function (f) { colorFace[fc[f]] = f; });
    var bad = {}; // sticker → true when it sits in a certain conflict
    function piecePass(slots, names, identify, kindBad, kindDup) {
      var seen = {};
      slots.forEach(function (stickers, i) {
        if (stickers.some(function (x) { return !state[x]; })) return;
        var letters = stickers.map(function (x) { return colorFace[state[x]]; });
        if (letters.some(function (l) { return !l; })) {
          conflicts.push({ kind: 'foreign', certainty: 'certain', stickers: stickers.slice(), slot: std(names[i]), slotFaces: slotFaces(stickers), colors: stickers.map(function (x) { return state[x]; }) });
          stickers.forEach(function (x) { bad[x] = 1; }); return;
        }
        var id = identify(letters);
        if (!id) {
          var opposite = letters.some(function (a, k) { return letters.some(function (b, m) { return m > k && (OPP[a] === b || a === b); }); });
          conflicts.push({ kind: kindBad, certainty: 'certain', reason: opposite ? 'opposite' : 'order', stickers: stickers.slice(), slot: std(names[i]), slotFaces: slotFaces(stickers), colors: stickers.map(function (x) { return state[x]; }) });
          stickers.forEach(function (x) { bad[x] = 1; }); return;
        }
        (seen[id.id] = seen[id.id] || []).push(i);
      });
      Object.keys(seen).forEach(function (id) {
        if (seen[id].length < 2) return;
        var all = []; seen[id].forEach(function (i) { all = all.concat(slots[i]); all.forEach(function (x) { bad[x] = 1; }); });
        conflicts.push({ kind: kindDup, certainty: 'certain', stickers: all, slots: seen[id].map(function (i) { return std(names[i]); }), piece: std(names[+id]), colors: names[+id].split('').map(function (f) { return fc[f]; }) });
      });
    }
    piecePass(CF, CC, cornerIdentity, 'cornerBad', 'cornerDup');
    piecePass(EF, EC, edgeIdentity, 'edgeBad', 'edgeDup');
    // Color counts only point at candidates; they never invent a unique wrong sticker.
    COLORS.split('').forEach(function (c) {
      if (!colorFace[c] || counts[c] === 9 || empty.length) return;
      var cand = state.map(function (x, i) { return x === c && bad[i] && CENTERS.indexOf(i) < 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      conflicts.push({ kind: counts[c] > 9 ? 'countMore' : 'countLess', certainty: 'suspect', color: c, n: counts[c], stickers: counts[c] > 9 ? cand : [] });
    });
    if (empty.length) { result.status = 'INCOMPLETE'; return result; }
    if (!conflicts.length) {
      var v = M.validate(state);
      if (v.ok) { result.status = 'VALID'; result.facelets = v.facelets; return result; }
      // Global invariants: no single sticker can be blamed; repair candidates show possible places.
      v.issues.forEach(function (x) {
        var kind = { 'v.twist': 'twist', 'v.flip': 'flip', 'v.parity': 'parity' }[x.k] || 'other';
        conflicts.push({ kind: kind, certainty: 'global', stickers: [] });
      });
    }
    return result;
  }

  // ---- B2 · minimum-change candidates (exact K-best DP, centers fixed) ----
  // Each corner/edge slot takes one identity and orientation; cost = stickers that differ from the entry.
  // Constraints: identities used once; twist ≡ 0 (mod 3); flip ≡ 0 (mod 2); corner parity = edge parity.
  function popcount(x) { var n = 0; while (x) { x &= x - 1; n++; } return n; }
  function pieceDP(state, fc, slots, names, mod, K) {
    var n = slots.length, nOri = names[0].length;
    var table = slots.map(function (stickers) { // table[slot][id*nOri+o] = {cost, colors}
      var row = [];
      names.forEach(function (name) {
        for (var o = 0; o < nOri; o++) {
          var colors = stickers.map(function (_, t) { return fc[name[(t - o + nOri) % nOri]]; });
          var cost = 0; stickers.forEach(function (x, t) { if (state[x] !== colors[t]) cost++; });
          row.push({ cost: cost, colors: colors });
        }
      });
      return row;
    });
    // Corners: ori o means the U/D sticker sits at slot position o (CubeModel.validate convention).
    // layers[s]: Map key → up to K cheapest partial assignments of slots 0..s-1 (key = used mask | sum | parity).
    var layers = [new Map([[0, [{ cost: 0 }]]])];
    for (var s = 0; s < n; s++) {
      var next = new Map();
      layers[s].forEach(function (entries, key) {
        var mask = key >> 3, tw = (key >> 1) & 3, par = key & 1;
        for (var id = 0; id < n; id++) {
          if (mask & (1 << id)) continue;
          var inv = popcount(mask >> (id + 1)) & 1;
          for (var o = 0; o < nOri; o++) {
            var c = table[s][id * nOri + o].cost;
            var nk = ((mask | (1 << id)) << 3) | (((tw + o) % mod) << 1) | (par ^ inv);
            var list = next.get(nk); if (!list) { list = []; next.set(nk, list); }
            for (var ei = 0; ei < entries.length; ei++) {
              var cost = entries[ei].cost + c;
              if (list.length >= K && cost >= list[list.length - 1].cost) break; // entries are cost-sorted
              var at = list.length; while (at > 0 && list[at - 1].cost > cost) at--;
              list.splice(at, 0, { cost: cost, pk: key, pi: ei, choice: [id, o] }); if (list.length > K) list.pop();
            }
          }
        }
      });
      layers.push(next);
    }
    var full = ((1 << n) - 1) << 3, out = [[], []];
    [0, 1].forEach(function (par) {
      (layers[n].get(full | par) || []).forEach(function (e) {
        var assign = new Array(n), cur = e;
        for (var t = n - 1; t >= 0; t--) { assign[t] = cur.choice; cur = layers[t].get(cur.pk)[cur.pi]; }
        out[par].push({ cost: e.cost, assign: assign });
      });
    });
    return { best: out, table: table, nOri: nOri };
  }
  function repair(state, opts) {
    opts = opts || {}; var K = opts.max || 4, started = Date.now();
    state = Array.prototype.slice.call(state);
    var fc = faceColors(state);
    if (!fc) return { ok: false, reason: 'centers' };
    var corners = pieceDP(state, fc, CF, CC, 3, K), edges = pieceDP(state, fc, EF, EC, 2, K);
    var combos = [];
    [0, 1].forEach(function (par) {
      corners.best[par].forEach(function (a) { edges.best[par].forEach(function (b) { combos.push({ cost: a.cost + b.cost, a: a, b: b }); }); });
    });
    combos.sort(function (x, y) { return x.cost - y.cost; });
    var candidates = combos.slice(0, K).map(function (c) {
      var next = state.slice();
      c.a.assign.forEach(function (ch, s) { var cell = corners.table[s][ch[0] * 3 + ch[1]]; CF[s].forEach(function (x, t) { next[x] = cell.colors[t]; }); });
      c.b.assign.forEach(function (ch, s) { var cell = edges.table[s][ch[0] * 2 + ch[1]]; EF[s].forEach(function (x, t) { next[x] = cell.colors[t]; }); });
      var changes = []; next.forEach(function (x, i) { if (x !== state[i]) changes.push({ i: i, name: stickerName(i), from: state[i] || '', to: x }); });
      return { cost: c.cost, state: next, changes: changes, valid: M.validate(next).ok };
    });
    var best = candidates.length ? candidates[0].cost : null;
    // Ties: count every optimal combination the K-best tables can see (lower bound if it reaches K).
    var ties = combos.filter(function (c) { return c.cost === best; }).length;
    return { ok: true, exact: true, best: best, ties: ties, tiesAtLeast: ties >= K, candidates: candidates, ms: Date.now() - started };
  }

  // ---- B3 · solvability re-check on a temporary copy (LBL worker + independent replay) ----
  function solverCheck(state, workerUrl, timeoutMs) {
    var d = diagnose(state);
    if (d.status !== 'VALID') return Promise.resolve({ status: d.status === 'INCOMPLETE' ? 'INCOMPLETE' : 'INVALID' });
    var frame = M.canonicalFrame(state);
    if (!frame) return Promise.resolve({ status: 'SOLVER_UNAVAILABLE', reason: 'scheme' });
    var pub = M.applyFrame(state, frame.perm), v = M.validate(pub), scheme = CENTERS.map(function (i) { return pub[i]; }).join('');
    return new Promise(function (resolve) {
      var w, done = false, timer;
      function finish(r) { if (done) return; done = true; clearTimeout(timer); try { w && w.terminate(); } catch (e) { /* closed */ } resolve(r); }
      try { w = new Worker(workerUrl); } catch (e) { finish({ status: 'SOLVER_UNAVAILABLE', reason: 'worker' }); return; }
      timer = setTimeout(function () { finish({ status: 'SOLVER_UNAVAILABLE', reason: 'timeout' }); }, timeoutMs || 20000);
      w.onerror = function () { finish({ status: 'SOLVER_UNAVAILABLE', reason: 'worker' }); };
      w.onmessage = function (e) {
        var r = e.data;
        if (!r || !r.ok) { finish({ status: 'SOLVER_UNAVAILABLE', reason: 'error', error: r && r.error }); return; }
        var replay = M.applyMoves(pub, (r.moves || []).join(' '));
        finish(M.isSolved(replay) ? { status: 'SOLVER_VERIFIED', moves: r.moves.length, frame: frame.name } : { status: 'SOLVER_UNAVAILABLE', reason: 'replay' });
      };
      w.postMessage({ id: 1, cmd: 'solve', payload: { facelets: v.facelets, scheme: scheme } });
    });
  }

  // ---- Panel (DOM). Host editors keep their own cells, undo and highlighting. ----
  function lang() { return typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'zh'; }
  function tr(zh, en) { return lang() === 'en' ? en : zh; }
  function cname(c) { return c ? tr(M.COLORS[c].name, M.COLORS[c].en) : tr('空', 'empty'); }
  function between(fc, faces) { return faces.map(function (f) { return f + '·' + cname(fc[f]); }).join(' / '); }
  function describe(c, fc) {
    var tag = { certain: tr('确定', 'Certain'), suspect: tr('疑似', 'Suspect'), global: tr('无法定位', 'Not local') }[c.certainty];
    var text;
    switch (c.kind) {
      case 'centers': text = tr('中心块颜色重复或缺失', 'Center colors repeat or are missing'); break;
      case 'foreign': text = tr('块 ' + c.slot + ' 有不属于任何中心的颜色', 'Piece ' + c.slot + ' has a color no center uses'); break;
      case 'cornerBad': case 'edgeBad':
        text = tr((c.kind === 'cornerBad' ? '角块 ' : '棱块 ') + c.slot + '：' + c.colors.map(cname).join('/') + (c.reason === 'opposite' ? ' 含对面色或同色，不存在' : ' 顺序在实物上不存在'),
          (c.kind === 'cornerBad' ? 'Corner ' : 'Edge ') + c.slot + ': ' + c.colors.map(cname).join('/') + (c.reason === 'opposite' ? ' has opposite or repeated colors; no such piece' : ' is a color order no real piece has'));
        text += tr('（相邻中心 ', ' (adjacent centers ') + between(fc, c.slotFaces) + tr('）', ')'); break;
      case 'cornerDup': case 'edgeDup':
        text = tr((c.kind === 'cornerDup' ? '角块 ' : '棱块 ') + c.colors.map(cname).join('/') + ' 出现在 ' + c.slots.join('、') + '（重复）',
          (c.kind === 'cornerDup' ? 'Corner ' : 'Edge ') + c.colors.map(cname).join('/') + ' appears at ' + c.slots.join(', ') + ' (duplicate)'); break;
      case 'countMore': case 'countLess':
        text = tr(cname(c.color) + ' ' + c.n + '/9' + (c.stickers.length ? '，候选格已标出' : '，无法据此确定是哪一格'), cname(c.color) + ' ' + c.n + '/9' + (c.stickers.length ? ', candidates marked' : ', cannot tell which sticker')); break;
      case 'twist': text = tr('角块扭转和不为 0：可能有一个角块颜色顺序录反', 'Corner twist sum is not 0: a corner may be entered in the wrong order'); break;
      case 'flip': text = tr('棱块翻转和不为 0：可能有一个棱块两色录反', 'Edge flip sum is not 0: an edge may have its two colors swapped'); break;
      case 'parity': text = tr('排列奇偶性不一致：可能有两块录成互换', 'Permutation parity mismatch: two pieces may be swapped'); break;
      default: text = tr('状态不合法', 'Illegal state');
    }
    return { tag: tag, text: text };
  }
  function statusText(st) {
    return {
      INCOMPLETE: tr('未完成：请填满全部贴纸', 'Incomplete: fill every sticker'),
      INVALID: tr('录入有冲突：请按红框核对实物', 'Conflicts found: check the marked pieces on the cube'),
      VALID: tr('数学合法：正在完整求解复验…', 'Legal: full solve check running…'),
      SOLVER_VERIFIED: tr('求解复验通过：独立重放已复原', 'Solver verified: independent replay solves it'),
      SOLVER_UNAVAILABLE: tr('求解器暂不可用（不代表状态非法）', 'Solver unavailable (this does not mean the state is illegal)')
    }[st];
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Optional fewest-change suggestions, collapsed by default. view = {candidates, preview}; rerender() redraws.
  // Nothing changes until the user applies one candidate through the host's undo stack.
  function suggestions(cells, view, rerender, applyCells) {
    var box = el('details', 'diag-more'); box.open = !!view.open;
    var sum = el('summary', null, tr('可选：最少修改建议', 'Optional: fewest-change suggestions'));
    box.append(sum);
    box.ontoggle = function () { view.open = box.open; };
    var fix = el('div', 'diag-fix');
    if (!view.candidates) {
      var go = el('button', 'diag-suggest', tr('计算最少修改建议', 'Suggest fewest changes')); go.type = 'button';
      go.onclick = function () { view.candidates = repair(cells, { max: 4 }); view.open = true; rerender(); };
      fix.append(go);
    } else if (view.candidates.ok && view.candidates.candidates.length) {
      var c0 = view.candidates;
      fix.append(el('p', 'diag-note', tr('最少需改 ' + c0.best + ' 格（精确最优，中心不动）。', 'Fewest changes: ' + c0.best + ' stickers (exact optimum, centers fixed).') +
        (c0.ties > 1 ? tr(c0.tiesAtLeast ? '至少 ' + c0.ties + ' 个同代价方案：' : '共 ' + c0.ties + ' 个同代价方案：', (c0.tiesAtLeast ? 'At least ' : '') + c0.ties + ' equally short options: ') + tr('无法唯一确定，请对照实体选择。', 'not unique; check the physical cube.') : '')));
      c0.candidates.forEach(function (cand, k) {
        var row = el('div', 'diag-cand'); row.dataset.cost = cand.cost;
        row.append(el('span', null, tr('方案 ' + (k + 1) + ' · 改 ' + cand.cost + ' 格：', 'Option ' + (k + 1) + ' · ' + cand.cost + ' changes: ') + cand.changes.map(function (x) { return x.name + ' ' + cname(x.from) + '→' + cname(x.to); }).join(tr('，', ', '))));
        var pv = el('button', 'diag-preview', tr('预览', 'Preview')); pv.type = 'button';
        pv.onclick = function () { view.preview = view.preview === cand ? null : cand; rerender(); };
        var ap = el('button', 'diag-apply', tr('确认应用', 'Apply')); ap.type = 'button';
        ap.onclick = function () { view.preview = null; applyCells(cand.state.slice()); };
        row.append(pv, ap); fix.append(row);
      });
      fix.append(el('p', 'diag-note', tr('应用前不会修改录入；应用后可用“撤销”恢复。', 'Nothing changes until you apply; Undo restores the entry.')));
    }
    box.append(fix);
    return box;
  }

  // opts: getCells() → 54 colors ('' empty); applyCells(cells) commits through the host's undo stack;
  // highlight(stickers, kind) marks cells (empty list clears); locate(stickers) focuses face/zoom view.
  function mountPanel(host, opts) {
    var token = 0, cache = null, view = {}, solver = {};
    host.setAttribute('data-i18n-ignore', '');
    host.classList.add('diag');
    function render() {
      var cells = opts.getCells(), key = cells.join(',');
      if (!cache || cache.key !== key) { cache = { key: key, d: diagnose(cells) }; view = { open: view.open }; }
      var d = cache.d; host.replaceChildren();
      var st = d.status === 'VALID' ? (solver.key === key && solver.result ? solver.result.status : 'VALID') : d.status;
      var line = el('p', 'diag-status', statusText(st)); line.dataset.status = st; host.append(line);
      if (d.status !== 'VALID') {
        var counts = el('div', 'diag-counts');
        COLORS.split('').forEach(function (c) {
          if (d.counts[c] === 9) return;
          var chip = el('span', 'diag-count' + (d.counts[c] > 9 ? ' over' : ' under'), cname(c) + ' ' + d.counts[c] + '/9');
          chip.dataset.color = c; counts.append(chip);
        });
        if (counts.children.length) host.append(counts);
      }
      if (st === 'SOLVER_VERIFIED') host.append(el('p', 'diag-note', tr('合法且可解不等于与实体一致：请对照实体逐面核对后再同步。', 'Legal and solvable is not the same as matching the physical cube: compare every face before syncing.') + (solver.result.moves != null ? tr('（复验 ' + solver.result.moves + ' 步）', ' (check: ' + solver.result.moves + ' moves)') : '')));
      var shown = d.conflicts.filter(function (c) { return d.status !== 'INCOMPLETE' || c.certainty === 'certain'; });
      if (shown.length) {
        var list = el('ul', 'diag-list');
        shown.forEach(function (c) {
          var li = el('li', 'diag-item ' + c.certainty), x = describe(c, d.faceColors || {});
          li.dataset.kind = c.kind;
          var b = el('button', 'diag-locate'); b.type = 'button';
          b.append(el('b', null, x.tag), document.createTextNode(' ' + x.text));
          b.disabled = !c.stickers.length;
          b.onclick = function () { opts.highlight(c.stickers, c.certainty); opts.locate && opts.locate(c.stickers); };
          li.append(b); list.append(li);
        });
        host.append(list);
      }
      opts.highlight(view.preview ? view.preview.changes.map(function (x) { return x.i; }) : [].concat.apply([], shown.filter(function (c) { return c.certainty === 'certain'; }).map(function (c) { return c.stickers; })), view.preview ? 'preview' : 'certain');
      if (d.status === 'INVALID' && d.faceColors) host.append(suggestions(cells, view, render, opts.applyCells));
      if (d.status === 'VALID' && solver.key !== key && opts.workerUrl) {
        var mine = ++token; solver = { key: key, result: null };
        solverCheck(cells, opts.workerUrl, opts.timeoutMs).then(function (r) {
          if (mine !== token || solver.key !== key) return;
          solver.result = r; opts.onSolver && opts.onSolver(r); render();
        });
      }
    }
    return { render: render, diagnosis: function () { return cache && cache.d; }, solver: function () { return solver; } };
  }

  var api = { diagnose: diagnose, repair: repair, solverCheck: solverCheck, mountPanel: mountPanel, suggestions: suggestions, describe: describe, statusText: statusText, stickerName: stickerName, standardName: std };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CubeDiagnosis = api;
})(this);
