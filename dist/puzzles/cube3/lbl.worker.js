importScripts(...['model.js', 'lbl.bundle.js', 'lbl-yellow.js'].map(p=>p+(self.location?.search||'')));
const M = self.CubeModel;
const solved = [...M.FACES].flatMap(face => Array(9).fill(face));
const slots = new Map();
M.GEOM.forEach(({p}, i) => {
  const id = p.join(',');
  if (!slots.has(id)) slots.set(id, []);
  slots.get(id).push(i);
});

// Replays the route's center-anchored moves and checks every protected piece after each step.
function verify(f, steps, moves) {
  const replay = [];
  let state = [...f];
  for (const step of steps) {
    const stepMoves = step.parts.flatMap(part => part.lab);
    if (stepMoves.length !== step.count) throw Error('LBL step count mismatch');
    replay.push(...stepMoves);
    state = M.applyMoves(state, stepMoves.join(' '));
    for (const id of step.mask.keep) {
      if (!slots.get(id)?.every(i => state[i] === solved[i])) throw Error('LBL keep validation failed for ' + id);
    }
  }
  if (replay.join(' ') !== moves.join(' ') || !state.every((v,i) => v === solved[i])) throw Error('LBL verification failed');
}

// Rotate only if input centres differ from the public white-up frame.
function toPublic(result, rotation) {
  const back = M.invertPerm(rotation.perm);
  const pos = ids => ids.map(id => M.framePos(id, back));
  const steps = result.steps.map(step => ({
    ...step,
    parts: step.parts.map(part => ({...part, held: part.held.slice(), lab: part.lab.map(m => M.frameMove(m, back))})),
    mask: {...step.mask, keep: pos(step.mask.keep), focus: pos(step.mask.focus || [])},
  }));
  if(steps.length)steps[0].parts.unshift({kind:'rotate',held:rotation.name.split(' '),lab:[],algName:null,times:1});
  return {...result, steps, moves: result.moves.map(m => M.frameMove(m, back))};
}

self.onmessage = function ({data}) {
  const started = Date.now();
  try {
    if (data.cmd === 'init') return self.postMessage({id:data.id, ok:true, ms:0});
    const f = data.payload.facelets;
    if (!/^[URFDLB]{54}$/.test(f) || !M.validate([...f]).ok) throw Error('invalid state');
    // Keep the unlabelled legacy API for old callers. Named Lab and lesson inputs use the same route.
    const scheme = data.payload.scheme;
    let rotation = null, workScheme = null;
    if (typeof scheme === 'string' && /^[WYROGB]{6}$/.test(scheme)) {
      const colored = [...scheme].flatMap(c => Array(9).fill(c));
      rotation = M.canonicalFrame(colored, M.PUBLIC_SCHEME);
      if (rotation && !rotation.name) rotation = null;
      if (rotation) {
        const moved = M.applyFrame(colored, rotation.perm);
        workScheme = M.CENTERS.map(i => moved[i]).join('');
      }
    }
    const work = rotation ? M.frameLetters([...f], rotation.perm).join('') : f;
    const palette=workScheme||scheme;
    const raw = typeof palette==='string' && /^[WYROGB]{6}$/.test(palette)
      ? CubeYellow.solve(work,palette) : CubeLabLBL.solveLBL(work);
    verify(work, raw.steps, raw.moves);
    const result = rotation ? toPublic(raw, rotation) : raw;
    if (rotation) verify(f, result.steps, result.moves);
    const frame = rotation ? {name: rotation.name, scheme: workScheme} : null;
    self.postMessage({id:data.id, ok:true, optimal:false, label:'solve.lblResult', ms:Date.now()-started, ...result, frame});
  } catch (err) {
    self.postMessage({id:data.id, ok:false, error:String(err.message || err)});
  }
};
