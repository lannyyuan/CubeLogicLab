import {archive} from './gan-history.js?v=1';
// Local, bounded BLE diagnostics. Never store packets, device identifiers, moves,
// facelets, exception messages or URLs. Only numeric counters and fixed event names.
export function createGanDebug(host, describe, state) {
 const key='cubeLogic.gan.debug.v1', limit=600;
 const panel=document.createElement('details');
 panel.id='ganDiagnostics';panel.className='note';
 panel.innerHTML='<summary></summary><div role="status"></div><label style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="ganQuiet" style="width:16px;height:16px;flex:none;margin:0"><span></span></label><div></div><div style="display:flex;gap:8px;margin:8px 0"><button type="button" class="ctl" id="ganExportTrace"></button><button type="button" class="ctl" id="ganClearTrace"></button></div><pre id="ganTimeline" style="max-height:170px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.55 monospace"></pre>';
 host.after(panel);
 const [summary,stats,label,help,buttons,view]=panel.children;
 const [save,clear]=buttons.children,quiet=label.firstChild;
 let log=[],drops=[],dirty=false,renderTimer=0,flushTimer=0,number=0;
 const hint=document.createElement('div'),historyLink=document.createElement('a');
 historyLink.id='ganHistory';historyLink.className='ctl';historyLink.href='gan-history.html';historyLink.target='_blank';historyLink.rel='noopener';
 buttons.style.flexWrap='wrap';buttons.append(historyLink);buttons.after(hint);
 let available=null;
 function storageText(){
   hint.textContent=available===false?describe('Archive unavailable. Export current log now.','持久存储不可用，请及时导出本页记录。'):describe('Last 30 tests in this browser. No uploads.','本浏览器保留最近 30 场测试，不自动上传。')
 }
 const history=archive(ok=>{if(available!==ok){available=ok;storageText()}});
 historyLink.addEventListener('click',()=>history.persist());
 let start=0,rx=0,turn=0,write=0,lastOp='none',moves=0,packets=0,errors=0,waiting=0;
 let other=0,channel;
 const now=()=>Math.round(performance.now());
 const age=t=>t?now()-t:null;
 const stamp=t=>new Date(t).toTimeString().slice(0,8)+'.'+String(t%1000).padStart(3,'0');
 const online=()=>state().phase==='live'||state().connected;
 try{
   const prior=JSON.parse(sessionStorage.getItem(key)||'null');
   if(Array.isArray(prior?.log)&&Array.isArray(prior?.drops)){
     log=prior.log.slice(-limit);drops=prior.drops.slice(-8);
     number=Number(log.at(-1)?.link)||0
   }
 }catch{}
 function serialize(){return JSON.stringify({version:1,log,drops})}
 function flush(){
   clearTimeout(flushTimer);flushTimer=0;
   if(dirty)try{sessionStorage.setItem(key,serialize());dirty=false}catch{}
 }
 function render(){
   renderTimer=0;
   if(!panel.open)return;
   const last=drops.at(-1);
   const reason=last&&({gatt:describe('System GATT','系统 GATT'),cube:describe('Cube','魔方指令'),connect:describe('GATT setup','建连失败'),blocked:describe('Write stalled','写入卡住'),write:describe('Write failed','写入失败'),timeout:describe('Setup timeout','建连超时'),snapshot:describe('No state','初始局面无响应'),stream:describe('Stream stopped','通知停止')})[last.reason];
   const brief=last?describe('Last loss ','上次断开 ')+stamp(last.at)+' · '+(reason||last.reason)+' · '+(last.duration??'—')+' ms · '+describe('last move ','距最后转动 ')+(last.sinceMove??'—')+' ms':'';
   stats.textContent=[describe('Packets ','通知 ')+packets,describe('moves ','转动 ')+moves,describe('errors ','错误 ')+errors].join(' · ')+(brief?'\n'+brief:'');
   stats.style.whiteSpace='pre-line';
   const pinned=view.scrollTop+view.clientHeight>=view.scrollHeight-12;
   view.textContent=log.slice(-60).map(({at,link,event,phase,...rest})=>stamp(at)+' #'+link+' '+event+' '+Object.entries(rest).map(([k,v])=>k+'='+v).join(' ')).join('\n');
   if(pinned)view.scrollTop=view.scrollHeight;
 }
 function mark(event,data={}){
   const item={at:Date.now(),link:number,phase:state().phase,event,...data};
   const frame=document.getElementById('lessonFrame');
   item.view=!frame||frame.hidden?'lab':frame.contentDocument?.body?.dataset.lessonKind==='little'?'little':'lesson';
   history.add(item);
   log.push(item);
   if(log.length>limit)log.shift();
   dirty=true;
   if(!flushTimer)flushTimer=setTimeout(flush,850);
   if(panel.open&&!renderTimer)renderTimer=setTimeout(render,200);
   return item
 }
 function begin(mode){
   number++;start=rx=turn=write=packets=moves=errors=waiting=0;lastOp='none';other=0;
   mark('attempt',{mode,quiet:quiet.checked,hidden:document.hidden});
   channel?.postMessage('check')
 }
 function lost(reason){
   const item=mark('loss',{reason,duration:age(start),sincePacket:age(rx),sinceMove:age(turn),
     sinceWrite:age(write),lastOp,waiting,packets,moves,errors,otherTabs:other,
     hidden:document.hidden,quiet:quiet.checked,...state()});
   drops.push(item);if(drops.length>8)drops.shift();flush()
 }
 function error(stage,e,event='error',fields={}){
   errors++;
   const name=['NetworkError','NotFoundError','NotAllowedError','InvalidStateError','OperationError','SecurityError','AbortError','NotSupportedError','TypeError','TimeoutError'].includes(e?.name)?e.name:'Error';
   const m=String(e?.message||'');
   const category=/in progress|busy/i.test(m)?'busy':/disconnect/i.test(m)?'disconnected':/timed? ?out/i.test(m)?'timeout':/cancel/i.test(m)?'cancelled':/unsupported/i.test(m)?'unsupported':'other';
   mark(event,{...fields,stage,name,category})
 }
 function driver(event,data){
   if(event==='packet'){
     packets++;rx=now();
     if(packets!==1&&packets%25!==0)return;
     data={...data,packets}
   }
   if(event==='write'){write=now();lastOp=data.command;waiting++}
   if(event==='written'||event==='write-error')waiting=Math.max(waiting-1,0);
   const {error:cause,...fields}=data;
   if(cause)error(data.stage||lastOp,cause,event,fields);
   else mark(event,fields)
 }
 function received(e){
   if(e.type==='GYRO')return;
   if(e.type==='MOVE'){turn=now();moves++}
   if(['MOVE','FACELETS','BATTERY','GAP','DISCONNECT','HARDWARE'].includes(e.type))
     mark('rx.'+e.type,{...(Number.isInteger(e.serial)?{serial:e.serial}:{}),...(e.type==='BATTERY'?{battery:e.batteryLevel}:{}),...(e.type==='FACELETS'||e.type==='BATTERY'?{afterWrite:age(write)}:{})})
 }
 function language(){
   summary.textContent=describe('BLE diagnostics · export','蓝牙诊断 · 导出');
   label.lastChild.textContent=describe('Compare without periodic reads','对照测试 · 暂停定时读取');
   help.textContent=describe('Initial sync and gap recovery stay on. A lost final turn may require manual sync. History is stored locally.','保留首次同步和漏步恢复。开启后若漏掉最后一步，请手动同步。历史记录保存在本机。');
   save.textContent=describe('Export tab','导出本页');clear.textContent=describe('Clear tab','清空本页');
   historyLink.textContent=describe('History & comparison','历史与对比');storageText()
 }
 panel.ontoggle=()=>{render();if(panel.open)view.scrollTop=view.scrollHeight};
 quiet.onchange=()=>mark('poll.mode',{quiet:quiet.checked});
 save.onclick=()=>{
   const url=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='gan-debug-'+Date.now()+'.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),3000)
 };
 clear.onclick=()=>{log=[];drops=[];dirty=true;flush();render()};
 // Other updated tabs answer only while using BLE. No device name is broadcast.
 try{
   channel=new BroadcastChannel('cubeLogic.gan.activity.v1');
   channel.onmessage=({data})=>{
     if(data==='check'&&online())channel.postMessage('active');
     if(data==='active'&&state().phase!=='idle')mark('other.active',{responses:++other})
   }
 }catch{}
 window.addEventListener('pagehide',()=>{mark('page.hide');flush()});
 window.addEventListener('pageshow',e=>{if(e.persisted)mark('page.restore')});
 document.addEventListener('visibilitychange',()=>{mark('visibility',{hidden:document.hidden});flush()});
 language();mark('load',{version:7});
 return {mark,begin,driver,received,lost,error,language,live(){start=now();mark('verified');channel?.postMessage('check')},get quiet(){return quiet.checked}}
}
