/* CDE V1: canonical state cache, verified bounds, one latest-only background worker. */
(function(){
'use strict';
const M=CubeModel,api=cubeLogic,root=document.getElementById('distanceHUD');
if(!root)return;
// A stale cached model.js (pre-V0.6.6) lacks the canonical-frame API: hide the HUD instead of throwing, as the other callers do.
if(typeof M.canonicalFrame!=='function'||!M.CORNER_F||!M.EDGE_F){root.hidden=true;return;}
const K=['lbl','cfop','short'],MAX=8192,STEP=5,IDLE=800;
const tokens=[...M.FACES].flatMap(f=>[f,f+"'",f+'2']);
const cache=new Map(),normalized=new Map(),seenRoutes=new WeakSet(),history=new Map();
let ctx=null,current=null,lastChange=performance.now(),steps=0,timer=null,watchdog=null,worker=null,job=null,serial=0,foreground=false;
const stats={jobs:0,activeJobs:0,idleJobs:0,completed:0,cancelled:0,stale:0,cacheHits:0,maxConcurrent:0,errors:0};
const timings=[];
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
function bounded(map,key,value){map.delete(key);map.set(key,value);if(map.size>MAX)map.delete(map.keys().next().value);return value;}
function canonical(raw){
 if(!raw)return null;if(normalized.has(raw))return normalized.get(raw);
 const f=M.canonicalFrame([...raw]),s=f?M.applyFrame([...raw],f.perm).join(''):raw;
 return bounded(normalized,raw,s);
}
function lower(s){return Math.max(...[M.CORNER_F,M.EDGE_F].map(ps=>Math.ceil(ps.filter(p=>p.some(i=>s[i]!==s[M.CENTERS[Math.floor(i/9)]])).length/4)));}
function entry(s){
 let e=cache.get(s);
 if(e){cache.delete(s);cache.set(s,e);return e;}
 e={state:s,lower:lower(s),values:{},attempts:{active:false,idle:false},evaluatedAt:0};
 if(M.isSolved([...s])){e.lower=0;for(const k of K)e.values[k]={upper:0,source:'solved',proven:true};}
 return bounded(cache,s,e);
}
function put(e,k,upper,source,proven=false){
 if(!Number.isInteger(upper)||upper<0)return;
 const old=e.values[k];
 if(k==='short'){
  if(proven){e.lower=upper;e.values[k]={upper,source,proven:true};}
  else if(!old||upper<old.upper||(!old.proven&&upper===old.upper&&source==='solver'))e.values[k]={upper,source,proven:false};
 }else if(!old||source==='solver'||(old.source!=='solver'&&upper<old.upper))e.values[k]={upper,source,proven:false};
 if(k!=='short'&&(!e.values.short||upper<e.values.short.upper))put(e,'short',upper,'path');
 if(e.values.short&&e.lower===e.values.short.upper)e.values.short.proven=true;
 e.evaluatedAt=Date.now();
}
function seedRoutes(){
 for(const r of api.routes()){
  if(seenRoutes.has(r))continue;seenRoutes.add(r);
  const epoch=ctx.epoch;
  function fill(i){
   if(ctx.epoch!==epoch)return;
   const end=Math.min(i+24,r.ids.length);
   for(;i<end;i++){
    const s=canonical(api.stateAt(r.ids[i]));if(!s)continue;
    put(entry(s),r.id,r.moves.length-i,i===0?'solver':'path',r.id==='short'&&!!r.optimal);
   }
   if(i<r.ids.length)setTimeout(()=>fill(i),0);
   else if(ctx.node!==r.origin)show();
  }
  fill(0);
 }
}
function cost(a,b){
 if(a===b)return 0;
 const aa=[...a];
 for(const m of tokens)if(M.applyMoves(aa,m).join('')===b)return 1;
 // A slice move, after normalization by a free rigid rotation, is two opposite outer turns.
 for(const [x,y] of [['U','D'],['R','L'],['F','B']])for(const u of ['', "'",'2'])for(const v of ['', "'",'2'])
  if(M.applyMoves(aa,x+u+' '+y+v).join('')===b)return 2;
 return null;
}
function inherit(a,b){
 if(!a||a===b)return;
 const old=cache.get(a);if(!old)return;
 const c=cost(a,b);if(c===null)return;
 const e=entry(b);e.lower=Math.max(e.lower,old.lower-c);
 for(const k of K)if(old.values[k])put(e,k,old.values[k].upper+c,'estimate');
 if(e.values.short&&e.lower===e.values.short.upper)e.values.short.proven=true;
}
function direction(s,p){
 const a=cache.get(p),b=cache.get(s);if(!a||!b)return 'unknown';
 const au=a.values.short?.upper,bu=b.values.short?.upper;
 if(bu!==undefined&&bu<a.lower)return 'closer';
 if(au!==undefined&&au<b.lower)return 'farther';
 if(au!==undefined&&bu!==undefined&&au===a.lower&&bu===b.lower&&au===bu)return 'same';
 return 'unknown';
}
function show(){
 if(!current)return;
 const e=entry(current),status=job&&job.state===current?(job.warming?'warming':'calculating'):api.isBusy()?'foreground':K.every(k=>e.values[k])?'ready':'pending';
 root.dataset.state=current;root.dataset.phase=status;root.dataset.node=String(ctx.node);root.dataset.direction=direction(current,canonical(ctx.parentState));
 root.querySelector('[data-distance-label]').textContent=tr('剩余步数','Remaining');
 for(const k of K){
  const el=root.querySelector('[data-distance="'+k+'"]'),v=e.values[k];
  el.querySelector('span').textContent=k==='lbl'?tr('传统逐层','LBL'):k==='cfop'?'CFOP':tr('最少','Shortest');
  el.querySelector('strong').textContent=!v?'—':k==='short'?(v.proven?'':'≤')+v.upper:(v.source==='estimate'?'≈':'')+v.upper;
  el.dataset.source=v?.source||'unknown';
  el.title=!v?tr('尚无有效解','No verified solution yet'):k==='short'?tr('最短距离范围 '+e.lower+'–'+v.upper+(v.proven?' · 已证明最优':' · 尚未证明最优'),'Optimal distance '+e.lower+'–'+v.upper+(v.proven?' · proven':' · not proven')):tr(v.source==='estimate'?'基于历史有效解的上界估算':'已知有效路线剩余步数',v.source==='estimate'?'Upper estimate from a known route':'Remaining moves on a verified route');
  if(k==='short'&&v&&!v.proven&&v.upper>20&&M.validate([...current]).ok){
   el.querySelector('strong').textContent='≤20';
   el.title=tr('理论上界 20 HTM · 已知解 ','Theoretical limit 20 HTM · known solution ')+v.upper+' HTM';
  }
  el.setAttribute('aria-label',el.textContent+' · '+el.title);
 }
 const trend=root.querySelector('[data-distance-trend]'),dir=root.dataset.direction;trend.textContent=({closer:'↓',farther:'↑',same:'→',unknown:''})[dir];trend.dataset.trend=dir;trend.title=tr(({closer:'接近目标',farther:'远离目标',same:'距离持平',unknown:'变化未确定'})[dir],({closer:'Closer',farther:'Farther',same:'Same distance',unknown:'Direction unknown'})[dir]);
 const statusEl=root.querySelector('[data-distance-status]');
 statusEl.textContent=status==='warming'?'⋯':status==='calculating'?'⋯':status==='foreground'?'⋯':status==='ready'?'·':'—';
 statusEl.title=tr(({warming:'初始化搜索表',calculating:'后台计算中',foreground:'显式求解优先',ready:'已有距离结果',pending:'等待评估'})[status],({warming:'Loading search tables',calculating:'Background search',foreground:'Foreground solve has priority',ready:'Distance available',pending:'Awaiting evaluation'})[status]);
 const id=ctx.epoch+':'+ctx.node;
 bounded(history,id,{state:current,node:ctx.node,epoch:ctx.epoch,lower:e.lower,direction:root.dataset.direction,parentState:canonical(ctx.parentState),values:JSON.parse(JSON.stringify(e.values))});
}
function cancelTimer(){if(timer!==null){clearTimeout(timer);timer=null;}}
function stopWorker(retry=false){
 cancelTimer();clearTimeout(watchdog);watchdog=null;
 if(worker){worker.terminate();worker=null;}
 if(job){if(retry&&cache.has(job.state))cache.get(job.state).attempts[job.mode]=false;stats.cancelled++;job=null;}
}
function kindsFor(e,mode){
 return K.filter(k=>{
  const v=e.values[k];
  if(k==='short')return !v?.proven&&(mode==='idle'?!e.attempts.idle:!e.attempts.active&&!e.attempts.idle);
  return !v||v.source==='estimate';
 });
}
function schedule(){
 cancelTimer();if(!current||job||foreground||api.isBusy()||document.hidden)return;
 const e=entry(current),active=steps>=STEP&&!e.attempts.active&&kindsFor(e,'active').length;
 const idle=!e.attempts.idle&&kindsFor(e,'idle').length;
 if(active){start('active');return;}
 if(idle)timer=setTimeout(()=>{timer=null;start('idle')},Math.max(0,IDLE-(performance.now()-lastChange)));
}
function start(mode){
 if(!current||job||foreground||api.isBusy()||document.hidden)return;
 const e=entry(current),kinds=kindsFor(e,mode);if(!kinds.length)return;
 const val=M.validate([...current]);if(!val.ok){e.attempts[mode]=true;return;}
 e.attempts[mode]=true;steps=0;
 if(!worker){
  worker=new Worker('puzzles/cube3/distance.worker.js?v=0.6.12-r10'+(new URLSearchParams(location.search).get('solver')==='wasm'?'&solver=wasm':''));
  worker.onmessage=receive;
  worker.onerror=()=>{stats.errors++;stopWorker();show();schedule();};
 }
 job={id:++serial,state:current,mode,warming:false};stats.jobs++;stats[mode+'Jobs']++;stats.maxConcurrent=Math.max(stats.maxConcurrent,1);
 watchdog=setTimeout(()=>{stats.errors++;stopWorker();show();schedule();},25000);
 worker.postMessage({id:job.id,facelets:val.facelets,scheme:M.CENTERS.map(i=>current[i]).join(''),kinds,mode,upper:e.values.short?.upper});
 show();
}
function receive({data:d}){
 if(!job||d.id!==job.id)return;
 if(d.type==='warming'||d.type==='warm'){job.warming=d.type==='warming';show();return;}
 if(d.type==='result'){
  const e=entry(job.state),m=d.moves;
  if(Array.isArray(m)&&m.every(x=>tokens.includes(x))&&M.isSolved(M.applyMoves([...job.state],m.join(' ')))){
   put(e,d.kind,m.length,'solver',!!d.optimal);if(job.state!==current)stats.stale++;
   // Cache every verified suffix; it is reusable during free exploration.
   let s=job.state;
   for(let i=0;i<m.length;i++){s=M.applyMoves([...s],m[i]).join('');put(entry(s),d.kind,m.length-i-1,'path',!!d.optimal);}
  }else stats.errors++;
 }else if(d.type==='lower'){const e=entry(job.state);if(Number.isInteger(d.lower)&&d.lower<=(e.values.short?.upper??20))e.lower=Math.max(e.lower,d.lower);if(e.values.short&&e.lower===e.values.short.upper)e.values.short.proven=true;}
 else if(d.type==='error')stats.errors++;
 else if(d.type==='done'){clearTimeout(watchdog);watchdog=null;job=null;stats.completed++;}
 show();if(!job)schedule();
}
function changed(){
 const started=performance.now();
 const next=api.distanceContext(),s=canonical(next.state),prior=ctx,old=current;
 ctx=next;current=s;
 seedRoutes();
 if(!s)return;
 if(!prior||next.epoch!==prior.epoch){if(prior&&job)stopWorker(true);steps=0;lastChange=performance.now();}
 else if(next.node!==prior.node||s!==old){
  if(next.parent===prior.node){if(next.moveSeq!==prior.moveSeq)steps++;inherit(old,s);}
  else if(prior.parent===next.node)inherit(old,s);
  else if(next.parentState)inherit(canonical(next.parentState),s);
  lastChange=performance.now();
 }
 if(cache.has(s))stats.cacheHits++;
 if(!api.isBusy())foreground=false;
 show();schedule();timings.push(performance.now()-started);if(timings.length>1024)timings.shift();
}
for(const el of root.querySelectorAll('[data-distance]')){el.onclick=()=>{const panel=document.getElementById('distanceDetail');panel.textContent=el.title;panel.hidden=!panel.hidden&&panel.dataset.kind===el.dataset.distance;panel.dataset.kind=el.dataset.distance;};}
document.addEventListener('cube-logic-state-change',()=>{document.getElementById('distanceDetail').hidden=true;changed();});
document.addEventListener('cube-logic-foreground-solve',()=>{foreground=true;stopWorker(true);show();});
document.addEventListener('cube-logic-language-change',show);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWorker(true);show();}else{lastChange=performance.now();schedule();}});
window.cubeDistance={snapshot:()=>({state:current,node:ctx?.node,entry:current?JSON.parse(JSON.stringify(entry(current))):null,job:job?{...job}:null,scheduled:timer!==null,stats:{...stats},historySize:history.size,cacheSize:cache.size,p95Ms:timings.length?[...timings].sort((a,b)=>a-b)[Math.ceil(timings.length*.95)-1]:0}),history:()=>[...history.values()].map(x=>{const e=cache.get(x.state);return JSON.parse(JSON.stringify(e?{...x,lower:e.lower,values:e.values,direction:direction(x.state,x.parentState)}:x))})};
changed();
})();
