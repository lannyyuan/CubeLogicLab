// Distance-only worker. Reuse the existing verified algorithms; never create history nodes.
const revision=self.location.search||'';
importScripts('../../js/route-tools.js'+revision);
importScripts('lbl.worker.js'+revision);
const lblDistanceHandler=self.onmessage;
importScripts('cfop.worker.js'+revision);
const cfopDistanceHandler=self.onmessage;
importScripts('kociemba.worker.js'+revision);
const send=self.postMessage.bind(self);
let warmed=false;
function teaching(handler,data){
 const original=self.postMessage;let result;
 try{self.postMessage=r=>{result=r};handler({data:{id:data.id,cmd:'solve',payload:data}});}
 finally{self.postMessage=original;}
 if(!result?.ok)throw Error(result?.error||'no result');
 return RouteTools.compact(result).moves;
}
async function evaluateDistance(d){
 const start=performance.now(),budget=d.mode==='idle'?3000:500;let coldMs=0;
 const result=(kind,moves,optimal=false)=>{if(verified(d.facelets,moves))send({id:d.id,type:'result',kind,moves,optimal});};
 let best=Number.isFinite(d.upper)?d.upper:Infinity;
 for(const [kind,handler] of [['lbl',lblDistanceHandler],['cfop',cfopDistanceHandler]]){
  if(!d.kinds.includes(kind))continue;
  try{const m=teaching(handler,d);result(kind,m);best=Math.min(best,m.length);}
  catch(e){send({id:d.id,type:'error',kind,error:String(e.message||e)});}
 }
 if(!d.kinds.includes('short'))return;
 if(!warmed){
  send({id:d.id,type:'warming'});
  const coldStart=performance.now();await ensureAsync();coldMs=performance.now()-coldStart;warmed=true;
  send({id:d.id,type:'warm'});
 }
 // Cold table initialization is explicitly separate from the warm search budget.
 const end=Date.now()+Math.max(0,budget-(performance.now()-start-coldMs));
 let incumbent=null;
 function accept(m){m=normalize(m);if(verified(d.facelets,m)&&(!incumbent||m.length<incumbent.length)){incumbent=m;best=Math.min(best,m.length);result('short',m);}}
 if(d.mode==='idle'&&Date.now()<end){
  const proof=boundedSearch(d.facelets), exact=proof.moves;
  if(exact&&verified(d.facelets,exact)){result('short',exact,true);return;}
  if(proof.status==='EXHAUSTED')send({id:d.id,type:'lower',lower:proof.lower});
 }
 // Existing two-phase engine has an explicit deadline. No five-second baseline fallback in HUD.
 for(const shift of [0,1,2]){
  if(Date.now()>=end||best<=1)break;
  const p=rotatedProblem(d.facelets,shift),cap=Math.min(22,Number.isFinite(best)?Math.max(1,best-1):22);
  try{accept(p.unmap(solveDepth(p.f,cap,end)));}
  catch(e){if(!/timeout|nosolution/.test(String(e)))send({id:d.id,type:'error',kind:'short',error:String(e.message||e)});}
 }
}
self.onmessage=async({data:d})=>{
 try{await evaluateDistance(d);}
 catch(e){send({id:d.id,type:'error',kind:'worker',error:String(e.message||e)});}
 finally{send({id:d.id,type:'done',...backendInfo()});}
};
