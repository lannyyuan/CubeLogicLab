(function(){
const $=x=>document.getElementById(x),axes=['X','Y','Z'],rows=['QWERTY','ASDFGH','ZXCVBN'],LEGACY_ROWS=rows,ac=['#56c8e6','#b2a2ff','#f0b35d'];
const faces=[['U',[0,1,0],[1,0,0],[0,0,1]],['R',[1,0,0],[0,0,-1],[0,-1,0]],['F',[0,0,1],[1,0,0],[0,-1,0]],['D',[0,-1,0],[1,0,0],[0,0,-1]],['L',[-1,0,0],[0,0,1],[0,-1,0]],['B',[0,0,-1],[-1,0,0],[0,-1,0]]];
let g=[];for(let [f,n,h,v] of faces)for(let r=0;r<3;r++)for(let c=0;c<3;c++)g.push({f,n,h,v,p:n.map((x,i)=>x+(c-1)*h[i]+(r-1)*v[i])});
const idx=new Map(g.map((s,i)=>[s.p+'|'+s.n,i])),rs=[1.3922,1.7696,2.1469],cs=[[.866,.5],[0,-1],[-.866,.5]],sg=[1,1,-1],up={R:1,B:1,D:1,L:0,F:0,U:0};
function inter(a,r,b,s){let x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y),l=(r*r-s*s+d*d)/(2*d),h=Math.sqrt(Math.max(0,r*r-l*l)),u=a[0]+l*x/d,v=a[1]+l*y/d;return[[u+h*y/d,v-h*x/d],[u-h*y/d,v+h*x/d]]}
const pts=g.map(s=>{let[a,b]=[0,1,2].filter(i=>!s.n[i]),m=inter(cs[a],rs[1],cs[b],rs[1]),ref=m[(m[0][1]<m[1][1])===!!up[s.f]?0:1];return inter(cs[a],rs[1+sg[a]*s.p[a]],cs[b],rs[1+sg[b]*s.p[b]]).sort((x,y)=>Math.hypot(x[0]-ref[0],x[1]-ref[1])-Math.hypot(y[0]-ref[0],y[1]-ref[1]))[0]});
function rot(v,a,d){let w=v.slice(),b=(a+1)%3,c=(a+2)%3;w[b]=-d*v[c];w[c]=d*v[b];return w}
function perm(a,l,d){return g.map((s,i)=>s.p[a]===l?idx.get(rot(s.p,a,d)+'|'+rot(s.n,a,d)):i)}
// Nine rings: axis a, layer j, model rotation direction dir. Their 18 turns are the same in every key layout.
const ring=[],legacyOps={};for(let a=0;a<3;a++)for(let j=0;j<3;j++){let l=(j-1)*sg[a],p=perm(a,l,1),i=g.findIndex(s=>s.p[a]===l&&!s.n[a]),ang=k=>Math.atan2(pts[k][1]-cs[a][1],pts[k][0]-cs[a][0]),diff=ang(p[i])-ang(i),cw=Math.atan2(Math.sin(diff),Math.cos(diff))>0?1:-1;for(let k=0;k<2;k++){const dir=k?cw:-cw,q=perm(a,l,dir);ring.push({a,j,dir,p:q});legacyOps[LEGACY_ROWS[a][j*2+k]]=q}}
// V0.6.8 · keymap A (Owner decision). Every keyboard column is one axis turning one way, so a whole column is a
// whole-cube rotation; rows are layers: top = the faces seen in the default view (F U R), middle = slices, bottom = hidden faces.
// Left key of each pair turns ↺ and right key ↻, as seen from that column's visible face. Columns left to right: F–B, U–D, R–L.
const KEYMAP_A={Q:"F'",W:'F',E:"U'",R:'U',T:"R'",Y:'R',A:"S'",S:'S',D:'E',F:"E'",G:'M',H:"M'",Z:'B',X:"B'",C:'D',V:"D'",B:'L',N:"L'"};
const sameP=(x,y)=>x.every((v,i)=>v===y[i]),ringOf=p=>ring.find(r=>sameP(r.p,p));
const turnRing={};for(const f of 'URFDLB'){const r=ringOf(window.CubeModel.PERM[f]);if(!r)throw Error('ring missing '+f);turnRing[f]=r;turnRing[f+"'"]=ring.find(x=>x.a===r.a&&x.j===r.j&&x.dir===-r.dir)}
for(const [slice,face] of [['M','L'],['E','D'],['S','F']]){const r=turnRing[face];turnRing[slice]=ring.find(x=>x.a===r.a&&x.j===1&&x.dir===r.dir);turnRing[slice+"'"]=ring.find(x=>x.a===r.a&&x.j===1&&x.dir===-r.dir)}
let ops={};for(const [k,name] of Object.entries(KEYMAP_A)){const r=turnRing[name],col=rows.find(x=>x.includes(k)).indexOf(k);ops[k]={a:r.a,j:r.j,d:col%2?1:-1,dir:r.dir,col,p:r.p,name}}
for(let col=0;col<6;col++){const c=rows.map(x=>ops[x[col]]);if(new Set(c.map(o=>o.a+':'+o.dir)).size!==1||new Set(c.map(o=>o.j)).size!==3)throw Error('keymap column '+col+' is not one axis and direction')}
// Case files before V0.6.8 store keys of the old row-per-axis layout. Convert each key to the key of the same turn.
function migrateKeys(p){
 if(!p||typeof p!=='object'||p.keymap==='A'||!Array.isArray(p.nodes))return {packet:p,migrated:false};
 const map=Object.fromEntries(Object.entries(legacyOps).map(([k,q])=>[k,Object.keys(ops).find(x=>sameP(ops[x].p,q))]));
 return {migrated:true,packet:{...p,keymap:'A',nodes:p.nodes.map(z=>z&&typeof z==='object'&&typeof z.move==='string'&&Object.hasOwn(map,z.move)?{...z,move:map[z.move]}:z)}};
}
const M=window.CubeModel,letters='URFDLB',symbolToColor=M.DEFAULT_SCHEME,colorToSymbol=Object.fromEntries(Object.entries(symbolToColor).map(([a,b])=>[b,a]));
const pal=Object.fromEntries([...letters].map(face=>[face,M.COLORS[symbolToColor[face]].hex]));
const traditional={};
for(const face of letters){
 const p=M.PERM[face],k=Object.keys(ops).find(k=>ops[k].p.every((v,i)=>v===p[i]));
 if(!k)throw Error('CIS mapping missing: '+face);
 const inverse=Object.keys(ops).find(k=>ops[k].p.every((v,i)=>p[v]===i));
 for(const [suffix,key,power] of [['',k,1],["'",inverse,1],['2',k,2]]){
  const t=face+suffix,base=ops[key],pp=power===2?base.p.map(v=>base.p[v]):base.p.slice();
  traditional[t]={key:power===2?key+' '+key:key,p:pp};
  ops['@'+t]={...base,p:pp,name:t+' · '+traditional[t].key};
 }
}
function label(k){return k&&k.startsWith('@')?k.slice(1):k}
function toActual(s){return s.map(c=>symbolToColor[c]).join('')}
function fromActual(s){return [...s].map(c=>colorToSymbol[c])}
function validateActual(s){return M.validate(s.split(''))}
function isUniform(s){return M.isSolved(s)}
// ---- History graph (V0.4) ----
// Semantic markers are stored separately and may coexist on one node:
//   pin  = user snapshot (Enter toggles only this), auto = automatic 6-HTM checkpoint of a solver route.
//   fork (more than one child), solved (uniform faces) and current are derived, never stored.
function mk(s,p,k,d){return {s,p,k,d,ch:[],pin:false,auto:false}}
let n=[mk(g.map(s=>s.f),null,'',0)],sel={},cur=0,last=null,hover=null,playing=false;
function add(i,k){let s=[];ops[k].p.forEach((d,j)=>s[d]=n[i].s[j]);let x=n.length;n.push(mk(s,i,k,n[i].d+1));n[i].ch.push(x);sel[i]=x;return x}
function loadSampleTree(){rootState(g.map(s=>s.f));let f=add(add(0,'W'),'S');n[f].pin=true;n[f].pinName='示例快照';let b=add(f,'Q');add(b,'A');b=add(f,'R');add(add(b,'F'),'E');b=add(f,'X');add(b,'H');sel[f]=n[f].ch[0];cur=f;draw()}
function path(i){let a=[];while(i!==null){a.unshift(i);i=n[i].p}return a}
function child(i){return n[i].ch.includes(sel[i])?sel[i]:n[i].ch[0]}
function go(i,physical=false){if(i==null||!n[i])return;
 if(cur!==i){manualFork=null;if(!physical)source='';}if(cur!==i)transition(n[cur],n[i],physical);
 cur=i;path(i).slice(1).forEach(x=>sel[n[x].p]=x);last=n[i].k;draw(false,false,physical)}
let distanceMoveSeq=0;
function move(k,physical=false,via=''){
 if(activeRun&&comparison){
  comparison.locked=true;
  // The player can already follow an admitted route. Discard a pending solve
  // without a route if the acquisition frame changed during the worker job.
  if(!comparison.routes.length){
   abortSolve();focusRoute=null;
   if(comparison===solves.at(-1)){solves.pop();comparison=null}
  }else $('solveBoth').disabled=false
 }
 distanceMoveSeq++;forkHint='';let x=n[cur].ch.find(i=>n[i].k===k);if(x===undefined)x=add(cur,k);trackFollow(cur,x,k);go(x,physical);source=physical?'GAN':via||lessonText('键盘','Keyboard');updateBar();document.dispatchEvent(new CustomEvent('cube-logic-move',{detail:{key:k}}))}
// V0.6.8 · follow marks: compare each turn's result with the frames of the chapter route (by state, so a GAN half turn
// arriving as two quarter turns, or a turn reported with another key, still counts as the planned step).
const skey=i=>n[i].s.join('');
function chapterRoute(){const solve=currentSolve();return focusRoute&&solve&&solve.routes.includes(focusRoute)?focusRoute:solve&&solve.routes[0]}
function turnName(k){return k.startsWith('@')?k.slice(1):ops[k]?ops[k].name:k}
function inverseName(m){return m.endsWith("'")?m.slice(0,-1):m.endsWith('2')?m:m+"'"}
function followFrame(r,st,from){const L=r.ids.length;for(let j=0;j<L;j++){const k=(Math.max(0,from)+j)%L;if(skey(r.ids[k])===st)return k}return -1}
function trackFollow(from,to,k){
 const r=chapterRoute();if(!r||!r.moves.length||gan.preview&&!k.startsWith('@'))return;
 const f=r.follow||(r.follow={pos:-1,marks:{},missed:new Set(),slip:null,half:false});
 if(f.node!==from){f.slip=null;f.half=false;f.pos=routeStep(r,from)}
 f.node=to;
 const prev=skey(from),next=skey(to);
 const p=f.pos>=0&&skey(r.ids[f.pos])===prev?f.pos:followFrame(r,prev,f.pos),q=followFrame(r,next,Math.max(p,f.pos));
 if(q>=0){
  const base=p>=0?p:f.pos;
  if(base>=0&&q>base)for(let j=base+1;j<=q;j++)f.marks[j]=f.missed.has(j)?'fixed':'ok';
  else if(p>=0&&q<p)for(const j of Object.keys(f.marks))if(+j>q){delete f.marks[j];f.missed.delete(+j)}
  f.pos=q;f.slip=null;f.half=false;
 }else{
  const base=p>=0?p:f.pos;if(base<0||base>=r.moves.length)return;
  const want=r.moves[base];
  if(p>=0&&!f.slip&&want.endsWith('2')){const s=[];ops[k].p.forEach((d,j)=>s[d]=n[to].s[j]);if(s.join('')===skey(r.ids[base+1])){f.pos=base;f.half=true;f.first=turnName(k);f.anchor=from;return}}
  if(!f.slip){f.slip={step:base+1,want,moves:f.half?[f.first]:[],anchor:f.half?f.anchor:from};alertSlip();f.missed.add(base+1)}
  const m=turnName(k),seq=f.slip.moves;
  if(seq.at(-1)===inverseName(m))seq.pop();else seq.push(m);
  f.pos=base;f.half=want.endsWith('2')&&seq.length===1&&seq[0][0]===want[0];
  if(f.half){f.anchor=f.slip.anchor;f.first=seq[0];f.slip=null}
 }
 const chs=chapters(r),idx=chs.findIndex(c=>f.pos>=c.a&&f.pos<c.b);
 focusChapter={key:r.key,index:idx<0?chs.length-1:idx};
}
function fork(){return path(cur).reverse().find(i=>n[i].ch.length>1)}
function nav(k){if(k==='ArrowLeft')go(n[cur].p);if(k==='ArrowRight')go(forwardNode());if(k==='Home')go(0);if(k==='End'){let x=cur;while(child(x)!==undefined)x=child(x);go(x)}if(k==='Enter'){n[cur].pin=!n[cur].pin;draw()}if(k==='PageUp'||k==='PageDown'){chapterStep(k==='PageUp'?-1:1);return}if(k==='ArrowUp'||k==='ArrowDown'){let f=fork();if(f===undefined)return;let a=n[f].ch,i=a.indexOf(child(f)),x=a[(i+(k==='ArrowUp'?-1:1)+a.length)%a.length],d=n[cur].d-n[f].d;sel[f]=x;manualFork=f;if(!d){draw();return}for(let j=1;j<d&&child(x)!==undefined;j++)x=child(x);go(x)}}
function rings(){let o=ops[hover],X=x=>170+50*x,Y=y=>157+50*y,s='';for(let a=0;a<3;a++){for(let j=0;j<3;j++){let hot=o&&o.a===a&&o.j===j;s+=`<circle data-ring="${a}:${j}" cx="${X(cs[a][0])}" cy="${Y(cs[a][1])}" r="${rs[j]*50}" fill="none" stroke="${ac[a]}" stroke-width="${hot?3.5:1.3}" opacity="${hot?1:.45}"/>`;
 if(a!==1){
  const sign=a===2?-1:1;
  const x=X(cs[a][0])+sign*45/1.4,y=Y(cs[a][1])+Math.sqrt((rs[j]*70)**2-45**2)/1.4;
  s+=`<path d="M${x},${y} L${170+sign*131/1.4},${157+(115+34*j)/1.4}" stroke="${ac[a]}" opacity="${hot?1:.6}"/>`;
 }
 }s+=`<text x="${X(cs[a][0])}" y="${Y(cs[a][1])+4}" text-anchor="middle" fill="${ac[a]}" font-size="13" font-weight="bold">${axes[a]}</text>`}pts.forEach((p,i)=>{let hot=o&&o.p[i]!==i;s+=`<circle data-dot="${i}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${hot?8.4:7.5}" fill="${pal[n[cur].s[i]]}" stroke="${hot?'#fff':'#101620'}" stroke-width="${hot?1.8:1}"/>`});$('r').innerHTML=s;$('op').textContent=o?o.name+' '+(o.d>0?'↻':'↺'):'九环 · 54 个色块';const active=hover||last;
 const highlighted=active?.startsWith('@')?traditional[active.slice(1)]?.key.split(' '):[active];
 keyButtons.forEach(b=>b.classList.toggle('on',!!highlighted?.includes(keyFor(b))));ringFrame(turns.current);paintHints();updateBar();
}
const homeYaw=M.VIEW_YAW??Math.PI/4,homePitch=M.VIEW_PITCH??Math.PI/6;
let yaw=homeYaw,pitch=homePitch,ty=yaw,tp=pitch;
let cameraNode=0,cameraBasis=centreBasis(n[0].s),targetBasis=cameraBasis;
function centreBasis(s){
 const actual=toActual(s);
 // Row order is screen right, top and front. Read the three current centres,
 // including after a slice or a whole-cube turn, without relabelling stickers.
 const basis=[...'RWG'].map(color=>M.FACE_NORMAL[letters[M.CENTERS.findIndex(i=>actual[i]===color)]]);
 const [right,up,front]=basis;
 // Imported, non-standard colour schemes can put red on the opposite side.
 // Never reflect or flatten a physical cube to force an impossible view.
 const side=up.map((_,i)=>up[(i+1)%3]*front[(i+2)%3]-up[(i+2)%3]*front[(i+1)%3]);
 if(side.every((x,i)=>x===right[i]))return basis;
 if(side.some(Boolean))return [side,up,front];
 return M.viewBasis?.(actual)??[[1,0,0],[0,1,0],[0,0,1]];
}
function alignCamera(node){
 turns.cancel();viewMotion.cancel();p2.dataset.orbiting='';
 cameraNode=node;cameraBasis=targetBasis=centreBasis(n[node].s);
}
function camera(v){let [x,y,z]=cameraBasis?cameraBasis.map(a=>a.reduce((s,t,i)=>s+t*v[i],0)):v;let c=Math.cos(yaw),s=Math.sin(yaw),a=c*x-s*z,b=s*x+c*z,p=Math.cos(pitch),q=Math.sin(pitch);return [a,p*y-q*b,q*y+p*b]}
function project(v){let [x,y,z]=camera(v),k=9/(9-z);return [110+38*x*k,105-38*y*k]}
const p2=$('c'), enhanced=new URLSearchParams(location.search).get('p2')!=='svg';
const coat=enhanced&&CubeView.surface(p2,38,105);
if(enhanced)CubeView.menu(p2.closest('.p2pan'));
const turns=CubeView.motion(paintTurn);
// The turn itself illustrates the move. Keep the R9 clock and the explicit turn-motion switch.
function transition(from,to,physical){
 if(!coat||!p2.matches('.coated,.coated2d')||$('lab').inert||!p2.clientWidth||CubeView.reduced()){turns.cancel();return}
 const forward=n[to.p]===from,backward=n[from.p]===to;
 const op=ops[forward?to.k:backward?from.k:''];
 if(!op){turns.cancel();return}
 const axis=[0,0,0];axis[op.a]=1;
 const half=(forward?to.k:from.k).endsWith('2');
 const dir=op.dir*(backward?-1:1);
 const quarter=perm(op.a,(op.j-1)*sg[op.a],dir);
 const sign=dir===ring[(op.a*3+op.j)*2+1].dir?1:-1;
 turns.push({symbols:from.s,quarter,sign,op,half,before:toActual(from.s),axis,layer:(op.j-1)*sg[op.a],
  radians:op.dir*(backward?-1:1)*(half?Math.PI:Math.PI/2),physical})
}
// Follow each sticker from its source. A half turn passes through the
// exact quarter-turn permutation. Face stickers orbit their own centre.
let animatedDots=false;
function ringFrame(turn){
 if(!turn&&!animatedDots)return;
 animatedDots=!!turn;
 const dots=$('r').querySelectorAll('[data-dot]');
 const f=turn?.f||0, second=turn?.half&&f>=.5;
 const t=turn?.half?2*f-(second?1:0):f;
 dots.forEach((dot,i)=>{
  let [x,y]=pts[i];
  if(turn&&turn.quarter[i]!==i){
   const {quarter,op,sign}=turn;
   const j=second?quarter[i]:i,k=quarter[j];
   const face=g[i].n[op.a]!==0;
   const [cx,cy]=face?pts[Math.floor(i/9)*9+4]:cs[op.a];
   const [u,v]=pts[j],[w,z]=pts[k];
   const start=Math.atan2(v-cy,u-cx),delta=Math.atan2(z-cy,w-cx)-start;
   const sweep=face?Math.atan2(Math.sin(delta),Math.cos(delta)):sign*((sign*delta+2*Math.PI)%(2*Math.PI));
   const radius=(1-t)*Math.hypot(u-cx,v-cy)+t*Math.hypot(w-cx,z-cy);
   x=cx+radius*Math.cos(start+t*sweep);y=cy+radius*Math.sin(start+t*sweep);
  }
  dot.setAttribute('cx',170+50*x);dot.setAttribute('cy',157+50*y);
  dot.setAttribute('fill',pal[(turn?.symbols||n[cur].s)[i]]);
 });
 $('r').dataset.angle=p2.dataset.angle;
}
function paintTurn(turn=turns.current){
 const angle=turn?turn.radians*turn.f:0;
 p2.dataset.angle=String(angle*180/Math.PI);
 ringFrame(turn);
 const state=turn?turn.before:toActual(n[cur].s);
 if(coat)coat(state,camera,turn?.axis,turn?.layer,angle);
 p2.dataset.turning=turn?'true':'';
 p2.dataset.displayed=turn?'':state;
 if(!turn)p2.dispatchEvent(new Event('cube-settled'))
}
p2.addEventListener('cube-fallback',turns.finish);
window.addEventListener('lab-hide',turns.finish);
document.addEventListener('visibilitychange',turns.finish);
function cube(){positionMarks?.();let polygons=[];for(let [f,no,h,v] of faces){let normal=camera(no);if(normal[2]<=.0001)continue;let corners=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].map(([a,b])=>project(no.map((x,j)=>1.5*x+a*h[j]+b*v[j])).join(',')).join(' ');polygons.push(`<polygon points="${corners}" fill="#090d13" stroke="#06090e" stroke-width="1.5"/>`);g.forEach((t,i)=>{if(t.f!==f)return;let p=t.p.map((v,j)=>v+.505*t.n[j]),q=[[-.44,-.44],[.44,-.44],[.44,.44],[-.44,.44]].map(([a,b])=>project(p.map((x,j)=>x+a*t.h[j]+b*t.v[j])).join(',')).join(' ');polygons.push(`<polygon data-sticker="${i}" points="${q}" fill="${pal[n[cur].s[i]]}" stroke="#101620" stroke-width="1.8" stroke-linejoin="round"/>`)})}$('c').innerHTML=polygons.join('');paintHints();$('c').dataset.state=toActual(n[cur].s);paintTurn()}
// Rotate the camera's reference frame as a rigid body when middle slices moved
// the centres. Linear blending would flatten the cube on opposite viewpoints.
function basisPath(from,to){
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
 const cosine=(from.reduce((s,v,i)=>s+dot(v,to[i]),0)-1)/2;
 if(cosine>1-1e-12)return null;
 let axis=from.map((v,i)=>cross(v,to[i])).reduce((a,b)=>a.map((x,i)=>x+b[i]));
 // At 180 degrees the skew part vanishes. The longest bisector is the axis.
 if(Math.hypot(...axis)<1e-8)axis=from.map((a,i)=>a.map((x,j)=>x+to[i][j]))
  .sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0];
 const length=Math.hypot(...axis),angle=Math.acos(Math.max(-1,cosine));
 axis=axis.map(x=>x/length);
 return t=>{
  const c=Math.cos(t*angle),s=Math.sin(t*angle);
  return from.map(v=>{
   const p=cross(axis,v),d=dot(axis,v);
   return v.map((x,i)=>c*x+s*p[i]+(1-c)*d*axis[i]);
  });
 };
}
// An independent instance of the layer clock keeps BLE turns and the camera concurrent.
const viewMotion=CubeView.motion(frame=>{
 if(frame){
  if(!frame.dragged){yaw=frame.y+frame.dy*frame.f;pitch=frame.p+frame.dp*frame.f}
  if(frame.path)cameraBasis=frame.path(frame.f);
 }else{
  yaw=ty;pitch=tp;cameraBasis=targetBasis;
 }
 p2.dataset.orbiting=frame?'true':'';
 cube();
});
function orbit(k){
 if(k==='left')ty-=Math.PI/2;
 if(k==='right')ty+=Math.PI/2;
 if(k==='up')tp+=Math.PI/4;
 if(k==='down')tp-=Math.PI/4;
 if(k==='reset'){
  ty=homeYaw;tp=homePitch;
  cameraNode=cur;targetBasis=centreBasis(n[cur].s);
 }
 viewMotion.cancel();
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const dy=wrap(ty-yaw),dp=wrap(tp-pitch),path=basisPath(cameraBasis,targetBasis);
 if(!path&&Math.abs(dy)+Math.abs(dp)<1e-9){
  yaw=ty;pitch=tp;cameraBasis=targetBasis;p2.dataset.orbiting='';cube();return;
 }
 viewMotion.push({y:yaw,p:pitch,dy,dp,path});
}
window.addEventListener('lab-hide',viewMotion.finish);
document.addEventListener('visibilitychange',viewMotion.finish);
document.querySelectorAll('#lab [data-view]').forEach(b=>b.onclick=()=>{orbit(b.dataset.view);$('lab').focus({preventScroll:true})});
$('c').addEventListener('dblclick',()=>orbit('reset'));
let drag=null;const cv=$('c');cv.addEventListener('pointerdown',e=>{e.preventDefault();
 // Direct manipulation takes over at the displayed angle. A centre correction
 // may still finish independently of the pointer.
 if(viewMotion.current?.path)viewMotion.current.dragged=true;
 else {viewMotion.cancel();p2.dataset.orbiting=''}
 ty=yaw;tp=pitch;drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.015;pitch-=(drag.y-e.clientY)*.015;drag={x:e.clientX,y:e.clientY};ty=yaw;tp=pitch;cube()});['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,()=>{drag=null}));
// ---- Routes, lanes and focus (V0.4) ----
let solves=[],comparison=null,focusRoute=null,focusChapter=null,forkHint='',renderedSolve=null,marksSig='';
const routeByKey={};let layoutMode=new URLSearchParams(location.search).get('layout')==='a'?'a':'b';
function setLayout(mode){layoutMode=mode;$('lab').classList.toggle('layout-a',mode==='a');$('lab').classList.toggle('layout-b',mode==='b');$('layoutA').setAttribute('aria-pressed',String(mode==='a'));$('layoutB').setAttribute('aria-pressed',String(mode==='b'))}
setLayout(layoutMode);$('layoutA').onclick=()=>setLayout('a');$('layoutB').onclick=()=>setLayout('b');
const routeKinds=['lbl','cfop','short'],routeOrder={lbl:0,cfop:1,short:2},routeTitle={lbl:'传统逐层复原',cfop:'CFOP 速拧法',short:'最少步数搜索'},routeColor={short:'#56c8e6',lbl:'#b2a2ff',cfop:'#76dfbf'},exploreColor='#9eacc0',teal='#76dfbf',amber='#f0b35d',okGreen='#8be28b';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function routeOf(i){const k=n[i]&&n[i].rt;return k?routeByKey[k]:null}
function routesFrom(i){return Object.values(routeByKey).filter(r=>r.origin===i)}
// Route that the current state belongs to. At a shared origin the selected child decides; nothing is advanced.
function activeRoute(){
 if(n[cur]?.rt&&cur!==focusRoute?.origin&&focusRoute?.follow?.node!==cur)return routeOf(cur);
 if(focusRoute&&manualFork!==cur&&routeStep(focusRoute,cur)>=0)return focusRoute;
 if(focusRoute&&focusRoute.origin===cur&&!focusRoute.moves.length)return focusRoute;
 const c=child(cur);if(c!==undefined){let x=routeOf(c);if(x&&x.origin===cur)return x}
 let r=routeOf(cur);if(r)return r;
 const zero=routesFrom(cur).filter(x=>!x.moves.length);if(zero.length)return zero[zero.length-1];
 return null;
}
// A route frame may be reached through its tree node, a keyboard branch or GAN packets.
let gan={live:false,preview:false},manualFork=null,source='',preferred='lbl',sound,pointed=-1;
try{preferred=localStorage.getItem('cubeLogic.route')||preferred}catch{}
function routeStep(r,i){
 if(!r||i==null)return -1;
 const byId=r.ids.indexOf(i);if(byId>=0)return byId;
 const f=r.follow;
 if(f?.node===i&&f.half)return f.pos;
 if(i!==cur)return -1;
 return followFrame(r,skey(i),f?.pos??0);
}
function positionNode(){const r=chapterRoute();return r?.ids[routeStep(r,cur)]}
function forwardNode(){
 const r=chapterRoute(),s=routeStep(r,cur);
 return manualFork===cur||s<0?child(cur):r.ids[s+1];
}
function liveFollow(r){
 const f=r?.follow;
 if(!f)return null;
 return f.node===cur&&!gan.preview?f:{marks:f.marks,pos:-1};
}
function promptMove(){
 const r=chapterRoute(),f=liveFollow(r),s=routeStep(r,cur);
 if(gan.preview||!r)return null;
 return f?.slip?inverseName(f.slip.moves.at(-1)):f?.half?f.first:r.moves[s<0?-1:s];
}
function moveKeys(m){return traditional[m]?.key||Object.keys(KEYMAP_A).find(k=>KEYMAP_A[k]===m)||''}
function correction(f){
 const seq=f.slip.moves.slice().reverse().map(inverseName);
 return lessonText(gan.live?'请在实物上转回 ':'转 ',gan.live?'On your physical cube, turn ':'Turn ')+seq.map(m=>m+lessonText('（键 '+moveKeys(m)+'）',' (key '+moveKeys(m)+')')).join(' → ')+lessonText(' 撤回',' to undo');
}
function undoSlip(){
 const f=liveFollow(chapterRoute());
 if(gan.live||!f?.slip)return;
 const back=f.slip.anchor;f.node=back;f.slip=null;f.half=false;go(back);
}
function control(text,fn){const b=document.createElement('button');b.type='button';b.className='ctl';b.textContent=text;b.onclick=fn;return b}
function slipPanel(f){
 const w=document.createElement('div');w.className='follow-slip';w.setAttribute('role','alert');w.dataset.i18nIgnore='';
 const {step,want,moves}=f.slip;
 w.textContent=lessonText('✗ 第 '+step+' 步转错：应转 '+want+'，你转的是 '+moves.join(' ')+'。','✗ Step '+step+' is wrong: expected '+want+', you turned '+moves.join(' ')+'. ')+correction(f);
 w.append(' ');if(!gan.live)w.append(control(lessonText('↶ 撤回这 '+moves.length+' 步','↶ Undo '+moves.length+' turns'),undoSlip));
 w.append(control(lessonText('从当前局面重算','Solve from here'),()=>$('solveBoth').click()));
 return w;
}
function alertSlip(){
 if(!$('slipFeedback').checked)return;
 if(navigator.vibrate?.(36))return;
 try{sound??=new AudioContext();const o=sound.createOscillator(),gain=sound.createGain();gain.gain.value=.05;o.frequency.value=330;o.connect(gain).connect(sound.destination);o.start();o.stop(sound.currentTime+.085)}catch{}
}
let toastFrame=0;
function scheduleToast(){
 if(!toastFrame)toastFrame=requestAnimationFrame(()=>{toastFrame=0;toast()});
}
function toast(){
 const w=document.querySelector('#chapterDetail .follow-slip'),t=$('turnAlert'),b=w?.getBoundingClientRect();
 if(!b||gan.preview||$('lab').inert||document.querySelector('dialog[open]')||(b.height&&b.top>=$('labTop').getBoundingClientRect().bottom&&b.bottom<=innerHeight-40)){t.hidden=true;return}
 const f=liveFollow(chapterRoute());t.hidden=!f?.slip;
 if(!t.hidden)t.textContent='✗ '+correction(f);
}
function updateBar(){
 const f=liveFollow(chapterRoute()),m=hover?turnName(hover):last?turnName(last):null;
 const next=promptMove(),k=m&&moveKeys(m);
 const action=m?lessonText(({R:'右层',L:'左层',F:'前层',B:'后层',U:'顶层',D:'底层',S:'中层 S',M:'中层 M',E:'中层 E'})[m[0]]+(m.endsWith('2')?'半转':m.endsWith("'")?'逆转':'顺转'),m.endsWith('2')?'half turn':m.endsWith("'")?'counterclockwise':'clockwise'):'';
 const face=pointed<0?'':lessonText(['顶','右','前','底','左','后'][Math.floor(pointed/9)]+'面第 '+(Math.floor(pointed/3)%3+1)+' 行第 '+(pointed%3+1)+' 列',g[pointed].f+' · row '+(Math.floor(pointed/3)%3+1)+' col '+(pointed%3+1));
 $('turnLine').textContent=face||[(gan.preview?lessonText('历史预览','History'):hover?lessonText('预览','Preview'):source),m?k+' ↔ '+m:'',action,f?.half?lessonText('已转一半','Half done'):'',f?.slip?lessonText('转回 ','Undo ')+next+' · '+moveKeys(next):next?lessonText('下一步 ','Next ')+next+' · '+moveKeys(next):''].filter(Boolean).join(' · ')||lessonText('按 Y 试试右层顺转 R','Try Y to turn R clockwise');
 $('ganLine').hidden=!gan.live;
 $('ganLine').querySelector('span').textContent=gan.preview?lessonText('预览 · 非实体局面','Preview · virtual state'):lessonText('GAN 实时','GAN live');
 $('packetCounts').textContent=lessonText('收到 / 已显示 ','Received / displayed ')+gan.count+' / '+(gan.shown??'—');
 $('toPhysical').hidden=!gan.preview;$('toPhysical').textContent=lessonText('返回实体魔方','Return to physical cube')+' · S'+gan.node;
 document.querySelector('.views').classList.toggle('reviewing',gan.preview);
 if(gan.live)scheduleToast();else toast();
}
document.addEventListener('gan-position',e=>{
 const changed=gan.preview!==e.detail.preview||gan.live!==e.detail.live;
 gan=e.detail;
 if(changed){$('lab').classList.toggle('following',!!activeRoute()&&!gan.preview);renderChapter();paintHints()}
 updateBar();
});
window.addEventListener('scroll',toast,{passive:true});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.altKey||$('lab').inert||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable],[role=textbox]'))return;
 if(e.key==='?'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('helpToggle').click();return}
 if(!gan.live&&!e.shiftKey&&liveFollow(chapterRoute())?.slip&&((e.key==='Backspace'&&!e.ctrlKey&&!e.metaKey)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'))){e.preventDefault();undoSlip()}
});

function currentSolve(){return focusRoute?solves[focusRoute.solve-1]:comparison}
function fullLine(){const a=path(cur);let x=cur;while(child(x)!==undefined){x=child(x);a.push(x)}return a}
// Lane decomposition: a lane continues through the first child with the same provenance;
// every other child (another solver route or a user exploration) starts a new lane anchored at its parent.
let exploreCount=0;
function buildLanes(){
 const lanes=[],laneOf=[],queue=[[0,null]];
 while(queue.length){
  const [start,anchor]=queue.shift(),lane={id:lanes.length,start,anchor,nodes:[]};lanes.push(lane);let i=start;
  for(;;){lane.nodes.push(i);laneOf[i]=lane.id;const kids=n[i].ch;if(!kids.length)break;const pr=n[i].rt||'',cont=kids.find(x=>(n[x].rt||'')===pr);kids.forEach(x=>{if(x!==cont)queue.push([x,i])});if(cont===undefined)break;i=cont}
  const r=routeOf(start);lane.route=r;
  if(r)lane.name=r.label;else if(start===0)lane.name='主线 · 起点';else{if(!n[start].laneName)n[start].laneName='探索 '+(++exploreCount);lane.name=n[start].laneName}
  lane.color=r?routeColor[r.id]:exploreColor;
 }
 return {lanes,laneOf};
}
function markerText(i){return (n[i].ch.length>1?' ◆':'')+(n[i].auto?' ●':'')+(n[i].pin?' ⚑':'')+(isUniform(n[i].s)?' ✓':'')}
function where(i,L){const r=routeOf(i)||(i===cur?activeRoute():null);if(r){const s=routeStep(r,i);if(s>=0)return r.key+' · 第 '+s+'/'+r.moves.length+' 步'}const lane=L.lanes[L.laneOf[i]];return (lane?lane.name:'')+' · 深度 '+n[i].d}
// Global overview: every lane fitted to the panel width; markers only, no horizontal scrolling.
function overview(L){const routeNode=positionNode();
 const host=$('overview'),W=Math.max(280,host.clientWidth||600),narrow=W<520,lw=narrow?84:132,x0=lw+8,x1=W-14,maxD=Math.max(6,...n.map(x=>x.d)),sx=d=>x0+(x1-x0)*d/maxD,rowH=Math.max(13,Math.min(24,Math.floor(230/L.lanes.length))),line=new Set(fullLine()),curLane=L.laneOf[cur];
 let s='';
 L.lanes.forEach((lane,j)=>{
  const y=13+j*rowH,first=lane.nodes[0],end=lane.nodes[lane.nodes.length-1],ad=lane.anchor==null?n[first].d:n[lane.anchor].d,active=j===curLane,onLine=lane.nodes.some(i=>line.has(i)),col=active?lane.color:onLine?lane.color+'bb':'#53637b';
  s+=`<g class="lane${active?' on':''}" data-lane="${j}" style="cursor:pointer"><title>${esc(lane.name)} · ${lane.nodes.length} 个状态 · 点击跳到最近节点</title><rect x="0" y="${y-rowH/2}" width="${W}" height="${rowH-1}" rx="4" fill="${active?'#76dfbf12':'#0000'}"/>`;
  s+=`<text x="5" y="${y+4}" font-size="11" fill="${active?'#e8edf5':'#9eacc0'}">${esc(lane.name.length>(narrow?11:19)?lane.name.slice(0,narrow?10:18)+'…':lane.name)}</text>`;
  if(lane.anchor!=null)s+=`<path data-parent="${lane.anchor}" data-branch="${first}" d="M${sx(ad)} ${13+L.laneOf[lane.anchor]*rowH}V${y}" stroke="${col}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
  s+=`<path d="M${sx(ad)} ${y}H${Math.max(sx(ad)+2,sx(n[end].d))}" stroke="${col}" stroke-width="${active?3.4:2}" stroke-linecap="round"/>`;
  for(const i of lane.nodes){const x=sx(n[i].d);
   if(n[i].ch.length>1)s+=`<polygon points="${x},${y-5} ${x+5},${y} ${x},${y+5} ${x-5},${y}" fill="${amber}"/>`;
   else if(n[i].auto)s+=`<circle cx="${x}" cy="${y}" r="2.6" fill="#101620" stroke="${teal}" stroke-width="1.4"/>`;
   if(n[i].pin)s+=`<path d="M${x} ${y-3}v-9h6l-2 2 2 3h-6" fill="${amber}"/>`;
   if(i===end&&isUniform(n[i].s)&&i!==0)s+=`<text x="${x+5}" y="${y+4}" font-size="11" fill="${okGreen}">✓</text>`;
   if(i===cur||i===routeNode)s+=`<circle cx="${x}" cy="${y}" r="6.5" fill="none" stroke="${teal}" stroke-width="2"/>`;
  }
  s+='</g>';
 });
 const h=(L.lanes.length-1)*rowH+27;
 host.innerHTML=`<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="全局分支概览">${s}</svg>`;
 host.querySelectorAll('.lane').forEach(el=>el.onclick=e=>{const lane=L.lanes[+el.dataset.lane],b=host.querySelector('svg').getBoundingClientRect(),d=((e.clientX-b.left)*W/b.width-x0)/(x1-x0)*maxD;let best=lane.nodes[0];for(const i of lane.nodes)if(Math.abs(n[i].d-d)<Math.abs(n[best].d-d))best=i;go(best);$('lab').focus({preventScroll:true})});
}
// Whole-tree detail: shared depth axis; only unmarked linear depth bands may be compressed.
let treeViewportKey='',treeForceCenter=false;
function detail(L){const routeNode=positionNode();
 const host=$('tree'),W=Math.max(280,host.clientWidth||600),line=new Set(fullLine()),narrow=W<520,step=narrow?36:44,gapW=55,maxD=Math.max(...n.map(x=>x.d)),near=n[cur].d;
 const semantic=new Set([0,maxD]),atDepth=new Map();
 n.forEach((v,i)=>{if(!atDepth.has(v.d))atDepth.set(v.d,[]);atDepth.get(v.d).push(i);if(v.ch.length!==1||v.pin||v.auto||v.p!==null&&n[v.p].ch.length>1||i===cur||v.rt&&n[v.p]?.rt!==v.rt)semantic.add(v.d)});
 const compact=(maxD+1)*step+42>W;
 const columns=[],coords=new Map();let x=23;
 for(let d=0;d<=maxD;){
  if(!compact||semantic.has(d)||Math.abs(d-near)<=4){columns.push({d,x});coords.set(d,x);x+=step;d++;continue}
  let end=d;while(end+1<=maxD&&!semantic.has(end+1)&&Math.abs(end+1-near)>4)end++;
  if(end===d){columns.push({d,x});coords.set(d,x);x+=step;d++;continue}
  const gx=x+(gapW-step)/2;columns.push({gap:true,a:d,b:end,x:gx});for(let k=d;k<=end;k++)coords.set(k,gx);x+=gapW;d=end+1;
 }
 const width=Math.max(W-2,x+16),dense=L.lanes.length>6,rowH=dense?48:64,y=j=>(dense?26:32)+j*rowH,h=Math.max(90,L.lanes.length*rowH+12),visible=new Set(columns.filter(c=>!c.gap).map(c=>c.d)),curLane=L.laneOf[cur],oldLeft=host.scrollLeft,oldTop=host.scrollTop;
 let s='',edges='',nodes='';
 columns.filter(c=>c.gap).forEach(c=>{
  const i=[...line].find(i=>n[i].d>=c.a&&n[i].d<=c.b)??atDepth.get(c.a)[0];
  s+='<g data-gap="'+i+'" role="button" tabindex="0" style="cursor:pointer"><title>折叠 '+(c.b-c.a+1)+' 步 · 点击展开到此段</title><rect x="'+(c.x-23)+'" y="2" width="46" height="'+(h-4)+'" rx="5" fill="#263344" opacity=".42"/><text x="'+c.x+'" y="13" fill="#b5c1d1" font-size="11" text-anchor="middle">⋯ '+(c.b-c.a+1)+'</text></g>';
 });
 for(const lane of L.lanes){
  const yy=y(lane.id),active=lane.id===curLane,onLine=lane.nodes.some(i=>line.has(i)),col=active?lane.color:onLine?lane.color+'cc':'#697e99',first=lane.nodes[0],end=lane.nodes.at(-1),a=lane.anchor;
  if(active)s+='<rect x="0" y="'+(yy-23)+'" width="'+width+'" height="'+(rowH-3)+'" rx="5" fill="#76dfbf0c"/>';
  if(a!==null){const ax=coords.get(n[a].d),ay=y(L.laneOf[a]),fx=coords.get(n[first].d);edges+='<path data-parent="'+a+'" data-branch="'+first+'" d="M'+ax+' '+ay+' V'+yy+' H'+fx+'" stroke="'+col+'" stroke-width="1.6" fill="none"/>'}
  const ax=coords.get(n[first].d),bx=coords.get(n[end].d);
  edges+='<path d="M'+ax+' '+yy+' H'+bx+'" stroke="'+col+'" stroke-width="'+(onLine?2.5:1.6)+'" stroke-linecap="round" fill="none"/>';
  for(const i of lane.nodes){
   const v=n[i];if(!visible.has(v.d))continue;
   const px=coords.get(v.d),on=i===cur||i===routeNode,isFork=v.ch.length>1,r=routeOf(i)||(on?activeRoute():null),st=r?routeStep(r,i):-1,c=line.has(i)?lane.color:'#899bb3';
   nodes+='<g data-i="'+i+'" role="button" tabindex="0" style="cursor:pointer"><title>S'+i+esc(markerText(i))+' · '+esc(where(i,L))+'</title>';
   nodes+='<circle cx="'+px+'" cy="'+yy+'" r="15" fill="transparent"/>';
   nodes+=isFork?'<polygon points="'+px+','+(yy-8)+' '+(px+8)+','+yy+' '+px+','+(yy+8)+' '+(px-8)+','+yy+'" fill="'+amber+'"/>':'<circle cx="'+px+'" cy="'+yy+'" r="'+(on?6:4.8)+'" fill="'+c+'"/>';
   if(v.auto){const lbl=st>=0?st:routesFrom(i).length?0:'●';nodes+='<rect x="'+(px-11)+'" y="'+(yy-25)+'" width="22" height="13" rx="6.5" fill="#123a35" stroke="'+teal+'"/><text x="'+px+'" y="'+(yy-15.5)+'" font-size="11" fill="'+teal+'" text-anchor="middle">'+lbl+'</text>'}
   if(v.pin)nodes+='<path d="M'+(px+7)+' '+(yy-5)+'v-11h9l-3 3 3 4h-9" fill="'+amber+'"/>';
   if(isUniform(v.s)&&i!==0)nodes+='<text x="'+(px+8)+'" y="'+(yy+13)+'" font-size="11" fill="'+okGreen+'">✓</text>';
   if(on)nodes+='<circle cx="'+px+'" cy="'+yy+'" r="11" fill="none" stroke="'+teal+'" stroke-width="2"/>';
   nodes+='<text x="'+px+'" y="'+(yy+(dense?17:20))+'" fill="'+(on?teal:'#b5c1d1')+'" font-size="11" text-anchor="middle">'+esc(label(v.k)||'起点')+'</text>';
   if(!dense&&(on||i===first||i===end||isFork))nodes+='<text x="'+px+'" y="'+(yy+32)+'" fill="'+(on?teal:'#8799b0')+'" font-size="11" text-anchor="middle">S'+i+'</text>';
   nodes+='</g>';
  }
 }
 host.innerHTML='<svg width="'+width+'" height="'+h+'" viewBox="0 0 '+width+' '+h+'" role="img" aria-label="完整分支树">'+s+edges+nodes+'</svg>';
 const click=(e,fn)=>{e.onclick=fn;e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.stopPropagation();ev.preventDefault();fn()}}};
 host.querySelectorAll('[data-i],[data-gap]').forEach(e=>click(e,()=>{go(+(e.dataset.i??e.dataset.gap));$('lab').focus({preventScroll:true})}));
 const key=cur+'|'+W+'|'+n.length;
 if(key!==treeViewportKey||treeForceCenter){treeViewportKey=key;const px=coords.get(near),yy=y(curLane);host.scrollLeft=treeForceCenter||px<oldLeft+24||px>oldLeft+W-30?Math.max(0,px-W*.65):oldLeft;host.scrollTop=treeForceCenter||yy<oldTop+24||yy>oldTop+host.clientHeight-30?Math.max(0,yy-host.clientHeight*.45):oldTop}
 else{host.scrollLeft=oldLeft;host.scrollTop=oldTop}
 treeForceCenter=false;const pan=$('treePan'),overflowX=host.scrollWidth>host.clientWidth+2;pan.hidden=!overflowX&&host.scrollHeight<=host.clientHeight+2;$('treeEarlier').disabled=$('treeLater').disabled=!overflowX;
 renderForkContext(L);
}
function renderForkContext(L){
 const host=$('forkContext');host.replaceChildren();
 const ancestry=path(cur),forks=ancestry.filter(i=>n[i].ch.length>1).slice(-3);
 // Current fork plus the nearest two ancestor forks; otherwise two ancestors.
 if(forks.at(-1)!==cur&&forks.length>2)forks.shift();
 host.hidden=!forks.length;
 for(const f of forks.reverse()){
  const row=document.createElement('div');row.className='fork-context-row';
  const cap=document.createElement('span');cap.className='note';cap.textContent='分叉 S'+f;row.append(cap);
  const chips=document.createElement('div');chips.className='fork-context-chips';
  const chosen=ancestry[ancestry.indexOf(f)+1]??child(f);
  for(const c of n[f].ch){
   const lane=L.lanes[L.laneOf[c]],b=document.createElement('button');b.className='ctl fork-context-chip'+(c===chosen?' on':'');b.dataset.fork=f;b.dataset.child=c;b.style.setProperty('--branch-color',lane.color);
   b.textContent=(c===chosen?'● ':'↳ ')+label(n[c].k)+' · S'+c+' · '+lane.name;
   b.title='跳转至此分支';b.onclick=()=>{go(c);$('lab').focus({preventScroll:true})};chips.append(b);
  }
  row.append(chips);host.append(row);
 }
}
$('treeEarlier').onclick=()=>$('tree').scrollBy({left:-Math.max(160,$('tree').clientWidth*.75)});
$('treeLater').onclick=()=>$('tree').scrollBy({left:Math.max(160,$('tree').clientWidth*.75)});
$('treeNow').onclick=()=>{treeForceCenter=true;detail(buildLanes())};

function focusLine(L){
 const r=activeRoute(),st=routeStep(r,cur),nx=forwardNode(),lane=L.lanes[L.laneOf[cur]],origins=routesFrom(cur).filter(x=>x.moves.length),f=fork();
 let t=(r&&st>=0?r.label+' · 第 '+st+'/'+r.moves.length+' 步':lane?lane.name:'')+' · S'+cur+' · 深度 '+n[cur].d+' · 下一步 '+(nx===undefined?'—（末端）':label(n[nx].k)+(n[nx].k.startsWith('@')?'（CIS '+traditional[label(n[nx].k)].key+'）':''));
 $('focusInfo').textContent=liveFollow(r)?.half?lessonText('路线 '+r.key+' · 第 '+(r.follow.pos+1)+' 步进行中','Route '+r.key+' · step '+(r.follow.pos+1)+' in progress'):t;
 let info=f===undefined?'退回历史节点，再执行不同操作，即可产生新分支；旧分支不会被替换。':`分叉 S${f} · 已选 ${n[f].ch.indexOf(child(f))+1}/${n[f].ch.length} 分支 · ↑↓ 选择其他路径`;
 if(origins.length>1)info=`共享起点 S${cur} · ${origins.map(x=>x.label).join(' / ')} · ↑↓ 选择路线（不前进），→ 进入`;
 $('info').textContent=info+(forkHint?' · '+forkHint:'');
}
// Snapshot panel: user pins only; automatic checkpoints live with each route's chapters and cannot be deleted.
function renderMarks(L){
 const pins=n.map((_,i)=>i).filter(i=>n[i].pin),sig=pins.map(i=>i+':'+(n[i].pinName||'')+':'+(n[i].rt||'')+':'+n[i].auto).join(',')+'|'+cur+'|'+n[cur].pin+'|'+Object.keys(routeByKey).length;
 if(sig===marksSig)return;marksSig=sig;
 const host=$('marks');host.replaceChildren();
 const head=document.createElement('div');head.className='marks-head';head.innerHTML=`<span class="sub">快照 · ⚑ ${pins.length}</span><span class="note">Enter 固定 / 取消当前状态；● 自动校验点由路线生成，不可删除；快照仅存于本页内存。</span>`;host.append(head);
 const list=document.createElement('div');list.className='mark-list';host.append(list);
 if(!n[cur].pin){const c=document.createElement('article');c.className='mark-card ghost';c.innerHTML=`<b>当前 S${cur}</b><small>${esc(where(cur,L))}${esc(markerText(cur))}</small>`;const btn=document.createElement('button');btn.className='ctl';btn.textContent='⚑ 固定为快照';btn.dataset.act='pin';btn.onclick=()=>{n[cur].pin=true;draw();$('lab').focus({preventScroll:true})};c.append(btn);list.append(c)}
 for(const i of pins){
  const c=document.createElement('article');c.className='mark-card'+(i===cur?' active':'');c.dataset.node=i;
  const name=document.createElement('input');name.value=n[i].pinName||'';name.placeholder='命名 S'+i;name.setAttribute('aria-label','快照名称 S'+i);name.onchange=()=>{n[i].pinName=name.value.trim();marksSig=''};c.append(name);
  const meta=document.createElement('small');meta.textContent='S'+i+' · '+where(i,L)+markerText(i);c.append(meta);
  c.insertAdjacentHTML('beforeend',netSVG(n[i].s));
  const row=document.createElement('div');row.className='mark-actions';
  for(const [act,txt] of [['jump','跳转'],['fork','从此分叉'],['unpin','取消 ⚑']]){const b=document.createElement('button');b.className='ctl';b.dataset.act=act;b.textContent=txt;b.onclick=()=>{if(act==='unpin'){n[i].pin=false;draw()}else{if(act==='fork')forkHint=`已定位 S${i}：输入键位即新建分支，原分支保留`;go(i)}$('lab').focus({preventScroll:true})};row.append(b)}
  c.append(row);list.append(c);
 }
 const active=list.querySelector('.mark-card.active');if(active)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-8);
}
let timelineFrame=0;
function paintTimeline(L){
 overview(L);detail(L);focusLine(L);renderMarks(L)
}
function draw(restoreFocus=false,historyOnly=false,physical=false){
 if(!historyOnly){rings();cube()}
 const L=buildLanes(),r=activeRoute();if(r&&!restoreFocus){focusRoute=r;syncChapter(r)}
 // Every GAN notification advances the model and feedback. Only the latest
 // branch diagram can be seen in a frame. Never replay a stale tree.
 if(timelineFrame){cancelAnimationFrame(timelineFrame);timelineFrame=0}
 if(physical)timelineFrame=requestAnimationFrame(()=>{timelineFrame=0;paintTimeline(buildLanes())});
 else paintTimeline(L);
 refreshSolution();
 $('state').textContent=(r&&routeStep(r,cur)>=0?'路线 '+r.key+' · 第 '+routeStep(r,cur)+'/'+r.moves.length+' 步':cur===0?'实验起点':(L.lanes[L.laneOf[cur]]?.name||'探索')+' · 深度 '+n[cur].d)+markerText(cur);
 if(liveFollow(r)?.half)$('state').textContent=lessonText('路线 '+r.key+' · 第 '+(r.follow.pos+1)+' 步进行中','Route '+r.key+' · step '+(r.follow.pos+1)+' in progress');
 $('lab').classList.toggle('following',!!r&&!gan.preview);
 $('lab').classList.toggle('no-history',n.length===1);$('lab').classList.toggle('no-routes',!currentSolve());
 paintHints();updateBar();
 $('depth').textContent='状态 S'+cur+' · 深度 '+n[cur].d+(n[cur].ch.length>1?' · 分叉点':'');$('depth').classList.add('state-id');updateTop();
 $('count').textContent=n.length+' 个状态 · '+L.lanes.length+' 条分支';
 const moves=path(cur).map(i=>label(n[i].k)).filter(Boolean);$('path').textContent='路径 '+(moves.length>36?'… '+moves.slice(-36).join(' '):moves.join(' '));
 document.querySelectorAll('#lab [data-nav]').forEach(e=>{e.disabled=e.dataset.nav==='ArrowLeft'?n[cur].p===null:e.dataset.nav==='ArrowRight'?forwardNode()===undefined:['ArrowUp','ArrowDown'].includes(e.dataset.nav)?fork()===undefined:['PageUp','PageDown'].includes(e.dataset.nav)?!(focusRoute&&focusRoute.moves.length):false});refreshCaseControls();document.dispatchEvent(new Event('cube-logic-state-change'));
}
let resizeTimer=0;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{marksSig='';draw()},120)});
$('keys').innerHTML=rows.map((r,i)=>`<b class="keyrow" title="${['看得见的面','中层','背面'][i]}">${['面','中','背'][i]}</b>`+r.split('').map(k=>`<button class="key" data-k="${k}" style="--c:${ac[ops[k].a]}"><b>${k}</b><small>${ops[k].d<0?'↺':'↻'} ${ops[k].name}</small></button>`).join('')).join('');
// Use the same permutation, direction and layer as the keyboard, including M/E/S.
const ringHost=$('ringHost'), keyMode=$('keyMode');
for(let a=0;a<3;a++)for(let j=0;j<3;j++){
 const pair=document.createElement('div');
 pair.className='ringPair';
 // Anchor labels in the 500 × 480 layout. Scale the existing SVG by 1.4 about (170,157).
 const x=a===1?250:a===2?77:423, y=a===1?180-rs[j]*70:365+34*j;
 pair.style.cssText='left:'+x/5+'%;top:'+y/4.8+'%;--c:'+ac[a];
 const keys=rows.join('').split('').filter(k=>ops[k].a===a&&ops[k].j===j);
 for(const key of keys){
  const button=document.createElement('button');
  button.type='button';button.dataset.ringKey=key;
  button.innerHTML='<span></span>';pair.append(button);
 }
 ringHost.append(pair);
}
const positionMarks=window.createOuterMarks?.({ringHost,p2,ops,rows,sg,ac,camera,project});
const keyButtons=[...document.querySelectorAll('#keys .key, .ringPair button, .cubePair button')];
const keyFor=b=>b.dataset.k||b.dataset.ringKey||b.dataset.cubeKey;
let notation=false;
try{notation=localStorage.getItem('cubeLogic.keyMode')==='notation'}catch{}
function updateKeyLabels(){
 const en=document.documentElement.lang==='en';
 keyMode.children[0].textContent=en?'Keys Q':'键位 Q';
 keyMode.children[1].textContent=en?'Moves F′':'转法 F′';
 [...keyMode.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===+notation));
 for(const b of keyButtons){
  const k=keyFor(b),op=ops[k],dir=op.d<0?'↺':'↻',name=op.name.replace("'","′");
  const main=notation?name:k,secondary=notation?k:name;
  b.title=k+' · '+dir+' '+name;b.setAttribute('aria-label',b.title);
  if(b.dataset.cubeKey)continue;
  if(b.dataset.k){
   b.querySelector('b').textContent=main;
   b.querySelector('small').textContent=dir+' '+secondary;
  }else b.firstChild.textContent=op.d<0?dir+' '+main:main+' '+dir;
 }
}
for(const b of keyButtons){
 const k=keyFor(b);
 b.onclick=()=>{hover=null;move(k,false,b.dataset.cubeKey?'3D':b.dataset.ringKey?lessonText('九环','Rings'):lessonText('键盘','Keys'));$('lab').focus({preventScroll:true})};
 b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=k;rings()}};
 b.onpointerleave=()=>{if(hover===k){hover=null;rings()}};
}
[...keyMode.children].forEach((b,i)=>b.onclick=()=>{
 notation=!!i;
 try{localStorage.setItem('cubeLogic.keyMode',notation?'notation':'keys')}catch{}
 updateKeyLabels();
});
document.addEventListener('cube-logic-language-change',()=>{updateKeyLabels();updateBar()});
document.addEventListener('DOMContentLoaded',()=>{
 const fold=document.querySelector('[data-fold-panel="p3"]');
 if(fold)fold.before(keyMode);
});
function paintHints(){
 const next=promptMove(),key=hover||moveKeys(next)?.[0],op=ops[hover],bad=!!liveFollow(chapterRoute())?.slip;
 const svg=$('layerHint');if(!svg)return;
 const cls=pointed>=0||hover?'inspect':'';
 svg.setAttribute('class',cls);
 const matches=i=>pointed>=0?i===pointed:op&&g[i].p[op.a]===(op.j-1)*sg[op.a];
 svg.replaceChildren();
 for(const poly of p2.querySelectorAll('[data-sticker]'))if(matches(+poly.dataset.sticker))svg.append(poly.cloneNode());
 svg.dataset.layer=hover||'';
 svg.dataset.stickers=g.map((_,i)=>i).filter(matches).join(',');
 if(pointed>=0&&!svg.childElementCount){
  // A sticker may be on the far side. Project a dashed location marker.
  const t=g[pointed],p=project(t.p.map((v,j)=>v+.505*t.n[j]));
  const dot=document.createElementNS(svg.namespaceURI,'circle');
  dot.setAttribute('cx',p[0]);dot.setAttribute('cy',p[1]);dot.setAttribute('r',6);
  dot.setAttribute('stroke','#fff');dot.setAttribute('stroke-dasharray','2 2');dot.setAttribute('fill','#1117');
  svg.append(dot);
 }
 $('r').querySelectorAll('[data-ring]').forEach(c=>{
  const active=pointed<0&&op&&c.dataset.ring===op.a+':'+op.j;
  c.setAttribute('class',active?cls:'');if(active)c.style.animationDirection=(ring.find(z=>z.a===op.a&&z.j===op.j&&z.dir===op.dir)===ring[(op.a*3+op.j)*2]?'reverse':'normal');
 });
 $('r').querySelectorAll('[data-dot]').forEach(d=>d.classList.toggle('inspect',pointed===+d.dataset.dot));
 for(const b of keyButtons){
  b.classList.toggle('next-key',!hover&&keyFor(b)===key);b.classList.toggle('mistake',bad&&keyFor(b)===key);
 }
}
function pointAt(i){
 if(pointed===i)return;pointed=i;paintHints();updateBar();
}
$('r').addEventListener('pointermove',e=>pointAt(e.target.hasAttribute('data-dot')?+e.target.dataset.dot:-1));
p2.addEventListener('pointermove',e=>{
 if(e.buttons||turns.current)return pointAt(-1);
 const pt=p2.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
 const xy=pt.matrixTransform(p2.getScreenCTM().inverse()),poly=[...p2.querySelectorAll('[data-sticker]')].find(p=>p.isPointInFill(xy));
 pointAt(poly?+poly.dataset.sticker:-1);
});
for(const el of [$('r'),p2])for(const ev of ['pointerleave','pointerdown'])el.addEventListener(ev,()=>pointAt(-1));
for(const attr of ['k','ringKey','cubeKey']){
 const group=keyButtons.filter(b=>b.dataset[attr]);
 function tab(b){group.forEach(x=>x.tabIndex=x===b?0:-1)}
 tab(group[0]);
 group.forEach((b,i)=>{
  b.addEventListener('focus',()=>{tab(b);hover=keyFor(b);rings()});
  b.addEventListener('blur',()=>{if(hover===keyFor(b)){hover=null;rings()}});
  b.addEventListener('keydown',e=>{
   const d={ArrowLeft:-1,ArrowRight:1,ArrowDown:attr==='k'?6:2,ArrowUp:attr==='k'?-6:-2}[e.key];
   if(!d||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
   e.preventDefault();e.stopPropagation();group[(i+d+group.length)%group.length].focus();
  })
 })
}
$('toPhysical').onclick=()=>$('ganFollowPhysical').click();
try{$('slipFeedback').checked=localStorage.getItem('cubeLogic.beep')==='on'}catch{}
$('slipFeedback').onchange=e=>{try{localStorage.setItem('cubeLogic.beep',e.target.checked?'on':'off')}catch{}};

updateKeyLabels();
document.querySelectorAll('#lab [data-nav]').forEach(e=>e.onclick=()=>{nav(e.dataset.nav);$('lab').focus({preventScroll:true})});document.addEventListener('keydown',e=>{const target=e.target;if(e.defaultPrevented||e.isComposing||e.key==='Process'||document.querySelector('dialog[open]')||target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]')||target?.isContentEditable||e.ctrlKey||e.altKey||e.metaKey||(e.key==='Enter'&&target?.closest?.('button,a[href],summary,[role=button]')))return;let k=e.key.toUpperCase();if(e.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();orbit(e.key.slice(5).toLowerCase());return}if(ops[k]&&!e.shiftKey){e.preventDefault();hover=null;move(k)}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Home','End','PageUp','PageDown'].includes(e.key)){e.preventDefault();nav(e.key)}});
document.querySelectorAll('#lab [data-show]').forEach(b=>b.onclick=()=>{turns.finish();$('lab').classList.toggle('show-p2',b.dataset.show==='p2');document.querySelectorAll('#lab [data-show]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(b.dataset.show==='p2')cube()});
$('demo').onclick=async()=>{if(playing)return;let s=($('seq').value||'YRTE').toUpperCase().replace(/\s/g,'');if(![...s].every(k=>ops[k])){$('info').textContent='请输入键位图中的18个字母。';return}playing=true;refreshCaseControls();$('demo').disabled=true;const demoCase=caseEpoch;for(let k of s.slice(0,100)){if(caseEpoch!==demoCase)break;move(k);await Promise.all([turns.whenIdle(),new Promise(r=>setTimeout(r,250))])}playing=false;refreshCaseControls();$('demo').disabled=false;$('lab').focus({preventScroll:true})};
let epoch=0,caseEpoch=0,activeRun=null,chosenColor='W',editState=[],initialExperiment=true,schemeKey='',schemeTimer=0,notice='',scrambleInfo=null,pendingScramble=null;
const liveWorkers=new Map();
function abortSolve(){
 if(!activeRun)return;
 activeRun=null;
 if(comparison){delete comparison.running;delete comparison.preview}
 for(const finish of [...liveWorkers.values()])finish(new Error('Position changed'));
 $('solveBoth').disabled=false;renderedSolve=null;
 $('solverStatus').textContent=lessonText('局面已变，请重新求解','Position changed. Solve again.');
}
const recent=labFrame('WWYWYYWYYRRORROROOBBBGBBGGGWYYWWYWWYORROOROORBGBBGGGBG').state; // built-in sample, stored white-down, shown in the public frame
const first=labFrame('YYRBYOYYBOGGGRORRRORYYBRBBBWWWWWWWWWRRGOOBOOOYGBBGYGGG').state; // built-in sample, stored white-down, shown in the public frame
function rootState(s){
 manualFork=null;source='';initialExperiment=false;notice='';scrambleInfo=null;caseName='Case '+(caseIndex+1);treeViewportKey='';$('tree').scrollLeft=0;$('tree').scrollTop=0;epoch++;caseEpoch++;abortSolve();
 n=[mk(s.slice(),null,'',0)];alignCamera(0);drag=null;yaw=ty=homeYaw;pitch=tp=homePitch;sel={};cur=0;last=null;hover=null;comparison=null;solves=[];focusRoute=null;focusChapter=null;forkHint='';renderedSolve=null;marksSig='';exploreCount=0;
 for(const k of Object.keys(routeByKey))delete routeByKey[k];
 $('solutionPaths').replaceChildren();$('pathComparison').hidden=true;$('pathComparison').replaceChildren();$('solveBoth').disabled=false;$('solverStatus').textContent='选择当前状态求解';draw();
}
// V0.6.6 · O11: one public frame, white up / green front / red right (the GAN native frame). Every legal
// root enters it by the unique whole-cube rotation; this renames positions only, the physical state is unchanged.
function labFrame(s){const f=M.canonicalFrame?M.canonicalFrame([...s]):null;return {state:f&&f.name?M.applyFrame([...s],f.perm).join(''):s,frame:f}}
function frameNotice(f){return f?'已整体转为统一坐标（'+f.name+'）：白顶 · 黄底 · 绿前 · 红右，物理状态不变':'中心配色不是标准六色，保持录入坐标'}
function loadActual(s){s=s.toUpperCase().replace(/\s+/g,'');if(!/^[WYROGB]{54}$/.test(s))throw Error('需要恰好54个有效色块');const v=validateActual(s);if(!v.ok)throw Error(v.errors.join('；'));const c=labFrame(s);rootState(fromActual(c.state));if(!c.frame||c.frame.name){notice=frameNotice(c.frame);updateTop();}return c.frame?.name||'';}
// Legacy packets (V0.6.3/V0.6.4 cases entered white-down) are rotated as a whole before replay:
// root and current state by the frame permutation, every history edge by conjugation. Nothing is dropped.
function framePacket(p){const k=migrateKeys(p),r=framePacketRaw(k.packet);return {...r,keymap:k.migrated}}
function framePacketRaw(p){
 if(!p||typeof p!=='object'||typeof p.root!=='string'||!/^[WYROGB]{54}$/.test(p.root)||!validateActual(p.root).ok)return {packet:p,frame:null};
 const f=M.canonicalFrame([...p.root]);if(!f||!f.name)return {packet:p,frame:null};
 const rot=x=>M.applyFrame([...x],f.perm).join('');
 const conj=k=>{
  if(typeof k!=='string'||k==='')return k;
  if(k.startsWith('@')){const t=k.slice(1);return Object.hasOwn(traditional,t)?'@'+M.frameMove(t,f.perm):k}
  if(!ops[k])return k;const q=[];ops[k].p.forEach((d,i)=>q[f.perm[i]]=f.perm[d]);
  return Object.keys(ops).find(x=>!x.startsWith('@')&&ops[x].p.every((v,i)=>v===q[i]))??k;
 };
 return {frame:f,packet:{...p,root:rot(p.root),currentState:typeof p.currentState==='string'&&/^[WYROGB]{54}$/.test(p.currentState)?rot(p.currentState):p.currentState,
  nodes:Array.isArray(p.nodes)?p.nodes.map(z=>z&&typeof z==='object'?{...z,move:conj(z.move)}:z):p.nodes}};
}
function selectRoute(route,at=0){
 if(route){manualFork=null;preferred=route.id;solves[route.solve-1].locked=true;try{localStorage.setItem('cubeLogic.route',preferred)}catch{}}
 if(!route||!n[route.origin])return;
 route.ids.slice(1).forEach(x=>sel[n[x].p]=x);
 if(route.ids.length>1)sel[route.origin]=route.ids[1];
 focusRoute=route;go(route.ids[Math.max(0,Math.min(at,route.ids.length-1))]);$('lab').focus({preventScroll:true});
}
// Only prewarm the opt-in WASM backend. Cache one idle worker, never a route.
const useWasm=new URLSearchParams(location.search).get('solver')==='wasm';
let idleShort=null;
function newSolver(id){
 const name=id==='short'?'kociemba':id;
 const suffix=id==='lbl'?'-r5':id==='short'?'-r10'+(useWasm?'&solver=wasm':''):'';
 return new Worker('puzzles/cube3/'+name+'.worker.js?v=0.6.12'+suffix);
}
function parkShort(w){
 if(idleShort){w.terminate();return}
 idleShort=w;
 const discard=()=>{if(idleShort===w){idleShort=null;w.terminate()}};
 w.onerror=discard;
 w.onmessage=({data})=>{if(data.ok===false)discard()};
}
if(useWasm)window.addEventListener('load',()=>{
 if(idleShort||activeRun||document.hidden)return;
 try{
  const w=newSolver('short');
  parkShort(w);
  w.postMessage({id:0,cmd:'init'});
 }catch{idleShort?.terminate();idleShort=null}
},{once:true});
function solveWorker(id,facelets,scheme,preview){
 return new Promise((resolve,reject)=>{
  const short=id==='short',reuse=short&&useWasm;
  const w=(reuse&&idleShort)||newSolver(id);
  if(reuse)idleShort=null;
  liveWorkers.set(w,finish);
  let timer=setTimeout(()=>finish(new Error('求解超时')),90000),done=false;
  function finish(error,result){
   if(done)return;
   done=true;clearTimeout(timer);liveWorkers.delete(w);
   if(!error&&reuse&&!result.fallback)parkShort(w);else w.terminate();
   error?reject(error):resolve(result);
  }
  w.onerror=e=>finish(new Error(e.message||'Worker error'));
  w.onmessage=({data:r})=>{
   if(r.progress&&r.verified&&r.firstMoves)preview?.(r.firstMoves);
   if(r.progress||r.id===0)return;
   if(!r.ok)return finish(new Error(r.error||'求解失败'));
   if(r.id===1)w.postMessage({id:2,cmd:'solve',payload:{facelets,scheme,preview:short&&preview?2:0,timeBudget:short?500:3000,metric:'htm'}});
   else if(r.id===2)finish(null,r);
  };
  w.postMessage({id:1,cmd:'init'});
 });
}
function makeRoute(solve,id,result){
 const moves=result.moves,origin=solve.origin;
 if(!Array.isArray(moves)||!moves.every(t=>traditional[t]))throw Error('无效传统指令');
 let s=n[origin].s.slice();
 for(const m of moves)s=M.applyMoves(s,m);
 if(!isUniform(s))throw Error('独立状态验算失败');
 const key=({short:'A',lbl:'B',cfop:'C'})[id]+(solve.no>1?solve.no:''),title=routeTitle[id];
 // Each solution gets its own branch, even if the first move matches another path.
 let ids=[origin],p=origin;
 for(const m of moves){p=add(p,'@'+m);n[p].rt=key;ids.push(p);}
 if(ids.length>1)n[ids[1]].route=id;
 const checkpoints=[0];for(let i=6;i<moves.length;i+=6)checkpoints.push(i);if(moves.length)checkpoints.push(moves.length);
 checkpoints.forEach(i=>n[ids[i]].auto=true);
 const route={id,key,title,...(id==='lbl'&&!result.offsets?{lblRevision:5}:{}),offsets:result.offsets,label:key+' · '+title+(solve.no>1?'（自 S'+origin+'）':''),solve:solve.no,origin,moves,ids,checkpoints,stages:result.stages||[],teaching:result.steps?.filter(s=>s.count),optimal:!!result.optimal,checks:{},revealed:{}};
 routeByKey[key]=route;return route;
}
function netSVG(s,cls,previous){
 let markup='';
 for(const [f,x,y] of [[0,30,0],[4,0,30],[2,30,30],[1,60,30],[5,90,30],[3,30,60]])for(let k=0;k<9;k++)markup+='<rect x="'+(x+k%3*10)+'" y="'+(y+Math.floor(k/3)*10)+'" width="9" height="9" rx="1" fill="'+pal[s[f*9+k]]+'"'+(previous&&previous[f*9+k]!==s[f*9+k]?' class="changed"':'')+'/>';
 return '<svg class="net'+(cls?' '+cls:'')+'" viewBox="0 0 120 90" data-state="'+toActual(s)+'" aria-label="六面展开图">'+markup+'</svg>';
}
// ---- Six-HTM chapters (physical verification) ----
function chapters(r){const out=[];if(!r)return out;for(let a=0;a<r.moves.length;a+=6)out.push({index:out.length,a,b:Math.min(a+6,r.moves.length)});return out}
function quarter(ms){return ms.reduce((a,m)=>a+(m.endsWith('2')?2:1),0)}
function syncChapter(r){
 if(!r||!r.moves.length){if(r)focusChapter=null;return}
 const s=routeStep(r,cur),chs=chapters(r);if(s<0)return;
 if(focusChapter&&focusChapter.key===r.key){const c=chs[focusChapter.index];if(c&&s>=c.a&&s<=c.b)return}
 focusChapter={key:r.key,index:s>=r.moves.length?chs.length-1:Math.floor(s/6)};
}
function openChapter(r,index,at){const chs=chapters(r);if(!chs.length)return;index=Math.max(0,Math.min(chs.length-1,index));focusChapter={key:r.key,index};selectRoute(r,at==null?chs[index].a:at)}
function chapterStep(d){const r=focusRoute;if(!r||!r.moves.length)return;const idx=focusChapter&&focusChapter.key===r.key?focusChapter.index:0;openChapter(r,idx+d)}
// ---- LBL semantic stages: grouped from the worker's actual stage records, independent of 6-HTM chapters ----
const groupNames={cross:'第一层十字',corners:'第一层角块',middle:'中层棱块',topcross:'顶层十字',topedges:'顶层棱归位',topcorners:'顶角归位',twist:'顶角翻转',auf:'顶层对齐',top:'顶层',f2l:'F2L 前两层',oll:'OLL 顶层定向',pll:'PLL 顶层归位',other:'其他'};
const groupColors={cross:'#5f8fd6',corners:'#4fa3a0',middle:'#7d9b55',topcross:'#c9a640',topedges:'#c98a40',topcorners:'#c56b5a',twist:'#a0679f',auf:'#7c7fb4',top:'#888',f2l:'#4fa3a0',oll:'#d2a34f',pll:'#a0679f',other:'#666'};
const colorWords={white:'白',yellow:'黄',red:'红',orange:'橙',green:'绿',blue:'蓝'};
function zhColors(s){return s.replace(/\b(white|yellow|red|orange|green|blue)\b/gi,w=>colorWords[w.toLowerCase()]||w)}
function zhTitle(t){t=String(t||'');let m;
 if(m=t.match(/^Cross (\d)\/4 · (.+) edge$/))return '十字 '+m[1]+'/4 · '+zhColors(m[2])+' 棱';
 if(m=t.match(/^Corner (\d)\/4 · (.+)$/))return '角块 '+m[1]+'/4 · '+zhColors(m[2]);
 if(/take a stuck edge out/.test(t))return '中层棱 · 取出卡住的棱';
 if(m=t.match(/^Middle edge · (.+)$/))return '中层棱 · '+zhColors(m[1]);
 if(m=t.match(/^Cross · (.+) already in place$/))return '十字 · '+zhColors(m[1])+' 已就位';
 if(m=t.match(/^(\w+) cross$/))return zhColors(m[1])+'色十字';
 if(/^Top edges in place/.test(t))return '顶层棱归位';
 if(/^Top corners in place/.test(t))return '顶角归位';
 if(m=t.match(/^Twist corner (\d)/))return '翻转顶角 '+m[1];
 if(/Line up the top layer/.test(t))return '对齐顶层';
 if(/Turn the cube over/.test(t))return '翻转魔方';
 return zhColors(t);
}
const groupKey=CubeLabLBL.groupKey;
function stageGroups(r){
 let a=0;const groups=[];
 const source=toActual(n[r.origin].s);
 const colors=r.id==='lbl'&&r.lblRevision===5?'WRGYOB':M.CENTERS.map(i=>source[i]).join('');
 for(const [i,st] of (r.stages||[]).entries()){if(!st.count)continue;const teaching=r.teaching?.[i];
 const label=teaching?CubeYellow.text(teaching.key,teaching.params,'zh',colors):zhTitle(st.title);
 const enLabel=teaching?CubeYellow.text(teaching.key,teaching.params,'en',colors):st.title;
 const sub={title:st.title,label,enLabel,a,b:a+st.count,key:groupKey(teaching||st)};a=sub.b;const g=groups[groups.length-1];if(g&&g.key===sub.key){g.b=sub.b;g.subs.push(sub)}else groups.push({key:sub.key,name:groupNames[sub.key],a:sub.a,b:sub.b,subs:[sub]})}
 return groups;
}
function groupAt(groups,s,total){if(s<0)return -1;if(s>=total)return groups.length-1;return groups.findIndex(g=>s>=g.a&&s<g.b)}
function renderStages(r,host){
 const groups=stageGroups(r);if(!groups.length)return;
 const box=document.createElement('div');box.className='stages';box.dataset.route=r.key;
 const bar=document.createElement('div');bar.className='stagebar';bar.setAttribute('role','list');
 groups.forEach((g,j)=>{const b=document.createElement('button');b.className='seg';b.dataset.group=j;b.style.flexGrow=g.b-g.a;b.style.background=groupColors[g.key];b.title=g.name+' · 第 '+g.a+'–'+g.b+' 步 · '+g.subs.length+' 个子阶段';b.setAttribute('aria-label',b.title);b.onclick=()=>r.id==='lbl'?launchSolution(r,g.key):selectRoute(r,g.a);bar.append(b)});
 box.append(bar);const now=document.createElement('div');now.className='stage-now';box.append(now);host.append(box);
}
function refreshStages(r){
 const box=document.querySelector('#solutionPaths .stages[data-route="'+r.key+'"]');if(!box)return;
 const groups=stageGroups(r);if(!groups.length)return;const s=routeStep(r,cur),gi=groupAt(groups,s,r.moves.length),show=gi<0?0:gi,g=groups[show];
 box.querySelectorAll('.seg').forEach((b,j)=>b.classList.toggle('on',j===gi));
 const now=box.querySelector('.stage-now');now.replaceChildren();
 const h=document.createElement('div');h.className='stage-title';h.textContent=(gi<0?'教学阶段 · ':'当前阶段 · ')+g.name+' · 第 '+g.a+'–'+g.b+' 步';now.append(h);
 const list=document.createElement('div');list.className='stage-list';
 g.subs.forEach(sub=>{const b=document.createElement('button');b.dataset.i18nIgnore='';b.textContent=lessonText(sub.label,sub.enLabel)+' · '+(sub.b-sub.a);b.title=lessonText(sub.label+' · 第 '+sub.a+'–'+sub.b+' 步',sub.enLabel+' · Moves '+sub.a+'–'+sub.b);b.className=s>=sub.a&&s<sub.b?'on':'';b.onclick=()=>selectRoute(r,sub.a);list.append(b)});
 now.append(list);
}
// Compare only two verified routes from the same solve. No solver or fixture constant enters the arithmetic.
function comparisonMetrics(a,b){
 const max=Math.max(a,b),ratio=a>0&&b>0?b/a:null;
 return {a,b,max,ratio,reduction:b>0?(b-a)/b*100:null,aWidth:max?a/max*100:0,bWidth:max?b/max*100:0}
}
const number=(v,d=1)=>Number(v.toFixed(d)).toLocaleString('zh-CN',{maximumFractionDigits:d});
function renderComparison(solve){
 const host=$('pathComparison');host.replaceChildren();host.hidden=true;
 const a=solve?.routes.find(r=>r.id==='short'),b=solve?.routes.find(r=>r.id==='lbl'),c=solve?.routes.find(r=>r.id==='cfop');
 if(!solve)return;
 const m=a&&b?comparisonMetrics(a.moves.length,b.moves.length):null,max=Math.max(0,...solve.routes.map(r=>r.moves.length));host.hidden=false;host.dataset.solve=solve.no;host.tabIndex=-1;
 const ratio=m?.ratio==null?'—':number(m.ratio,2)+'×';
 const head=document.createElement('div');head.className='pc-head';
 head.innerHTML='<div><div class="sub">路径对比 · 实验 '+solve.no+'</div><div class="pc-title">同一起点，同一复原目标。</div><div class="note">'+solve.routes.length+'/3 条路径已通过状态验证 · 同一外层 HTM 比例尺</div></div><div class="pc-ratio"><strong id="pcRatio">'+ratio+'</strong><small>'+(!m?'等待完整对比':!m.max?'已复原':m.ratio===null?'不适用倍数':'逐层 / 搜索')+'</small></div>';host.append(head);
 for(const id of routeKinds){
  const r=solve.routes.find(r=>r.id===id);
  if(!r){
   const row=document.createElement('div');row.className='pc-row';row.dataset.route=id;row.style.setProperty('--rc',routeColor[id]);
   const label=document.createElement('div');label.className='pc-route';label.textContent=routeTitle[id];row.append(label);
   const status=document.createElement('div');status.className='note';status.textContent=routePending(solve,id);row.append(status);
   host.append(row);continue;
  }
  const w=max?r.moves.length/max*100:0;
  const row=document.createElement('div');row.className='pc-row';row.dataset.route=r.id;row.style.setProperty('--rc',routeColor[r.id]);
  const proof=r.id==='short'?(r.optimal?'已证明最优（HTM）':r.importedProof?'导入路径已验证 · 原最优性未复验':'当前搜索所得有效解 · 未证明最优'):r.id==='cfop'?'Cross → F2L → OLL → PLL':'传统逐层复原 · 局部教学目标';
  row.innerHTML='<div class="pc-row-head"><div><div class="pc-route">'+r.key+' · '+routeTitle[r.id]+'</div><div class="pc-proof">'+proof+'</div></div><strong class="pc-length">'+r.moves.length+' <small>HTM</small></strong></div><div class="pc-track" role="img" aria-label="'+r.moves.length+' 步，统一比例尺 '+max+' 步"><div class="pc-fill"></div></div>';
  const fill=row.querySelector('.pc-fill');fill.style.width=w+'%';
  const groups=stageGroups(r);
  if(r.id!=='short'&&r.moves.length&&groups.length&&groups[0].a===0&&groups.at(-1).b===r.moves.length){
   row.querySelector('.pc-track').setAttribute('role','group');
   for(const g of groups){
    const seg=document.createElement('button');seg.type='button';seg.className='lesson-segment';seg.dataset.lessonGroup=g.key;
    seg.style.width=(g.b-g.a)/r.moves.length*100+'%';seg.style.background=groupColors[g.key];seg.title=g.name+' · '+(g.b-g.a)+' 步';
    seg.setAttribute('aria-label',seg.title);seg.onclick=()=>r.id==='lbl'?launchSolution(r,g.key):selectRoute(r,g.a);fill.append(seg);
   }
  }
  host.append(row)
 }
 const axis=document.createElement('div');axis.className='pc-axis';axis.innerHTML='<span>共同起点 · 0</span><span>比例尺上限 · '+max+' HTM</span>';host.append(axis);
 const foot=document.createElement('div');foot.className='pc-footer';
 const summary=!m?'等待缺失路线补算后比较倍数':!m.max?'全部路径均无需操作':m.a===m.b?'传统与搜索步数相同':m.reduction!==null&&m.reduction>0?'搜索路径少 '+(m.b-m.a)+' 步 · 减少 '+number(m.reduction)+'%':m.a>m.b?'搜索路径多 '+(m.a-m.b)+' 步 · 不代表更优':'路径均已验证';
 foot.innerHTML='<span class="pc-summary" id="pcSummary">'+summary+'</span><span class="pc-motto">Don’t just optimize the process. Optimize the path.</span>';if(c&&b){const detail=document.createElement('div');detail.className='note';detail.textContent='CFOP '+c.moves.length+' HTM · 相对传统 '+(b.moves.length?number(c.moves.length/b.moves.length*100)+'% 步数':'不适用')+' · 转体不计步；宽层/中层折算为固定坐标外层转动。';host.append(detail)}host.append(foot)
}
function updateTop(){
 const intro=initialExperiment&&n.length===1&&cur===0&&!comparison;
 $('solveBoth').textContent=intro?'开始对比实验':'求解当前状态';
 $('experimentHint').textContent=intro?'当前为四步真实案例，尚未生成任何分支。可直接探索，或比较三种求解算法。':scrambleInfo?'随机打乱 '+scrambleInfo.length+' HTM · 探索不会覆盖历史。':'探索不会覆盖历史；选择案例、复原或确认导入将开启新实验。';
 const solve=comparison,top=$('topResult'),jump=$('jumpComparison');top.hidden=!solve&&!notice;jump.hidden=!solve||!solve.routes.length;
 if(notice&&!solve){$('topStatus').textContent=notice;return}
 if(!solve)return;
 if(solve.preview&&!solve.locked&&solve.running?.includes('short')){
  $('topStatus').textContent='A · '+solve.preview.length+' HTM · '+lessonText('正在找更短…','Searching for fewer moves…');return;
 }
 const a=solve.routes.find(r=>r.id==='short'),b=solve.routes.find(r=>r.id==='lbl');
 let msg='实验 '+solve.no+' · '+(activeRun?'计算中 · ':'')+solve.routes.length+'/3 路径已验证';
 if(a&&b){const m=comparisonMetrics(a.moves.length,b.moves.length);msg=[b,solve.routes.find(r=>r.id==='cfop'),a].filter(Boolean).map(r=>r.moves.length).join(' / ')+' HTM'+(m.ratio===null?'': ' · '+number(m.ratio,2)+'×')+' · '+solve.routes.length+' 条路径已验证'}
 if(solve.errors.length)msg+=' · '+solve.errors.join('；');
 $('topStatus').textContent=msg;jump.textContent='查看路径对比 ↓';
}
function revealComparison(solve){
 if(!solve||!solve.routes.length)return;
 if(currentSolve()!==solve){focusRoute=solve.routes.find(r=>r.id==='lbl')||solve.routes[0];focusChapter=null;syncChapter(focusRoute);renderRoutes()}
 const el=$('pathComparison');el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
$('jumpComparison').onclick=()=>revealComparison(comparison);
function renderRoutes(){
 const host=$('solutionPaths');host.replaceChildren();
 const solve=currentSolve();renderedSolve=solve;renderComparison(solve);updateTop();
 if(!solve)return;
 if(solves.length>1){const tabs=document.createElement('div');tabs.className='solve-tabs';solves.forEach(x=>{const b=document.createElement('button');b.className='ctl'+(x===solve?' on':'');b.textContent='求解 '+x.no+' · 自 S'+x.origin;b.onclick=()=>{if(x.routes[0]){focusRoute=x.routes[0];renderRoutes();refreshSolution()}};tabs.append(b)});host.append(tabs)}
 for(const id of routeKinds){
  const r=solve.routes.find(r=>r.id===id);
  if(!r){
   const el=document.createElement('article');el.className='route route-pending';el.dataset.id=id;el.style.setProperty('--rc',routeColor[id]);
   const title=document.createElement('h3');title.textContent=routeTitle[id];el.append(title);
   const note=document.createElement('p');note.className='note';note.textContent=routePending(solve,id);el.append(note);
   if(id==='short'&&solve.preview&&solve.running?.includes(id)&&!solve.locked){
    note.dataset.first=solve.preview.length;note.textContent=solve.preview.length+' HTM · '+lessonText('正在找更短…','Searching for fewer moves…')+' '+solve.preview.join(' ');
   }
   const retry=document.createElement('button');retry.type='button';retry.className='ctl';retry.dataset.retryRoute=id;retry.textContent=lessonText('补算此路线','Calculate missing route');retry.disabled=!!activeRun;
   retry.onclick=()=>{if(activeRun||playing)return;const g=solveGate();if(!g)return;if(g.node!==null&&g.node!==solve.origin){$('solveBoth').click();return}runRoutes(solve,[id])};el.append(retry);host.append(el);continue;
  }
  const el=document.createElement('article');el.className='route';el.dataset.id=r.id;el.dataset.key=r.key;el.style.setProperty('--rc',routeColor[r.id]);
  let title=document.createElement('h3');title.textContent=r.key+' · '+routeTitle[r.id];el.append(title);
  const btn=document.createElement('button');btn.className='ctl';btn.textContent='选择路径 · '+r.moves.length+' HTM';btn.onclick=()=>selectRoute(r);el.append(btn);
  if(r.id==='short')title.title=lessonText('最短路线不是人工方法，无法分层教学','The shortest route uses a search and has no layer-by-layer lesson.');

  const note=document.createElement('div');note.className='note';note.textContent=(r.optimal?'已证明最优（HTM）':r.id==='short'?(r.importedProof?'导入路径已验证 · 原最优性未复验':'有效解 · 未证明最优'):r.id==='cfop'?'CFOP · 完整 OLL / PLL':'逐层教学路径');el.append(note);
  if(r.improved)note.textContent+=lessonText(' · 已更新为更短的 '+r.moves.length+' 步',' · Improved to '+r.moves.length+' moves');
  if(r.stages.length)renderStages(r,el);
  const cps=document.createElement('div');cps.className='checkpoints';cps.setAttribute('aria-label','自动校验点');
  r.checkpoints.forEach(i=>{const b=document.createElement('button');b.className='cp';b.dataset.node=r.ids[i];b.dataset.step=i;b.textContent=i===0?'起点':i===r.moves.length?'✓ '+i:String(i);b.title='第 '+i+' 步 · S'+r.ids[i];b.onclick=()=>{const chs=chapters(r);openChapter(r,i>=r.moves.length?chs.length-1:i/6,i)};cps.append(b)});
  if(!r.moves.length){const z=document.createElement('span');z.className='note';z.textContent=' 已复原 · 无需操作';cps.append(z)}
  const bar=document.createElement('div');bar.className='chaptersBar';
  chapters(r).forEach((c,j)=>{const b=control('',()=>openChapter(r,j));b.title=lessonText('第 '+(j+1)+' 章','Chapter '+(j+1))+' · '+c.a+'–'+c.b;b.setAttribute('aria-label',b.title);bar.append(b)});
  const more=document.createElement('details');more.className='cpDetails';
  const summ=document.createElement('summary');summ.textContent=quarter(r.moves)+lessonText(' 次 90° · 校验点',' quarter turns · checkpoints');
  more.append(summ,cps);el.append(bar,more);
  const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='完整传统公式 / CIS 键位';details.append(summary);
  const code=document.createElement('code');code.textContent=r.moves.join(' ')||'已复原';details.append(code);
  const cis=document.createElement('code');cis.textContent='CIS: '+r.moves.map(m=>traditional[m].key).join(' ');details.append(cis);el.append(details);
  host.append(el);
 }
 refreshSolution();
}
function chapterStatus(r,idx){return r.checks[idx]}
function renderChapter(){
 const host=$('chapterDetail');host.replaceChildren();
 const solve=currentSolve(),r=chapterRoute();
 if(!r){host.innerHTML='<div class="note">求解后，在此按每 6 HTM 一章对照实体魔方逐段核对。</div>';return}
 const chs=chapters(r);
 if(!chs.length){host.innerHTML=`<div class="chapter-head"><b>${esc(r.label)} · 0 HTM</b></div><p class="note">当前状态已复原，无需操作；没有章节，仅有 1 个校验点（起点）。</p>`+netSVG(n[r.origin].s,'big');return}
 const idx=focusChapter&&focusChapter.key===r.key?focusChapter.index:0,c=chs[idx],ms=r.moves.slice(c.a,c.b),f=liveFollow(r),st=chapterStatus(r,idx);let s=routeStep(r,cur);if(s<0&&f&&f.pos>=0&&skey(r.ids[f.pos])===skey(cur))s=f.pos;
 const card=document.createElement('section');card.className='chapter';card.dataset.route=r.key;card.dataset.index=idx;card.dataset.a=c.a;card.dataset.b=c.b;
 const head=document.createElement('div');head.className='chapter-head';
 head.innerHTML=`<div><div class="sub">CHAPTER ${idx+1}/${chs.length} · ${esc(r.key)}</div><b>第 ${c.a}–${c.b} 步 · ${c.b-c.a} HTM · ${quarter(ms)} 次 90°</b></div>`;
 const navb=document.createElement('div');navb.className='chapter-nav';
 for(const [id,txt,d] of [['chPrev','‹ 上一章',-1],['chNext','下一章 ›',1]]){const b=document.createElement('button');b.className='ctl';b.id=id;b.textContent=txt;b.disabled=idx+d<0||idx+d>=chs.length;b.title=d<0?'PageUp':'PageDown';b.onclick=()=>openChapter(r,idx+d);navb.append(b)}
 if(r.id==='lbl'){const teach=document.createElement('button');teach.type='button';teach.className='ctl';teach.id='learnCurrentStep';teach.dataset.i18nIgnore='';teach.textContent=lessonText('学习当前步骤','Learn current step');teach.onclick=()=>launchSolution(r,null,s>=0?s:c.a);navb.append(teach)}
 for(const [txt,title,fn,disabled] of [['◀',lessonText('上一步','Previous step'),()=>nav('ArrowLeft'),n[cur].p===null],['▶',lessonText('下一步','Next step'),()=>nav('ArrowRight'),forwardNode()===undefined],['↶',lessonText('撤回错步','Undo mistake'),undoSlip,gan.live||!f?.slip]]){
  const b=control(txt,fn);b.title=title;b.setAttribute('aria-label',title);b.disabled=disabled;navb.append(b)
 }
 head.append(navb);card.append(head);
 const list=document.createElement('ol');list.className='moves';list.start=c.a+1;
 ms.forEach((m,j)=>{const k=c.a+j+1,li=document.createElement('li'),b=document.createElement('button'),mk=f&&(f.slip&&f.slip.step===k?'bad':f.half&&f.pos+1===k?'half':f.marks[k]==='fixed'?'ok fixed':f.marks[k]);b.className='mv'+(s===k?' on':'')+(mk?' '+mk:'');if(mk)b.dataset.mark=mk.split(' ')[0];b.dataset.step=k;b.innerHTML=`<i>${k}</i><b>${esc(m)}</b><small>${esc(traditional[m].key)}</small>`;b.title=mk==='bad'?lessonText('转错了：应转 '+m+'，你转的是 '+f.slip.moves.join(' '),'Wrong turn: expected '+m+', you turned '+f.slip.moves.join(' ')):mk==='half'?lessonText('已转一半：再转一次 '+m[0],'Half done: turn '+m[0]+' once more'):mk==='ok fixed'?lessonText('纠正后完成','Done after a correction'):mk==='ok'?lessonText('✓ 正确','✓ Correct'):'执行到第 '+k+' 步后的状态';b.onclick=()=>{focusChapter={key:r.key,index:idx};selectRoute(r,k)};li.append(b);list.append(li)});
 card.append(list);
 if(f?.slip)card.append(slipPanel(f));
 const cis=document.createElement('div');cis.className='note mono';cis.textContent='CIS  '+ms.map(m=>traditional[m].key).join(' · ');card.append(cis);
 const nets=document.createElement('div');nets.className='nets';
 const centers=toActual(n[r.ids[c.a]].s),cn={W:'白',Y:'黄',R:'红',O:'橙',G:'绿',B:'蓝'};
 const start=document.createElement('figure');start.innerHTML=netSVG(n[r.ids[c.a]].s,'big')+`<figcaption>起 · 第 ${c.a} 步 · S${r.ids[c.a]}</figcaption>`;start.dataset.node=r.ids[c.a];
 const arrow=document.createElement('div');arrow.className='arrow';arrow.textContent='→';
 const end=document.createElement('figure');end.dataset.node=r.ids[c.b];
 if(r.revealed[idx]||st||s===c.b){end.innerHTML=netSVG(n[r.ids[c.b]].s,'big',n[r.ids[c.a]].s)+`<figcaption>预期 · 第 ${c.b} 步 · S${r.ids[c.b]}</figcaption>`}
 else{const b=document.createElement('button');b.className='ctl reveal';b.textContent='先在实物上完成本章，再显示预期结果';b.onclick=()=>{r.revealed[idx]=true;renderChapter()};end.append(b)}
 nets.append(start,arrow,end);card.append(nets);
 const orient=document.createElement('div');orient.className='note';orient.textContent='固定朝向 · U '+cn[centers[4]]+' / F '+cn[centers[22]]+' / R '+cn[centers[13]]+' · 展开图按 URFDLB 槽位排列，颜色为精确 54 色块状态';card.append(orient);
 const groups=stageGroups(r).filter(g=>g.a<c.b&&g.b>c.a);if(groups.length){const o=document.createElement('div');o.className='note';o.textContent='涉及教学阶段：'+groups.map(g=>g.name).join(' → ')+'（阶段边界与 6 步章节相互独立）';card.append(o)}
 const check=document.createElement('div');check.className='check';
 const ok=document.createElement('button');ok.className='ctl ok'+(st==='ok'?' on':'');ok.textContent='✓ 与实物一致';ok.onclick=()=>{r.checks[idx]='ok';r.revealed[idx]=true;refreshChips(r);renderChapter()};
 const bad=document.createElement('button');bad.className='ctl bad'+(st==='mismatch'?' on':'');bad.textContent='✗ 不一致 · 回到第 '+c.a+' 步';bad.onclick=()=>{r.checks[idx]='mismatch';r.revealed[idx]=true;focusChapter={key:r.key,index:idx};selectRoute(r,c.a);refreshChips(r)};
 const msg=document.createElement('span');msg.className='note';msg.setAttribute('role','status');msg.textContent=st==='ok'?'已人工核对一致（不改变魔方状态）':st==='mismatch'?'已标记不一致：已回到本章起点，可用 → 逐步对照；所有分支保留':'人工核对：完成本章 '+(c.b-c.a)+' 步后对照预期展开图';
 check.append(ok,bad,msg);
 if(st==='ok'){const next=document.createElement('button');next.className='ctl continue';next.id='chapterContinue';next.textContent=idx+1<chs.length?'前进到第 '+c.b+' 步 · 下一章':'前进到第 '+c.b+' 步 · 完成本路线';next.onclick=()=>{if(idx+1<chs.length)openChapter(r,idx+1,c.b);else{focusChapter={key:r.key,index:idx};selectRoute(r,c.b)}};check.append(next)}
 card.append(check);host.append(card);
}
function refreshChips(r){document.querySelectorAll('#solutionPaths .route[data-key="'+r.key+'"] .cp').forEach(b=>{const i=+b.dataset.step,chs=chapters(r),idx=i>=r.moves.length?chs.length-1:i/6-1;b.classList.remove('ok','mismatch');if(i>0&&r.checks[idx])b.classList.add(r.checks[idx])})}
function refreshSolution(){
 const centerNames={W:'白',Y:'黄',R:'红',O:'橙',G:'绿',B:'蓝'},s=toActual(n[cur].s);
 const key=[4,13,22,31,40,49].map(i=>s[i]).join('');if(schemeKey&&schemeKey!==key){$('holdInfo').classList.add('changed-scheme');clearTimeout(schemeTimer);schemeTimer=setTimeout(()=>$('holdInfo').classList.remove('changed-scheme'),2000)}schemeKey=key;
 $('holdInfo').textContent='固定坐标 · U '+centerNames[s[4]]+' / R '+centerNames[s[13]]+' / F '+centerNames[s[22]]+' / D '+centerNames[s[31]]+' / L '+centerNames[s[40]]+' / B '+centerNames[s[49]];
 if(currentSolve()!==renderedSolve){renderRoutes();return}
 const solve=currentSolve();if(!solve){renderChapter();return}
 const active=activeRoute();
 for(const r of solve.routes){
  const card=document.querySelector('#solutionPaths .route[data-key="'+r.key+'"]');if(!card)continue;
  card.classList.toggle('active',!!active&&active.key===r.key);card.classList.toggle('focus',!!focusRoute&&focusRoute.key===r.key);
  const fc=focusChapter&&focusChapter.key===r.key?chapters(r)[focusChapter.index]:null;
  card.querySelectorAll('.chaptersBar button').forEach((b,j)=>{b.classList.toggle('past',chapters(r)[j].b<=routeStep(r,cur));b.setAttribute('aria-current',String(!!fc&&focusChapter.index===j))});
  card.querySelectorAll('.cp').forEach(el=>{const i=+el.dataset.step;el.classList.toggle('active',i===routeStep(r,cur));el.classList.toggle('span',!!fc&&(i===fc.a||i===fc.b))});
  refreshChips(r);if(r.stages.length)refreshStages(r);
  const on=card.querySelector('.cp.active'),box=card.querySelector('.checkpoints');if(on&&box&&box.scrollWidth>box.clientWidth)box.scrollLeft=Math.max(0,on.offsetLeft-box.offsetLeft-box.clientWidth/2);
 }
 renderChapter();
}
// All entry points use the same route admission and independent replay contract.
function routePending(solve,id){
 const error=solve.errors.find(e=>e.startsWith(id+':'));
 return activeRun&&solve.running?.includes(id)?lessonText('正在计算…','Calculating…'):error?'求解未完成 · '+error.slice(id.length+1).trim():'尚未计算';
}
// V0.6.8 · physical state first. Every solve entry asks the GAN controller first: it may refuse (sync not
// verified) or move the view to the physical anchor. Returns null when refused, else {node} (null node when no live cube).
function solveGate(){const e=new Event('cube-logic-before-solve',{cancelable:true});if(!document.dispatchEvent(e))return null;return {node:e.physicalNode??null}}
async function runRoutes(solve,requested=routeKinds){
 if(activeRun||playing)return false;
 const ids=requested.filter(id=>routeKinds.includes(id)&&!solve.routes.some(r=>r.id===id));
 if(!ids.length)return true;
 const origin=solve.origin,s=toActual(n[origin].s),v=validateActual(s);
 if(!v.ok){notice='状态不合法：'+v.errors.join('；');$('solverStatus').textContent=notice;updateTop();return false;}
 // Give the first verified search preview a paint opportunity before
 // building the larger teaching cards. Start all three workers immediately.
 let releasePreview;
 const previewReady=new Promise(resolve=>{releasePreview=resolve});
 const run=++epoch;activeRun=run;solve.locked=false;$('lab').classList.remove('no-routes');solve.running=ids.slice();document.dispatchEvent(new Event('cube-logic-foreground-solve'));
 solve.errors=solve.errors.filter(e=>!ids.some(id=>e.startsWith(id+':')));
 refreshCaseControls();$('solveBoth').disabled=true;$('solverStatus').textContent=lessonText('正在计算缺失路线…','Calculating missing routes…');renderRoutes();
 await Promise.all(ids.map(async id=>{
  try{
   const scheme=M.CENTERS.map(i=>s[i]).join(''),key=[id,scheme,v.facelets].join(':'),prev=RouteTools.peek(key);
   function preview(moves){
    if(activeRun!==run||cur!==origin||solve.locked||!isUniform(M.applyMoves(n[origin].s.slice(),moves.join(' '))))return;
    const best=prev&&prev.moves.length<moves.length?prev.moves:moves;
    if(!solve.preview)requestAnimationFrame(()=>setTimeout(releasePreview,0));
    solve.preview=best;updateTop();
    const line=$('solutionPaths').querySelector('[data-id=short] .note');
    if(line){line.dataset.first=best.length;line.textContent=best.length+' HTM · '+lessonText('正在找更短…','Searching for fewer moves…')+' '+best.join(' ')}
    $('solverStatus').textContent='A · '+best.length+' HTM · '+lessonText('正在找更短…','Searching for fewer moves…');
   }
   if(id==='short'&&prev)preview(prev.moves);
   const result=RouteTools.compact(await solveWorker(id,v.facelets,scheme,id==='short'?preview:null));
   if(id!=='short'&&ids.includes('short')&&useWasm){
    await Promise.race([previewReady,new Promise(resolve=>setTimeout(resolve,85))]);
   }
   await new Promise(resolve=>setTimeout(resolve,0));
   if(activeRun!==run)return;
   if(!isUniform(M.applyMoves(n[origin].s.slice(),result.moves.join(' '))))throw Error('Invalid solution');
   const old=sel[origin],route=makeRoute(solve,id,RouteTools.best(key,result));
   route.improved=!!prev&&route.moves.length<prev.moves.length;
   solve.routes.push(route);solve.routes.sort((a,b)=>routeOrder[a.id]-routeOrder[b.id]);
   if(!solve.locked&&cur===origin&&currentSolve()===solve){
    const best=solve.routes.find(r=>r.id===preferred)||solve.routes.find(r=>r.id==='lbl')||solve.routes[0];
    if(best.ids.length>1)sel[origin]=best.ids[1];focusRoute=best;
   }else if(old!==undefined)sel[origin]=old;
  }catch(e){if(activeRun===run)solve.errors.push(id+': '+e.message);}
  finally{
   if(activeRun===run){
    solve.running=solve.running.filter(x=>x!==id);
    if(id==='short')delete solve.preview;
    if(!solve.locked&&cur===origin)syncChapter(focusRoute);
    if(currentSolve()===solve){renderRoutes();paintHints();updateBar()}
    $('solverStatus').textContent=solve.routes.length+' / 3 路径已验证'+(solve.errors.length?' · '+solve.errors.join('；'):'');
   }
  }
 }));
 if(activeRun!==run)return false;
 // Keep the heavy history layout out of the worker response task.
 await new Promise(resolve=>setTimeout(resolve,0));
 if(activeRun!==run)return false;
 activeRun=null;delete solve.running;refreshCaseControls();$('solveBoth').disabled=false;
 if(solve.routes.length<3)renderedSolve=null;
 draw(true,true);return solve.routes.length===3;
}
$('solveBoth').onclick=async()=>{
 if(playing)return;
 if(activeRun){if(!comparison?.locked)return;abortSolve()}
 if(!solveGate())return;
 const origin=cur;notice='';initialExperiment=false;
 const v=validateActual(toActual(n[origin].s));
 if(!v.ok){notice='状态不合法：'+v.errors.join('；');$('solverStatus').textContent=notice;updateTop();return;}
 // Complete an existing partial comparison at the same origin, without creating duplicate branches.
 const solve=solves.findLast(x=>x.origin===origin&&x.routes.length<3)||{origin,no:solves.length+1,routes:[],errors:[]};
 if(!solves.includes(solve))solves.push(solve);
 comparison=solve;focusRoute=solve.routes.find(r=>r.id==='lbl')||solve.routes[0]||null;
 const complete=await runRoutes(solve);
 if(complete&&cur===origin&&!solve.locked)$('chapterDetail').focus({preventScroll:true});
};
$('openCases').onclick=()=>$('casesDialog').showModal();$('closeCases').onclick=()=>$('casesDialog').close();
$('openImport').onclick=()=>$('importDialog').showModal();$('closeImport').onclick=()=>$('importDialog').close();
$('caseRecent').onclick=()=>{$('casesDialog').close();loadActual(recent);$('lab').focus()};
$('caseFirst').onclick=()=>{$('casesDialog').close();loadActual(first);$('lab').focus()};
$('sampleTree').onclick=()=>{$('casesDialog').close();loadSampleTree();$('lab').focus()};
// Import menu closes before downstream photo modules invoke their existing handlers.
for(const id of ['sixFaceInput','photoInput','importState'])$(id).addEventListener('click',()=>$('importDialog').close(),true);
for(const id of ['photoFiles','photoCapture'])$(id).addEventListener('change',()=>{$('photoFileHint').textContent=$(id).files.length?$(id).files.length+' 张照片已选择 · 仅本机处理':'等待照片 · 仅本机处理'});
const solvedActual=M.solvedState(M.PUBLIC_SCHEME||M.DEFAULT_SCHEME).join('');
function prepareScramble(){
 const length=15+Math.floor(Math.random()*36);let formula,state;
 do{formula=M.randomScramble(length);state=M.applyMoves([...solvedActual],formula).join('')}while(M.isSolved([...state]));
 if(!validateActual(state).ok)throw Error('Invalid generated scramble');
 pendingScramble={length,formula,state};
 $('scramblePreview').innerHTML=netSVG(fromActual(state),'big');
 $('scrambleCount').textContent='随机打乱 '+length+' HTM';
 $('scrambleFormula').textContent=formula;
 $('scrambleApply').disabled=playing;
}
$('randomScramble').onclick=()=>{$('importDialog').close();prepareScramble();$('scrambleDialog').showModal()};
$('scrambleAgain').onclick=prepareScramble;
$('scrambleClose').onclick=()=>$('scrambleDialog').close();
$('scrambleDialog').addEventListener('close',()=>{if(!$('scrambleDialog').open)pendingScramble=null});
$('scrambleApply').onclick=()=>{if(!pendingScramble||playing)return;const result=pendingScramble;loadActual(result.state);scrambleInfo={length:result.length,formula:result.formula};$('scrambleDialog').close();draw();$('lab').focus()};
$('resetSolved').onclick=()=>loadActual(solvedActual);
const layout=[[0,2,1],[4,1,2],[2,2,2],[1,3,2],[5,4,2],[3,2,3]],colorNames={W:'白',Y:'黄',R:'红',O:'橙',G:'绿',B:'蓝'};
// O10: the same diagnosis component as GAN Set State, for manual entry and photo confirmation.
let inputHistory=[],inputMarks={};
function markInput(b,i){b.classList.toggle('diag-hit',inputMarks[i]==='certain');b.classList.toggle('diag-suspect',inputMarks[i]==='suspect');b.classList.toggle('diag-preview',inputMarks[i]==='preview')}
const inputPanel=window.CubeDiagnosis?.mountPanel($('inputDiagnosis'),{getCells:()=>editState.map(c=>c||''),
 highlight(stickers,kind){inputMarks={};for(const i of stickers)inputMarks[i]=kind;for(const b of $('inputNet').querySelectorAll('[data-sticker]'))markInput(b,+b.dataset.sticker)},
 applyCells(next){editInput(next)},
 locate(stickers){const b=$('inputNet').querySelector('[data-sticker="'+stickers[0]+'"]');b?.scrollIntoView({block:'nearest'});b?.focus()},
 workerUrl:'puzzles/cube3/lbl.worker.js?v=0.6.6'});
function editInput(next){inputHistory.push(editState.slice());editState=next;renderInput()}
function openInput(s,message){editState=[...s];inputHistory=[];$('inputError').textContent=message;renderInput();$('stateDialog').showModal()}
function renderInput(){
 const net=$('inputNet');net.replaceChildren();
 for(const [f,x,y] of layout){let box=document.createElement('div');box.className='face';box.style.gridColumn=x;box.style.gridRow=y;
  for(let k=0;k<9;k++){let i=f*9+k,b=document.createElement('button');b.type='button';b.style.background=pal[colorToSymbol[editState[i]]]||'#777';b.title=letters[f]+' '+(k+1);b.dataset.sticker=i;b.onclick=()=>{if(editState[i]===chosenColor)return;const next=editState.slice();next[i]=chosenColor;editInput(next)};markInput(b,i);box.append(b);}
  let tag=document.createElement('b');tag.textContent=letters[f];box.append(tag);net.append(box);
 }
 $('stateText').value=editState.join('');$('inputUndo').disabled=!inputHistory.length;inputPanel?.render();
}
$('inputUndo').onclick=()=>{if(inputHistory.length){editState=inputHistory.pop();renderInput()}};
document.addEventListener('cube-logic-language-change',()=>{if($('stateDialog').open)renderInput()});
for(const c of 'WYROGB'){let b=document.createElement('button');b.textContent=colorNames[c];b.style.background=pal[colorToSymbol[c]];b.onclick=()=>{chosenColor=c;[...$('colorPalette').children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};b.setAttribute('aria-pressed',String(c===chosenColor));$('colorPalette').append(b);}
$('importState').onclick=()=>openInput(toActual(n[cur].s),'');
$('closeInput').onclick=()=>$('stateDialog').close();
$('textToNet').onclick=()=>{let s=$('stateText').value.toUpperCase().replace(/\s+/g,'');if(!/^[WYROGB]{54}$/.test(s)){$('inputError').textContent='需要54个颜色字母';return;}editInput([...s]);$('inputError').textContent='';};
$('applyInput').onclick=()=>{try{loadActual($('stateText').value);$('stateDialog').close();}catch(e){$('inputError').textContent=e.message;}};
// Photo recognition keeps its own capture convention; its result is shown and checked in the public frame.
function reviewPhoto(s){const c=labFrame([...s].join(''));openInput(c.state,'识别结果请核对；校验通过后再开始。'+(c.frame&&c.frame.name?' '+frameNotice(c.frame)+'。':''));}
// Portable cases: files and clipboard are interchangeable; inactive cases exist in memory only.
const Case=window.CubeCaseCodec;
let caseSlots=[],caseIndex=0,caseName='Case 1',pendingCase=null,importReadEpoch=0;
const caseAPI={ops,traditional,toActual,fromActual,validate:validateActual,solved:isUniform,
 replay:(s,k)=>{let out=[];ops[k].p.forEach((d,j)=>out[d]=s[j]);return out},
 scrambleValid:(z,root)=>{const moves=z.formula.split(' ');return moves.length===z.length&&moves.every(m=>Object.hasOwn(traditional,m))&&M.applyMoves([...solvedActual],z.formula).join('')===root}
};
const caseBusy=()=>!!activeRun||playing;
function captureCase(name=caseName){
 return {format:Case.FMT,version:1,keymap:'A',name,root:toActual(n[0].s),current:cur,currentState:toActual(n[cur].s),
  nodes:n.map((v,i)=>({parent:v.p,move:v.k,pin:!!v.pin,pinName:v.pinName||'',laneName:v.laneName||'',selected:child(i)??null})),
  solves:solves.map(s=>({origin:s.origin,errors:s.errors.slice(),routes:s.routes.map(r=>({id:r.id,...(r.lblRevision===5?{lblRevision:5}:{}),ids:r.ids.slice(),optimal:!!r.optimal,importedProof:!!r.importedProof,stages:r.stages.map(z=>({title:z.title,stage:z.stage,count:z.count})),checks:{...r.checks},revealed:{...r.revealed}}))})),
  focus:{route:focusRoute?.key??null,chapter:focusChapter?.key===focusRoute?.key?focusChapter?.index??null:null},
  layout:layoutMode,camera:[ty,tp],...(cameraNode?{cameraNode}:{}),scramble:scrambleInfo?{...scrambleInfo}:null};
}
function caseSummary(packet){
 const routes=packet.solves.flatMap(s=>s.routes);
 return 'S'+packet.current+' · '+packet.nodes.length+' 个状态 · '+packet.nodes.filter(v=>v.pin).length+' 个快照 · '+routes.length+' 条求解路径';
}
function refreshCaseControls(){
 if(!caseSlots.length)caseSlots.push(null);
 const select=$('caseSwitcher'),names=caseSlots.map((s,i)=>i===caseIndex?caseName:s.name),sig=JSON.stringify([caseIndex,names]);if(select.dataset.signature!==sig){select.dataset.signature=sig;select.replaceChildren();
 caseSlots.forEach((s,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.dataset.i18nIgnore='';opt.textContent=(i+1)+' · '+(i===caseIndex?caseName:s.name);select.append(opt)});
 select.value=String(caseIndex);}select.disabled=caseBusy()||caseSlots.length<2;
 $('caseExport').disabled=$('caseImport').disabled=caseBusy();
 $('caseSessionInfo').textContent=caseSlots.length+' 个会话案例';
}
function restoreCase(v){
 epoch++;caseEpoch++;activeRun=null;initialExperiment=false;notice='';n=v.n;alignCamera(v.cameraNode??0);sel=v.sel;cur=v.cur;last=n[cur].k;hover=null;comparison=v.solves.at(-1)??null;solves=v.solves;focusRoute=v.focusRoute;focusChapter=v.focusChapter;
 for(const k of Object.keys(routeByKey))delete routeByKey[k];Object.assign(routeByKey,v.routeMap);
 forkHint='';renderedSolve=null;marksSig='';exploreCount=Math.max(0,...n.map(x=>Number((x.laneName||'').match(/^探索 (\d+)$/)?.[1]||0)));
 scrambleInfo=v.scramble;caseName=v.name;
 drag=null;yaw=ty=v.camera[0];pitch=tp=v.camera[1];
 setLayout(v.layout);treeViewportKey='';$('tree').scrollLeft=0;$('tree').scrollTop=0;
 $('solutionPaths').replaceChildren();$('pathComparison').hidden=true;$('pathComparison').replaceChildren();$('solveBoth').disabled=false;
 $('solverStatus').textContent=comparison?comparison.routes.length+' / 3 路径已验证'+(comparison.errors.length?' · '+comparison.errors.join('；'):''):'选择当前状态求解';
 draw(true);renderRoutes();refreshCaseControls();
}
// A physical sync takes an explicit slot. The outgoing tree is checked before loading it.
function newGanCase(facelets, replacement = null, recovering = false) {
 // A verified reconnect can append beyond the normal import limit. Never
 // evict an existing case or continue a demo on the new physical root.
 if(recovering){abortSolve();playing=false}
 if(caseBusy())throw Error('Experiment is busy');
 const total=caseSlots.length;
 if(!recovering&&replacement===null&&total>=Case.MAX_CASES)return false;
 if(replacement!==null&&(!Number.isInteger(replacement)||replacement<0||replacement>=total))throw Error('Invalid case slot');
 const outgoing=captureCase();
 validatePacket(outgoing,true);
 const oldIndex=caseIndex;
 const destination=replacement??total;
 window.cubeLogic.loadActual(facelets);
 if(destination!==oldIndex)caseSlots[oldIndex]={name:outgoing.name,packet:outgoing};
 caseSlots[destination]=null;
 caseIndex=destination;
 caseName='GAN · '+new Date().toLocaleTimeString('en-GB');
 refreshCaseControls();
 return true;
}
function downloadCase(packet){
 const blob=new Blob([Case.stringify(packet)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=(packet.name.replace(/[\\/:*?"<>|]/g,'_').slice(0,80)||'case')+'.cll.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function validatePacket(p,trusted=false){Case.stringify(p);return Case.validate(p,caseAPI,trusted)}
function exportPacket(){
 const name=$('caseExportName').value.trim();if(!name)throw Error('请输入案例名称');
 const packet=captureCase(name);validatePacket(packet,true);return packet;
}
function refreshExport(){
 const box=$('caseCode');try{const p=exportPacket(),json=Case.stringify(p);box.value=Case.encode(p);$('caseExportSummary').textContent=caseSummary(p)+' · '+Math.ceil(new TextEncoder().encode(json).length/1024)+' KiB';$('caseExportNet').innerHTML=netSVG(n[cur].s,'big');$('caseExportStatus').textContent='';$('caseCopy').disabled=$('caseDownload').disabled=false;return p}catch(e){box.value='';$('caseExportStatus').textContent=e.message;$('caseCopy').disabled=$('caseDownload').disabled=true;return null}}
$('caseExport').onclick=()=>{if(caseBusy())return;$('caseExportName').value=caseName;refreshExport();$('caseExportDialog').showModal()};
$('caseExportName').oninput=refreshExport;
$('caseExportClose').onclick=()=>$('caseExportDialog').close();
$('caseCopy').onclick=async()=>{
 const p=exportPacket(),code=Case.encode(p);try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(code);$('caseExportStatus').textContent='案例码已复制'}catch{$('caseCode').focus();$('caseCode').select();$('caseExportStatus').textContent='请手动复制已选中的案例码'}
};
$('caseDownload').onclick=()=>{
 downloadCase(exportPacket());$('caseExportStatus').textContent='已生成案例文件';
};
function clearImport(){
 pendingCase=null;$('caseContinue').disabled=true;$('caseImportPreview').hidden=true;$('caseImportStatus').textContent='';
}
function previewImport(){
 clearImport();try{
  if(caseBusy())throw Error('请等待当前操作完成');
  const framed=framePacket(Case.parse($('caseInput').value)),p=framed.packet,v=validatePacket(p);
  pendingCase={packet:p,value:v,frame:framed.frame};$('caseImportTitle').setAttribute('data-i18n-ignore','');$('caseImportTitle').textContent=v.name;$('caseImportSummary').textContent=caseSummary(p);
  $('caseImportNet').innerHTML=netSVG(v.n[v.cur].s,'big');$('caseImportProof').hidden=!v.solves.some(s=>s.routes.some(r=>r.importedProof));
  $('caseImportPreview').hidden=false;$('caseContinue').disabled=false;$('caseImportStatus').textContent=(framed.frame?'案例回放校验通过 · 旧坐标案例已整体转为统一坐标（'+framed.frame.name+'），全部节点保留':'案例回放校验通过')+(framed.keymap?' · 旧键位已换算为新键盘布局':'');
 }catch(e){$('caseImportStatus').textContent=e.message}
}
$('caseImport').onclick=()=>{if(caseBusy())return;importReadEpoch++;$('caseInput').value='';$('caseFile').value='';clearImport();$('caseImportDialog').showModal()};
$('caseInput').oninput=()=>{importReadEpoch++;clearImport()};
$('caseFile').onchange=async()=>{
 const f=$('caseFile').files[0],token=++importReadEpoch;clearImport();$('caseInput').value='';if(!f)return;
 if(f.size>Case.MAX_BYTES){$('caseImportStatus').textContent='案例超过 2 MiB 限制';return}
 try{const t=await f.text();if(token!==importReadEpoch||!$('caseImportDialog').open)return;$('caseInput').value=t;previewImport()}catch{$('caseImportStatus').textContent='无法读取案例文件'}
};
$('caseImportClose').onclick=()=>$('caseImportDialog').close();
$('caseImportDialog').addEventListener('close',()=>{importReadEpoch++;clearImport()});
$('casePreview').onclick=previewImport;
$('caseContinue').onclick=()=>{
 if(!pendingCase||caseBusy())return;
 try{
  if(caseSlots.length>=Case.MAX_CASES)throw Error('会话案例已达 12 个上限，请先导出后重新开始会话');
  // Validate outgoing case before replacing anything. Incoming case was already fully replayed.
  const outgoing=captureCase();validatePacket(outgoing,true);
  const v=pendingCase.value,frame=pendingCase.frame;
  caseSlots[caseIndex]={name:outgoing.name,packet:outgoing};
  caseIndex=caseSlots.length;caseSlots.push(null);
  $('caseImportDialog').close();restoreCase(v);if(frame){notice=frameNotice(frame);updateTop()}$('lab').focus();
 }catch(e){$('caseImportStatus').textContent=e.message}
};
$('caseSwitcher').onchange=()=>{
 const dest=Number($('caseSwitcher').value);if(dest===caseIndex||!caseSlots[dest]||caseBusy()){refreshCaseControls();return}
 try{const outgoing=captureCase(),incoming=validatePacket(caseSlots[dest].packet,true);validatePacket(outgoing,true);
  caseSlots[caseIndex]={name:outgoing.name,packet:outgoing};caseSlots[dest]=null;caseIndex=dest;restoreCase(incoming);$('lab').focus();
 }catch(e){refreshCaseControls();$('caseSessionInfo').textContent=e.message}
};

const lessonText=(zh,en)=>document.documentElement.lang==='en'?en:zh;
let physicalLesson=null;
function showLessonPlan(route, facelets, group, follow=false, step=0){
 const detail={caseId:caseEpoch,detached:!!route.detached,nodeId:route.origin,routeKey:route.key,name:caseName,facelets,group,follow,step};
 document.dispatchEvent(new CustomEvent('cube-logic-open-plan',{detail}));
}
async function openSolution(route=null,group=null,physical=null,step=0){
 if($('stateDialog').open)throw Error(lessonText('请先确认照片或手动输入的状态。','Confirm the photo or edited state first.'));
 if(physical){
  if(!validateActual(physical).ok)throw Error(lessonText('实体状态不可用。','Physical state unavailable.'));
  const origin=n.findLastIndex(node=>toActual(node.s)===physical);
  if(origin<0)throw Error(lessonText('实体状态尚未同步到这个案例。','The physical state has not synced to this case.'));
  physicalLesson={caseId:caseEpoch,origin,facelets:physical};
  showLessonPlan({origin,key:'physical'},physical,null,true);
  return;
 }
 const origin=route?.origin??cur;
 const token=caseEpoch,source=toActual(n[origin].s);
 if(!route)route=routesFrom(origin).find(r=>r.id==='lbl');
 let solve=route?solves[route.solve-1]:solves.findLast(s=>s.origin===origin&&s.routes.length<3);
 if(!solve){
  if(caseBusy())throw Error(lessonText('请等待当前求解。','Wait for the current solve.'));
  solve={origin,no:solves.length+1,routes:[],errors:[]};solves.push(solve);comparison=solve;focusRoute=null;
 }
 if(solve.routes.length<3&&!caseBusy()){
  comparison=solve;focusRoute=route||solve.routes[0]||null;
  await runRoutes(solve);
 }
 if(token!==caseEpoch)throw Error(lessonText('案例已切换。','The case changed.'));
 route=solve.routes.find(r=>r.id==='lbl');
 if(!route)throw Error(solve.errors.find(e=>e.startsWith('lbl:'))||'传统解法尚未完成');
 // Imported white-first cases retain their exact tree. Teach from the selected
 // state instead of applying a past step number to a different solution.
 if(route.lblRevision!==5){
  const offset=group?(stageGroups(route).find(g=>g.key===group)?.a||0):step;
  const node=route.ids[Math.min(offset,route.moves.length)];
  showLessonPlan({...route,origin:node,detached:true},toActual(n[node].s),null);
 }else showLessonPlan(route,source,group,false,Math.min(step,route.moves.length));
}
function openCurrentLesson(){
 if(!solveGate())return true; // moves the view to the physical anchor before the route is chosen
 const r=activeRoute()||focusRoute;
 if(r?.id==='lbl'&&routeStep(r,cur)>=0){launchSolution(r,null,routeStep(r,cur));return true}
 const traditionalRoute=routesFrom(cur).find(x=>x.id==='lbl');
 if(traditionalRoute){launchSolution(traditionalRoute);return true}
 if(r&&routeStep(r,cur)>=0){launchSolution();return true}
 return false;
}
async function launchSolution(route=null,group=null,step=0){
 const message=$('learnHereStatus');
 if($('learnHere').disabled)return;
 // V0.6.8: with a live cube every lesson entry starts from the physical anchor; a route of another node is dropped.
 const g=solveGate();if(!g)return;
 if(g.node!==null&&route&&route.origin!==g.node){route=null;group=null;step=0}
 $('learnHere').disabled=true;message.textContent=lessonText('正在求解…','Solving…');
 try{await openSolution(route,group,null,step);message.textContent=''}
 catch(error){message.textContent=lessonText('无法打开解法：','Could not open solution: ')+error.message}
 finally{$('learnHere').disabled=false}
}
function returnFromLesson({caseId,nodeId,routeKey,step}){
 if(caseId!==caseEpoch)return;
 if(routeKey==='physical'){
  if(physicalLesson?.caseId!==caseId||physicalLesson.origin!==nodeId)return;
  // Physical turns already recorded by the GAN controller are the authoritative return path.
  return;
 }
 const route=routeByKey[routeKey];
 if(route?.id==='lbl'&&route.origin===nodeId&&step<=route.moves.length)selectRoute(route,step);
}
function syncLessonLabels(){
 const step=$('learnCurrentStep');if(step)step.textContent=lessonText('学习当前步骤','Learn current step');
 for(const route of currentSolve()?.routes||[])if(route.stages.length)refreshStages(route);
 $('learnHere').textContent=lessonText('从这里开始学','Learn from here');
 document.querySelectorAll('.teach-route').forEach(button=>button.textContent=lessonText('在教材中逐步学习','Learn this solution step by step'));
 document.querySelectorAll('#solutionPaths [data-id=short] h3').forEach(title=>title.title=lessonText('最短路线不是人工方法，无法分层教学','The shortest route uses a search and has no layer-by-layer lesson.'));
}
$('learnHere').onclick=()=>launchSolution();
document.addEventListener('cube-logic-language-change',syncLessonLabels);

window.cubeLogic={refreshView:()=>{turns.cancel();cube()},keyboardMap:()=>rows.map(row=>Array.from(row,k=>({key:k,move:ops[k].name,axis:ops[k].a,layer:(ops[k].j-1)*sg[ops[k].a]||0,direction:ops[k].dir}))),distanceContext:()=>({state:toActual(n[cur].s),node:cur,parent:n[cur].p,parentState:n[cur].p===null?null:toActual(n[n[cur].p].s),epoch:caseEpoch,moveSeq:distanceMoveSeq}),stateAt:i=>n[i]?toActual(n[i].s):null,framePacket,isBusy:caseBusy,reviewPhoto,newGanCase,openSolution,openCurrentLesson,returnFromLesson,activeCaseName:()=>caseName,caseEpoch:()=>caseEpoch,caseNames:()=>caseSlots.map((s,i)=>i===caseIndex?caseName:s.name),exportSlot:i=>downloadCase(i===caseIndex?captureCase():caseSlots[i].packet),comparisonMetrics,resetView:()=>orbit('reset'),view:()=>({yaw:ty,pitch:tp}),state:()=>toActual(n[cur].s),current:()=>cur,comparison:()=>comparison,traditional,go,move,nav,loadActual,get layout(){return layoutMode},history:()=>n.map(x=>({...x,s:x.s.slice(),snap:x.auto||x.pin})),routes:()=>Object.values(routeByKey),chapters:k=>chapters(routeByKey[k]).map(c=>({...c,start:routeByKey[k].ids[c.a],end:routeByKey[k].ids[c.b]})),stageGroups:k=>stageGroups(routeByKey[k]),lanes:()=>buildLanes().lanes.map(l=>({name:l.name,start:l.start,anchor:l.anchor,nodes:l.nodes.slice()})),focus:()=>({route:focusRoute&&focusRoute.key,chapter:focusChapter&&focusChapter.index,active:activeRoute()&&activeRoute().key}),markers:i=>({fork:n[i].ch.length>1,auto:n[i].auto,pin:n[i].pin,solved:isUniform(n[i].s),current:i===cur})};
loadActual(recent);initialExperiment=true;draw();
})();
