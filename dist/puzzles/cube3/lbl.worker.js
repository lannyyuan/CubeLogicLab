importScripts(...['model.js', 'lbl.bundle.js'].map(p=>p+(self.location?.search||'')));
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

// V0.6.6 · O11. The public frame is white up / green front (the GAN native frame). The beginner method
// keeps its own working frame with the white cross on D: the public frame turned over by x2. The worker
// solves there and converts the output back. Center-anchored moves and piece positions are renamed by
// the same x2. Hand-held moves keep their meaning because the held sequence starts with an explicit x2;
// two leading x2 cancel, so a route that begins "hold white up" asks for no turn-over at all.
function toPublic(result, rotation) {
  const back = M.invertPerm(rotation.perm);
  const pos = ids => ids.map(id => M.framePos(id, back));
  const steps = result.steps.map(step => ({
    ...step,
    parts: step.parts.map(part => ({...part, held: part.held.slice(), lab: part.lab.map(m => M.frameMove(m, back))})),
    mask: {...step.mask, keep: pos(step.mask.keep), focus: pos(step.mask.focus || [])},
  }));
  const first = steps.find(step => step.parts.length);
  if (first) {
    const lead = first.parts[0];
    if (lead.kind === 'rotate' && lead.held[0] === rotation.name) {
      lead.held.shift();
      if (!lead.held.length) first.parts.shift();
    } else {
      first.parts.unshift({kind:'rotate', held:[rotation.name], lab:[], algName:null, times:1});
    }
  }
  return {...result, steps, moves: result.moves.map(m => M.frameMove(m, back))};
}

self.onmessage = function ({data}) {
  const started = Date.now();
  try {
    if (data.cmd === 'init') return self.postMessage({id:data.id, ok:true, ms:0});
    const f = data.payload.facelets;
    if (!/^[URFDLB]{54}$/.test(f) || !M.validate([...f]).ok) throw Error('invalid state');
    // A caller that names its center colors gets the white cross. Without a scheme the letters are solved as given.
    const scheme = data.payload.scheme;
    let rotation = null, workScheme = null;
    if (typeof scheme === 'string' && /^[WYROGB]{6}$/.test(scheme)) {
      const colored = [...scheme].flatMap(c => Array(9).fill(c));
      rotation = M.canonicalFrame(colored, M.LAB_SCHEME);
      if (rotation && !rotation.name) rotation = null;
      if (rotation) {
        const moved = M.applyFrame(colored, rotation.perm);
        workScheme = M.CENTERS.map(i => moved[i]).join('');
      }
    }
    const work = rotation ? M.frameLetters([...f], rotation.perm).join('') : f;
    const raw = CubeLabLBL.solveLBL(work);
    verify(work, raw.steps, raw.moves);
    const result = rotation ? toPublic(raw, rotation) : raw;
    if (rotation) verify(f, result.steps, result.moves);
    const frame = rotation ? {name: rotation.name, scheme: workScheme} : null;
    self.postMessage({id:data.id, ok:true, optimal:false, label:'solve.lblResult', ms:Date.now()-started, ...result, frame});
  } catch (err) {
    self.postMessage({id:data.id, ok:false, error:String(err.message || err)});
  }
};
