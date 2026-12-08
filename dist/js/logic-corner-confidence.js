/* Opposite-corner recognition: evidence scores, bounded physical recovery, active questions. */
(function(root){
'use strict';
const COLORS='WYROGB',FACES='URFDLB',CENTERS='YRBWOG',THRESHOLD=70,MAX_ASK=3,MAX_UNKNOWN=7,MAX_VISITS=100000;
const C=()=>root.CubeLabColorCluster,E=()=>root.CubeSixPhoto,M=()=>root.CubeModel;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const med3=a=>[0,1,2].map(i=>median(a.map(x=>x[i])));
function obscured(o){
 if(!o)return false;
 const [r,g,b]=o.rgb||[0,0,0];
 const skinLike=r>125&&r-g>18&&g-b>9&&g/r>.53&&b/r>.35;
 return o.reject>=.55||o.support<.35||(skinLike&&o.support<.75);
}
const distance=(a,b)=>Math.hypot((a[0]-b[0])*.65,a[1]-b[1],a[2]-b[2]);
function rotate(a,k){while(k-->0)a=E().rotate(a);return a}
function evidence(entries){
 const shifts=E().edgeShifts(entries),samples={},observations=[],locations=[];
 for(const e of entries){
  const f=FACES.indexOf(e.face),s=shifts[e.face];if(f<0||!s||s.conflict)throw Error('共享边方向不一致，请重标');
  const k=s.shift??0,raw=e.samples||root.CubeLogicPhotoMath.sample(e.ctx,e.q),obs=e.observations||E().observe(e.ctx,e.q);
  const a=rotate(raw,k),b=rotate(obs,k),idx=rotate([0,1,2,3,4,5,6,7,8],k);
  for(let j=0;j<9;j++){const i=f*9+j;samples[i]=a[j];observations[i]=b[j];locations[i]={photo:e.photo,q:e.q,cell:idx[j],face:e.face}}
 }
 if(Object.keys(samples).length!==54)throw Error('需要完整六面');
 const fixed=Object.fromEntries([...CENTERS].map((c,i)=>[i*9+4,c])),r=C().classifyCube(3,samples,{fixed});
 const baseline=Array.from({length:54},(_,i)=>r[i]).join(''),labs=Object.values(samples).map(x=>C().rgb2lab(x));
 const scores=labs.map((lab,i)=>{
  if(i%9===4)return 100;
  const color=baseline[i],photo=locations[i].photo,obs=observations[i];
  const refs=[...COLORS].map(c=>{
   const all=labs.filter((_,j)=>j!==i&&baseline[j]===c),local=labs.filter((_,j)=>j!==i&&baseline[j]===c&&locations[j].photo===photo);
   return {c,lab:med3(local.length>=2?local:all)};
  });
  const ranked=refs.map(x=>({c:x.c,d:distance(lab,x.lab)})).sort((a,b)=>a.d-b.d),d=ranked.find(x=>x.c===color).d,other=ranked.find(x=>x.c!==color).d,margin=clamp((other-d)/Math.max(12,other),-1,1);
  let score=clamp(94-1.7*d+18*margin,0,99);
  if(obs.candidate===color)score=Math.min(score,55+45*obs.support);
  else if(obs.candidate==='?'||obs.reject>.45)score=Math.min(score,54);
  else if(score<94||obs.support<.65)score=Math.min(score,65);
  if(obs.margin<.20)score=Math.min(score,65);
  return Math.round(score);
 });
 return {baseline,scores,locations,observations,shifts};
}
function enumerate(base,unknown,answers={}){
 if(unknown.length>MAX_UNKNOWN)return {states:[],bounded:true,visits:0};
 const a=[...base],counts=Object.fromEntries([...COLORS].map(c=>[c,9])),u=new Set(unknown);
 for(const [i,c] of Object.entries(answers)){a[+i]=c;u.delete(+i)}
 for(let i=0;i<54;i++){if(u.has(i))continue;if(!Object.hasOwn(counts,a[i])||--counts[a[i]]<0)return {states:[],bounded:false,visits:0}}
 let states=[],visits=0,bounded=false,ids=[...u];
 function visit(j){if(++visits>MAX_VISITS){bounded=true;return}if(j===ids.length){if(M().validate(a).ok)states.push(a.join(''));return}for(const c of COLORS){if(counts[c]===0)continue;counts[c]--;a[ids[j]]=c;visit(j+1);counts[c]++;if(bounded)return}}
 visit(0);return {states,bounded,visits};
}
function lockedConflicts(base,unknown,locked){
 // Diagnose contradictions supported by fixed stickers without freeing any strong cell.
 const fixed=base.map((c,i)=>unknown.includes(i)?null:c);
 const excess=[...COLORS].filter(c=>fixed.filter(x=>x===c).length>9);
 const conflicts=new Set(locked.filter(i=>excess.includes(fixed[i])));
 const positions={};
 M().GEOM.forEach((g,i)=>(positions[g.p.join()]??=[]).push(i));
 const pieces=Object.values(positions).filter(piece=>piece.length>1);
 const types=pieces.map(piece=>piece.map(i=>CENTERS[i/9|0]));
 for(const piece of pieces){
  const known=piece.map(i=>fixed[i]).filter(Boolean);
  if(types.some(type=>type.length===piece.length&&new Set(known).size===known.length&&known.every(c=>type.includes(c))))continue;
  for(const i of piece)if(locked.includes(i))conflicts.add(i);
 }
 return [...conflicts].sort((a,b)=>a-b);
}
function decide(data,answers={}){
 const ids=Array.from({length:54},(_,i)=>i).filter(i=>i%9!==4&&!Object.hasOwn(answers,i)).sort((a,b)=>data.scores[a]-data.scores[b]||a-b);
 const low=ids.filter(i=>data.scores[i]<THRESHOLD),base=[...data.baseline];Object.entries(answers).forEach(([i,c])=>{base[+i]=c});
 const confirmed=Object.keys(answers).length;
 let unknown=low.slice(),r=enumerate(base.join(''),unknown,answers);
 if(!r.bounded&&!r.states.length){
  for(const i of ids){
   if(unknown.length>=MAX_UNKNOWN||data.scores[i]>=90)break;
   if(unknown.includes(i))continue;
   unknown.push(i);
   r=enumerate(base.join(''),unknown,answers);
   if(r.states.length||r.bounded)break;
  }
 }
 const ready=!r.bounded&&r.states.length===1;
 if(ready)return {kind:'ready',state:r.states[0],inferred:unknown.filter(i=>!Object.hasOwn(answers,i)),candidates:1,low:low.length};
 if(!r.bounded&&!r.states.length){
  const locked=ids.filter(i=>data.scores[i]>=90);
  const conflicts=lockedConflicts(base,unknown,locked);
  const exhausted=ids.every(i=>data.scores[i]>=90||unknown.includes(i));
  if(conflicts.length||(locked.length&&exhausted)){
   return {kind:'conflict',conflicts,low:low.length,suspects:unknown};
  }
 }
 const rank=i=>{if(r.bounded||r.states.length<2)return 0;const counts={};for(const s of r.states)counts[s[i]]=(counts[s[i]]||0)+1;return 1-Object.values(counts).reduce((s,n)=>s+(n/r.states.length)**2,0)};
 // Only ask when a unique bounded candidate cannot be recovered; inferred stickers require review.
 let pool=unknown.length?unknown:ids.slice(0,1);
 if(r.states.length>1&&!r.bounded){
  const informative=pool.filter(i=>rank(i)>0);
  if(informative.length)pool=informative;
 }
 pool=pool.slice().sort((a,b)=>Number(obscured(data.observations?.[a]))-Number(obscured(data.observations?.[b]))||
  rank(b)-rank(a)||data.scores[a]-data.scores[b]||a-b);
 if(confirmed<MAX_ASK&&pool.length)return {kind:'ask',index:pool[0],score:data.scores[pool[0]],suggestion:data.baseline[pool[0]],candidates:r.bounded?null:r.states.length,low:low.length,suspects:unknown.slice()};
 // No ambiguous or unobserved color is silently filled in the fallback.
 for(const i of unknown)if(!Object.hasOwn(answers,i))base[i]='?';
 return {kind:'manual',state:base.join(''),candidates:r.bounded?null:r.states.length,low:low.length,suspects:unknown.slice()};
}
root.CubeCornerConfidence={evidence,enumerate,decide,obscured,THRESHOLD,MAX_ASK};
})(window);
