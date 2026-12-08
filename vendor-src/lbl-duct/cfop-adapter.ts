import { solveCfop } from './solve/cfop/index';
import { type Color, type Move, fromColorArray, applyMovesToArray, parseAlg, formatAlg } from './core/cube';
const faces='URFDLB',colors='YRGWOB',home=[...colors].flatMap(c=>Array<Color>(9).fill(c as Color));
const ids=Array.from({length:54},(_,i)=>i);
const equal=(a:unknown[],b:unknown[])=>a.every((v,i)=>v===b[i]);
const decompose=new Map<string,Move[]>();
// Find exact rotation + outer-turn equivalents for wide/slice moves, using upstream permutations.
function expand(m:Move):Move[]{
 if('URFDLBxyz'.includes(m.base))return [m];
 const key=formatAlg([m]);if(decompose.has(key))return decompose.get(key)!;
 const target=applyMovesToArray(ids,[m]);
 for(const [axis,f1,f2] of [['x','R','L'],['y','U','D'],['z','F','B']]){
  for(const r of [1,2,3])for(const a of [0,1,2,3])for(const b of [0,1,2,3]){
   const alg=[{base:axis,amount:r},...(a?[{base:f1,amount:a}]:[]),...(b?[{base:f2,amount:b}]:[])] as Move[];
   if(equal(applyMovesToArray(ids,alg),target)){decompose.set(key,alg);return alg}
  }
 }
 throw Error('Unsupported move '+key);
}
export function solveCFOP(facelets:string,scheme='YRBWOG'){
 if(!/^[URFDLB]{54}$/.test(facelets)||!/^[WYROGB]{6}$/.test(scheme)||new Set(scheme).size!==6)throw Error('Invalid input');
 // Internal upstream colors are canonical labels. Find the hold with actual W on D and B on F.
 const white=colors[scheme.indexOf('W')],blue=colors[scheme.indexOf('B')];
 const holds=['','x','x2',"x'",'z',"z'"].flatMap(a=>['','y','y2',"y'"].map(b=>(a+' '+b).trim()));
 const hold=holds.find(h=>{const f=applyMovesToArray(home,h);return f[31]===white&&f[22]===blue});
 if(hold===undefined)throw Error('White/blue hold unavailable');
 const start=[...facelets].map(f=>colors[faces.indexOf(f)] as Color);
 const plan=solveCfop(fromColorArray(start),{crossColors:[white as Color],cross:'standard',f2l:'standard',oll:'full',pll:'full',fixedHold:hold});
 let frame=home.slice(),heldState=start.slice(),state=start.slice();
 const moves:string[]=[],stages:{stage:string,title:string,count:number}[]=[],steps:{stage:string,title:string,held:string,count:number}[]=[];
 for(const step of plan.steps){
  const at=moves.length;
  heldState=applyMovesToArray(heldState,step.alg);
  for(const m of parseAlg(step.alg).flatMap(expand)){
   if('xyz'.includes(m.base)){frame=applyMovesToArray(frame,[m]);continue}
   const base=faces[colors.indexOf(frame[faces.indexOf(m.base)*9+4])];
   if(!base)throw Error('Frame mapping failed');
   const lab={base,amount:m.amount};moves.push(formatAlg([lab]));state=applyMovesToArray(state,[lab]);
  }
  // Independent per-stage equivalence in the same frame, including centers.
  const orientation=holds.find(h=>equal(applyMovesToArray(home,h),frame));
  if(orientation===undefined||!equal(applyMovesToArray(state,orientation),heldState))throw Error('CFOP fixed frame replay mismatch');
  const count=moves.length-at,stage=step.stage==='inspection'?'cross':step.stage;
  if(count)stages.push({stage,title:({cross:'Cross',f2l:'F2L',oll:'OLL',pll:'PLL'} as Record<string,string>)[stage]||stage,count});
  steps.push({stage,title:step.title,held:step.alg,count});
 }
 if(!state.every((v,i)=>v===home[i]))throw Error('CFOP final state failed');
 return {moves,stages,cfopSteps:steps,sourceMoves:plan.moves,hold};
}
