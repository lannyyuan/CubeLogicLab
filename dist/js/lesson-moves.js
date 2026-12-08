// Traditional notation and the same keys as the Lab's keymap A (V0.6.8): [clockwise, counter-clockwise].
const faces = {
  U:['R','E'], R:['Y','T'], F:['W','Q'], D:['C','V'], L:['B','N'], B:['Z','X'],
};
export const moves = Object.entries(faces).flatMap(([face,[cw,ccw]]) =>
  [[face,cw],[face+"'",ccw],[face+'2',cw+' '+cw]]);
export const cisMove = Object.fromEntries(moves.filter(([move])=>!move.endsWith('2')).map(([move,key])=>[key.toLowerCase(),move]));
export const inverse = move => move.endsWith('2') ? move : move.endsWith("'") ? move[0] : move+"'";
export const same = (a,b) => a.length===b.length && a.every((x,i)=>x===b[i]);
export const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const tr = (zh,en) => document.documentElement.lang==='en' ? en : zh;

// A side sticker gives a direction even when the move leaves the face center fixed.
export function flow(model, move) {
  const face=move[0], axis=model.FACE_NORMAL[face];
  const ref='FB'.includes(face)?'U':'F', normal=model.FACE_NORMAL[ref];
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const indices=model.GEOM.map((_,i)=>i);
  const start=model.GEOM.findIndex(({p,n})=>dot(n,normal)===1&&dot(p,axis)===1&&p.filter(Boolean).length===2);
  const after=model.applyMoves(indices,move).indexOf(start);
  const quarter=move.endsWith('2')?model.applyMoves(indices,face).indexOf(start):after;
  const a=model.GEOM[start].n,b=model.GEOM[quarter].n;
  const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const angle=Math.sign(dot(axis,cross))*Math.PI/(move.endsWith('2')?1:2);
  return {start,after,quarter,angle};
}
