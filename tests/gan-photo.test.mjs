import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import M from '../dist/puzzles/cube3/model.js';
import Cube from '../dist/vendor/cube.js';
Object.assign(globalThis,{Cube,CubeModel:M});
const src=p=>fs.readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
const load=code=>import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const {GanGen2ProtocolDriver:Gen2,toKociembaFacelets:decode}=await load(src('vendor/gan/gan-web-bluetooth.mjs')+'\nexport {GanGen2ProtocolDriver,toKociembaFacelets}');
const helper=new URL('../dist/js/gan-photo.mjs',import.meta.url).href;
const {fromPhoto,photoFrame,beginPhoto,pendingPhoto,forgetPhoto,eligible}=await import(helper);
const raw=new Cube().asString(),goal=new Cube().move("R2 B D' F2 R L2 U F' B2 D").asString();
const colors=f=>[...f].map(c=>M.DEFAULT_SCHEME[c]).join('');
const driver=new Gen2();
const db=new Map();
const noop=()=>{};
const realTimeout=setTimeout;
globalThis.setTimeout=(f,t,...a)=>realTimeout(f,[380,600].includes(t)?2:t,...a);
globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
globalThis.document={hidden:false};
function decodeMessage(msg){
 const bits=Array.from(msg.slice(1,14),x=>x.toString(2).padStart(8,'0')).join('');
 let p=0;return decode(...[[8,3],[8,2],[12,4],[12,1]].map(([n,k])=>Array.from({length:n},()=>parseInt(bits.slice(p,p+=k),2))));
}
function transport(){
 const c={driver:new Gen2(),device:{id:'test',name:'GANicS-A',gatt:{connected:true}},deviceName:'GANicS-A',deviceMAC:'11:22:33:44:55:66',
   writes:[],state:raw,serial:250,events$:{subscribe({next}){c.event=next;return {unsubscribe:noop}}},
   async sendCubeCommand({type}){if(type==='REQUEST_FACELETS')c.event({type:'FACELETS',serial:c.serial,facelets:c.state})},
   async sendCommandMessage(msg){c.writes.push(msg);c.state=decodeMessage(msg)},
   async disconnect(){c.device.gatt.connected=false}
 };return c
}
test('native GAN frame: arbitrary states, invalid corner/edge, unsupported model',()=>{
 assert.deepEqual(photoFrame(driver,raw),driver.createCommandMessage({type:'REQUEST_RESET'}));
 const c=new Cube();
 for(let i=0;i<512;i++){
  c.move('URFDLB'[(i*i+7*i+Math.floor(i/5))%6]+['',"'",'2'][i%3]);
  const f=c.asString();assert.equal(decodeMessage(photoFrame(driver,fromPhoto(colors(f)))),f)
 }
 for(const [a,b] of [[4,13],[5,10],[8,9],[10,19]]){
  const input=[...colors(raw)];[input[a],input[b]]=[input[b],input[a]];
  assert.throws(()=>fromPhoto(input.join('')));
 }
 assert.equal(eligible({...transport(),deviceName:'GAN-other'}),false);
});
test('photo write: changed baseline, stale serial, storage failure, mismatch and cancellation never auto-retry',async()=>{
 for(const mode of ['baseline','serial','storage','ignored','cancel','hidden','unchanged']){
   const c=transport();forgetPhoto(c);
   const tx=beginPhoto(c,mode==='unchanged'?raw:goal,noop,noop);c.event=tx.feed;
   await tx.compare();
   if(mode==='baseline')c.state=goal;
   if(mode==='serial')c.serial++;
   if(mode==='storage')localStorage.setItem=noop;
   if(mode==='ignored')c.sendCommandMessage=async bytes=>{c.writes.push(bytes)};
   if(mode==='cancel')tx.abort();
   if(mode==='hidden')document.hidden=true;
   if(mode==='unchanged')await tx.apply();else await assert.rejects(tx.apply());
   await assert.rejects(tx.apply());
   assert.equal(c.writes.length,mode==='ignored'?1:0);
   if(mode==='ignored')assert.equal(pendingPhoto(c).target,goal);
   document.hidden=false;localStorage.setItem=(k,v)=>db.set(k,v);forgetPhoto(c);
 }
});
const until=async f=>{for(let i=0;i<150;i++){if(f())return;await new Promise(ok=>realTimeout(ok,4))}assert.fail('timeout: '+el('ganStatus').textContent)};
const elements=new Map(),make=()=>({append:noop,after:noop,before:noop,removeAttribute:noop,addEventListener:noop,scrollIntoView:noop,querySelectorAll:()=>[],setAttribute:noop,toggleAttribute:noop,style:{},dataset:{},showModal(){this.open=true},close(){this.open=false}});
const el=id=>elements.get(id);
for(const [,id] of src('index.html').matchAll(/ id="([^"]+)"/g))elements.set(id,make());
test('main controller: scan before pairing, approve once, preserve case, track subsequent turns, skip matching write and recover interrupted write',async()=>{
 const c=transport();let cases=0,history=[],current=0,review=colors(goal);
 Object.assign(document,{documentElement:{lang:'zh-CN'},getElementById:el,createElement:make,dispatchEvent:noop,addEventListener:noop});
 el('ganMacForm').hidden=el('lessonFrame').hidden=true;globalThis.isSecureContext=true;
 Object.defineProperty(navigator,'bluetooth',{value:{}});
 globalThis.window=globalThis;globalThis.addEventListener=noop;
 globalThis.openGanSixPhoto=cb=>cb(review,{choices:1});
 globalThis.cubeLogic={
   current:()=>current,caseEpoch:()=>cases,history:()=>history,state:()=>colors(history[current].s),
   traditional:Object.fromEntries([...M.FACES].flatMap(f=>[f,f+"'"]).map(k=>[k,{p:M.applyMoves(Array.from({length:54},(_,i)=>i),k).reduce((out,orig,pos)=>{out[orig]=pos;return out},[])}])),
   move(m){history.push({s:M.applyMoves(history[current].s,m.slice(1))});current++},
   go(n){current=n},refreshView:noop,
   newGanCase(s,slot,recovering){assert.equal(recovering,true);assert.equal(slot,null);assert.equal(s,colors(c.state));history=[{s:[...c.state]}];current=0;cases++;return true}
 };
 const published=[];
 Object.assign(globalThis,{fake:{createGanDebug:()=>new Proxy({},{get:()=>noop}),bindGanMonitor:noop,publishGan:(kind,data)=>published.push({kind,...data}),refreshLesson:noop,serialDelta:(a,b)=>(a-b+256)%256,calibrationEditor:()=>({close:noop}),connectGanCube:async cb=>{c.device.gatt.connected=true;await cb(c.device,false);return c}}});
 const code=src('js/logic-gan-ble.js').replace('./gan-photo.mjs?v=r122',helper).replace(/^import .* from '(?!file:).*';$/gm,'');
 const controller=await load('const {createGanDebug,connectGanCube,bindGanMonitor,publishGan,refreshLesson,serialDelta,calibrationEditor}=globalThis.fake;\n'+code+'\nexport {stop};');
 try{
  el('ganPhoto').onclick();assert.equal(c.writes.length,0);await el('ganPair').onclick();
  await until(()=>!el('ganPhotoApply').hidden);
  assert.equal(cases,0);assert.equal(c.writes.length,0);
  async function approve(){
   el('ganPhotoAgree').checked=true;el('ganPhotoAgree').onchange();await el('ganPhotoApply').onclick();
  }
  await approve();assert.equal(c.state,goal);assert.equal(cases,1);assert.equal(c.writes.length,1);
  assert.equal(published.at(-1).status,'live');
  for(const m of ["F'","U","B","D","L","R","D'","U'"]){
    c.serial=(c.serial+1)&255;c.state=M.applyMoves([...c.state],m).join('');
    c.event({type:'MOVE',move:m,serial:c.serial});assert.equal(cubeLogic.state(),colors(c.state))
  }
  assert.equal(published.at(-1).kind,'move');
  review=colors(c.state);el('ganPhoto').onclick();await until(()=>!el('ganPhotoApply').hidden);
  await approve();assert.equal(c.writes.length,1);assert.equal(cases,1);
  review=colors(raw);el('ganPhoto').onclick();await until(()=>!el('ganPhotoApply').hidden);
  c.sendCommandMessage=async bytes=>{c.writes.push(bytes);c.state=decodeMessage(bytes);c.event({type:'DISCONNECT',reason:'gatt'})};
  await approve();assert.equal(cases,1);assert.equal(c.writes.length,2);assert.ok(pendingPhoto(c));
  c.device.gatt.connected=false;await el('ganReconnect').onclick();await until(()=>!el('ganPhotoApply').hidden);
  await approve();assert.equal(c.writes.length,2);assert.equal(cases,2);assert.equal(pendingPhoto(c),null);
 }finally{controller.stop()}
});
