// One record per pairing. Retries and in-place rechecks stay in that record.
const capacity=30, tail=2000;
let opening;
function open(){
 if(!opening)opening=new Promise((ok,fail)=>{
  const r=indexedDB.open('cubeLogic.gan.history',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('runs',{keyPath:'id'}).createIndex('date','start');
  r.onerror=()=>fail(r.error);
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null};ok(r.result)}
 }).catch(e=>{opening=null;throw e});
 return opening
}
async function access(mode,action){
 const db=await open();
 return new Promise((ok,fail)=>{
  const tx=db.transaction('runs',mode);
  const result=action(tx.objectStore('runs'));
  tx.oncomplete=()=>ok(result?.result);
  tx.onabort=()=>fail(tx.error)
 })
}
export const allRuns=()=>access('readonly',s=>s.index('date').getAll());
export const clearRuns=()=>access('readwrite',s=>s.clear());
function put(run){
 return access('readwrite',store=>{
  store.put(run);
  const keys=store.index('date').getAllKeys();
  keys.onsuccess=()=>keys.result.slice(0,-capacity).forEach(k=>store.delete(k))
 })
}
function environment(){
 const ua=navigator.userAgent;
 const m=ua.match(/Edg\/(\d+)/)||ua.match(/Chrome\/(\d+)/)||ua.match(/Firefox\/(\d+)/)||ua.match(/Version\/(\d+)/);
 return {os:/Windows/.test(ua)?'Windows':/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Other',
 browser:m?m[0].replace('Edg/','Edge/').replace('Version/','Safari/'):'Other',build:'link7'}
}
export function archive(onStatus){
 let run,liveAt=null,timer,dirty=false,retrying=false;
 function persist(){
  clearTimeout(timer);timer=null;
  if(!dirty||!run)return;
  dirty=false;
  const copy={...run,log:run.log.slice()};
  put(copy).then(()=>onStatus(true),()=>{onStatus(false);if(run?.id===copy.id)dirty=true})
 }
 function add(item){
  const {event,at}=item;
  if(event==='attempt'&&(item.mode==='picker'||!run)){
   persist();
   const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');
   run={id,...environment(),start:at,updated:at,mode:item.quiet?'quiet':'normal',last:'attempt',
    total:0,liveMs:0,longestMs:0,firstSyncMs:null,losses:0,failedAttempts:0,retries:0,resumed:0,
    moves:0,lessonMoves:0,renders:0,misses:0,writeErrors:0,battery:null,gen:null,log:[]};
   retrying=false;liveAt=null
  }
  if(!run)return;
  const r=run;
  r.total++;r.updated=at;r.log.push(item);if(r.log.length>tail)r.log.shift();
  if(event==='poll.mode')r.mode='mixed';
  if(event==='stage'&&/^GEN[234]\./.test(item.stage))r.gen=item.stage.slice(0,4);
  if(event==='rx.BATTERY')r.battery=item.battery??null;
  if(event==='rx.MOVE'){r.moves++;if(item.view==='little')r.lessonMoves++}
  if(event==='lesson.rendered')r.renders++;
  if(event==='lesson.no-render')r.misses++;
  if(event==='write-error')r.writeErrors++;
  if(liveAt!==null){
   r.liveMs+=Math.max(0,at-r.lastLive);r.lastLive=at;
   r.longestMs=Math.max(r.longestMs,at-liveAt)
  }
  if(event==='attempt'){
   r.last='attempt';retrying=item.mode==='retry';if(retrying)r.retries++
  }
  if(event==='verified'){
   if(r.firstSyncMs===null)r.firstSyncMs=at-(r.selectedAt??r.start);
   if(retrying)r.resumed++;
   retrying=false;liveAt=r.lastLive=at;r.last='verified'
  }
  if(event==='stage'&&item.stage==='gatt'&&!r.selectedAt)r.selectedAt=at;
  if(event==='loss'){
   if(liveAt!==null)r.losses++;else r.failedAttempts++;
   r.lastReason=item.reason;r.last='loss'
  }
  if(['loss','pause','attempt','stop','manual.disconnect','page.hide'].includes(event)){
   liveAt=null;r.last=event
  }
  dirty=true;
  if(['loss','verified','stop','page.hide','pause','attempt'].includes(event))persist();
  else if(!timer)timer=setTimeout(persist,2500);
  if(event==='stop'||event==='page.hide')run=null
 }
 return {add(item){try{add(item)}catch{onStatus(false)}},persist}
}
