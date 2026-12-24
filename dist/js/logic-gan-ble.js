import {beginPhoto,eligible as eligiblePhoto,fromPhoto,cube as photoNet,pendingPhoto,forgetPhoto} from './gan-photo.mjs?v=r122';
import {createGanDebug} from './gan-debug.js?v=0.6.12-link7';
import {connectGanCube} from '../vendor/gan/gan-web-bluetooth.mjs?v=0.6.12-link6';
import {serialDelta} from './gan-lesson-channel.js?v=0.6.12-r1';
import {publishGan,bindGanMonitor,refreshLesson} from './lesson-shell.js?v=0.6.12-r2';
import {calibrationEditor} from './gan-calibration.js?v=0.6.12';

const $=id=>document.getElementById(id);
const api=window.cubeLogic;
const colors=window.CubeModel.DEFAULT_SCHEME;
const canonical=s=>[...s].map(c=>colors[c]).join('');
function validatedFacelets(value){
  if(typeof value!=='string'||!/^[URFDLB]{54}$/.test(value))return null;
  const facelets=canonical(value);
  const M=window.CubeModel;
  return M.CENTERS.every((i,face)=>facelets[i]===colors[M.FACES[face]])&&M.validate([...facelets]).ok?facelets:null;
}
const validMac=s=>/^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/i.test(s||'');
// GAN variants report either full counters or their low byte for recovered moves.
const serialByte=value=>Number.isInteger(value)&&value>=0&&value<=65535?value&255:null;
let conn=null,sub=null,phase='idle',deviceId='',lastState='',lastNode=null,serial=null,count=0,timer=null,attempt=0;
let statusText=['Disconnected','已断开'],batteryLevel=null;
let verifiedDevice='', anchorEpoch=null, candidate=null, reconnecting=false, resolveMac=null;
let deviceShadow='',softwareAnchor=false,calibration=null;
let recovery=null,poll=null,reading=false,readGeneration=0;
// V0.6.8 · a software calibration means the cube's own record (shadow) differs from the real state. Keep the pair per
// device, so a manual disconnect or a page reload does not fall back to the cube's own, wrong record.
let resume=null;
const softKey=()=>deviceId?'cubeLogic.gan.soft.'+deviceId:'';
function saveSoft(){const k=softKey();if(!k)return;try{if(softwareAnchor&&lastState&&deviceShadow)localStorage.setItem(k,JSON.stringify({shadow:deviceShadow,state:lastState}));else localStorage.removeItem(k)}catch{}}
function loadSoft(){const k=softKey();if(!k)return null;try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v.shadow==='string'&&typeof v.state==='string'?v:null}catch{return null}}
const editor=calibrationEditor(applyCalibration);
// Share the normal subscription, recovery logic and case tree with the lab.
let photoPlan=null,scanWatch=null;
function photoButtons(){
 const tx=calibration?.photo?calibration:null;
 const held=!!tx||!!photoPlan;
 $('ganPhoto').disabled=!!calibration||!!recovery||!!editor.mode||!['idle','paused','live'].includes(phase);
 $('ganPhoto').textContent=describe('Calibrate from six photos','六面拍照校对');
 $('ganPhotoHint').textContent=describe('i Carry Gen2 · no solve required','初代 i Carry · 无需先复原');
 $('ganPhotoCancel').textContent=describe('Cancel','取消');
 $('ganPhotoCancel').disabled=!!tx?.writing;
 $('ganPhotoReview').hidden=!held;
 $('ganPhotoApply').hidden=$('ganPhotoAck').hidden=!tx?.ready;
 $('ganPhotoApply').disabled=!tx?.ready||!$('ganPhotoAgree').checked;
 if(held){
  $('ganResetState').disabled=$('ganSetState').disabled=true;
  $('ganNewCase').hidden=true;
  $('ganCaseLimit').hidden=true;
 }
 if(tx)$('ganDisconnect').disabled=tx.writing;
 if(photoPlan&&!conn&&phase==='paused')$('ganReconnect').hidden=false;
}
function reviewPhoto(plan,snap){
 const target=plan.target,n=snap?[...target].filter((c,i)=>c!==snap.facelets[i]).length:0;
 $('ganPhotoTarget').innerHTML=photoNet(target,true);
 $('ganPhotoDevice').hidden=!snap;
 $('ganPhotoCaption').textContent=plan.pending?describe('Previous target','上次写入目标'):describe('Photos · white up, green front','照片 · 白顶绿前');
 $('ganPhotoResult').textContent=describe('Keep the cube still. Pair to compare.','请保持实物静止，点击配对或重连以对比。');
 if(!snap)return;
 $('ganPhotoRaw').innerHTML=photoNet(snap.facelets,true,target);
 $('ganRawCaption').textContent=conn.deviceName+' · #'+snap.serial;
 const note=plan.meta&&(plan.meta.uncertain||plan.meta.inferred||plan.meta.choices>1)?
   describe('Check uncertain colors, inferred stickers and orientation. ','请重点核对朝向、低置信格与推断格。 '):'';
 $('ganPhotoResult').textContent=note+(n?describe(n+' of 54 stickers differ. Dots mark differences. The cube record will change.',n+' / 54 格不同，圆点标出差异。确认后将覆盖设备记录。'):describe('All 54 match. No write needed.','54 格一致，无需写入。'))+
   describe(' Previous cases are preserved.',' 原案例保留。');
 $('ganPhotoConsent').textContent=describe('I checked the six faces and have not turned a layer since taking the photos.','已核对实物六面与左图一致，拍照后未转动任何一层。');
 $('ganPhotoApply').textContent=n?describe('Write once and sync','写回 GAN 并同步'):describe('Start live sync','开始实时同步');
}
function endPhoto(){
 const tx=calibration;
 if(tx?.photo){tx.photo.abort();calibration=null}
 photoPlan=null;$('ganPhotoAgree').checked=false;
}
function failPhoto(tx,en,cn){
 if(tx!==calibration)return;
 const uncertain=tx.writing&&!!pendingPhoto(tx.conn);
 endPhoto();candidate=null;retryTarget=null;
 if(uncertain){
   // No stale response or queued command may complete a later attempt.
   const old=conn;attempt++;dropTransport();old.disconnect().catch(()=>{});
 }
 pause(en+(uncertain?' Reconnect to check. No automatic retry.':''),cn+(uncertain?' 请重连核验，不会自动重写。':''));
}
function startPhotoCompare(plan){
 if(!conn||calibration||recovery||!plan)return;
 if(!eligiblePhoto(conn)){
   photoPlan=null;buttons();status('Only original i Carry Gen2 supports photo writes.','六面写回仅支持初代 i Carry Gen2。');return;
 }
 const tx={conn,attempt,plan,writing:false,ready:false,wasLive:phase==='live'};
 const guard=()=>{if(calibration!==tx||conn!==tx.conn||attempt!==tx.attempt)throw Error('Connection changed')};
 stopPoll();clearTimer();candidate=null;retryTarget=null;calibration=tx;phase='calibrating';
 $('ganPhotoAgree').checked=false;
 try{
  tx.photo=beginPhoto(conn,plan.target,guard,tag=>{
    const msg=tag==='writing'?['Writing once…','正在写入一次…']:['Verifying two device snapshots…','正在核对两次设备快照…'];
    status(...msg);$('ganPhotoResult').textContent=describe(...msg)
  });
  reviewPhoto(plan,null);buttons();publishGan('status',{status:'paused'});
  tx.photo.compare().then(snap=>{
    guard();
    if(plan.pending&&snap.facelets!==plan.target){
      failPhoto(tx,'Last write not verified. Take fresh photos.','上次写入与回读不一致，请按当前实物重新拍照。');return;
    }
    tx.preview=snap;tx.ready=true;
    reviewPhoto(plan,snap);buttons();
    status('Confirm the physical colors before continuing.','请核对实物，确认后继续。');
    $('ganPhotoReview').scrollIntoView({block:'nearest'});
  }).catch(e=>failPhoto(tx,'Photo check failed: '+e.message,'照片核对失败：'+e.message));
 }catch(e){failPhoto(tx,'Cannot start photo calibration.','无法开始校对：'+e.message)}
}
function openPhotoScan(){
 if(calibration||recovery||editor.mode||scanWatch)return;
 if(conn&&!eligiblePhoto(conn)){status('Only original i Carry Gen2 is supported.','六面写回仅支持初代 i Carry Gen2。');return}
 const watch=scanWatch={moved:false,device:deviceId};
 window.openGanSixPhoto((state,meta)=>{
   if(scanWatch!==watch)return;
   scanWatch=null;
   if(!state)return;
   if(watch.moved){status('Cube moved. Retake all six photos.','检测到层转动，照片已作废，请重新拍摄。');return}
   try{
     const plan={target:fromPhoto(state),meta,device:watch.device};
     photoPlan=plan;
     if(conn&&['live','paused'].includes(phase)&&!recovery)startPhotoCompare(plan);
     else{reviewPhoto(plan,null);buttons();status('Pair the cube to compare.','照片校验通过，请配对原魔方。')}
   }catch(e){endPhoto();buttons();status('Invalid photo state.','局面未通过校验，请重新拍摄。')}
 });
}
$('ganPhoto').onclick=openPhotoScan;
$('ganPhotoAgree').onchange=photoButtons;
$('ganPhotoApply').onclick=async()=>{
 const tx=calibration;
 if(!tx?.photo||!tx.ready||tx.writing||!$('ganPhotoAgree').checked)return;
 tx.ready=false;tx.writing=true;buttons();
 try{
   const result=await tx.photo.apply();
   if(calibration!==tx||attempt!==tx.attempt||conn!==tx.conn)return;
   const facelets=validatedFacelets(result.facelets);
   if(!facelets||result.facelets!==tx.plan.target)throw Error('Invalid final state');
   conn.driver.lastSerial=result.serial;
   endPhoto();
   candidate={facelets,serial:result.serial,shadow:facelets,calibrated:true,recovered:true};
   if(tx.wasLive&&!softwareAnchor&&anchorEpoch===api.caseEpoch()&&nodeState(lastNode)===facelets&&lastState===facelets){
     showPhysical();verified();
   }else{phase='paused';newCase()}
   if(phase==='live'){
     forgetPhoto(conn);
     record('Photo calibration verified · live','六面照片校对通过 · 已恢复实时同步');
     status('Photo calibration verified · live','六面校对通过 · 实时同步');
   }
 }catch(e){failPhoto(tx,'Photo calibration stopped: '+e.message,'照片校对已停止：'+e.message)}
};
$('ganPhotoCancel').onclick=()=>{
 if(calibration?.writing)return;
 if(calibration?.photo){const tx=calibration;endPhoto();
  if(tx.wasLive&&tx.preview?.serial===serial&&validatedFacelets(tx.preview.facelets)===(softwareAnchor?deviceShadow:lastState)){
    phase='live';startPoll();buttons();publishGan('snapshot',{facelets:lastState,count,serial,status:'live'});
  }else{pause('Cancelled. Reconnect to verify.','校对已取消，请重连核验。');return}
 }else{endPhoto();buttons()}
 status('Cancelled. No write.','已取消，未写入。');
};

const android=()=>/Android/i.test(navigator.userAgent);
function unavailability(){
  if(!isSecureContext)return ['Web Bluetooth unavailable. Use a secure connection (HTTPS or localhost).','当前浏览器不支持 Web Bluetooth。需要安全连接（HTTPS 或 localhost）才能使用蓝牙。'];
  if(navigator.bluetooth)return null;
  if(/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
    return ['Web Bluetooth unavailable in iPhone and iPad browsers. Import photos, or open this page in Bluefy to connect to GAN.','当前浏览器不支持 Web Bluetooth。苹果系统的浏览器不支持网页蓝牙。可以用拍照识别建立状态；想直连 GAN，可在 Bluefy 浏览器中打开本页。'];
  if(android())return ['Web Bluetooth unavailable. Open this page in Chrome for Android.','当前浏览器不支持 Web Bluetooth，请用安卓版 Chrome 打开。'];
  return ['Web Bluetooth unavailable. Open this page in Chrome or Edge.','当前浏览器不支持 Web Bluetooth，请用 Chrome 或 Edge 打开。'];
}
const zh=()=>document.documentElement.lang!=='en';
function describe(en,cn){return zh()?cn:en}
function status(en,cn){statusText=[en,cn];$('ganStatus').textContent=describe(...statusText)}
let lessonDisplay='',shownCount=null,checkResult='';
function syncPanel(){
 const lesson=!$('lessonFrame').hidden;
 const online=!!conn&&conn.device?.gatt?.connected!==false;
 const checking=phase==='syncing'||!!recovery||phase==='calibrating';
 const changed=phase==='paused'&&candidate&&reconnecting;
 const live=phase==='live'&&!recovery;
 const preview=api.current()!==lastNode||api.caseEpoch()!==anchorEpoch;
 const rendered=$('c').dataset.displayed===lastState;
 const pending=lesson?['sent','received'].includes(lessonDisplay):!!$('c').dataset.turning;
 const lag=live&&(lesson&&['missing','mismatch'].includes(lessonDisplay)||!preview&&!rendered);
 const steps=n=>describe('Step '+n,'第 '+n+' 步');
 if(live&&rendered&&!pending&&!lag)shownCount=count;
 $('ganSyncPanel').hidden=false;
 $('ganSyncPanel').querySelectorAll('dt').forEach((el,i)=>el.textContent=describe(
   ['Bluetooth','Moves received','Display'][i],['蓝牙连接','动作接收','画面确认'][i]));
 $('ganDevice').textContent=online?describe('Connected','已连接'):phase==='connecting'?describe('Connecting','连接中'):describe('Disconnected','已断开');
 $('ganReceived').textContent=checking?describe('Checking','核对中'):!live?describe('Paused','已暂停'):
   count?steps(count):describe('Waiting for a turn','等待转动');
 $('ganRendered').textContent=changed?describe('Verify start','待确认'):!live?lastState?describe('Last position','保留末帧'):'—':
   lesson&&lessonDisplay==='virtual'?describe('Virtual','虚拟练习'):preview?describe('Preview','预览中'):
   pending||lag?shownCount===null?describe('Updating','更新中'):steps(shownCount):count?steps(count):describe('Synced','已同步');
 const action=$('ganAction');
 action.hidden=!live||!!editor.mode||(pending&&lesson);
 paintSync();
 action.dataset.action=lag?'refresh':'verify';
 action.textContent=lag?describe('Refresh display','刷新画面'):describe('Check cube','核对实物');
 action.disabled=!lag&&checkResult==='checking';
 $('ganActionHint').textContent=changed?describe('Position changed. Keep the last view or confirm a new start.','局面已变，关闭可保留原画面，确认后从新起点继续。'):
  checking?describe('Checking the position. Scoring paused.','正在核对局面，已暂停判题。'):
  !live?lastState?describe('Scoring paused until the position is verified.','核对起点后继续判题。'):'':pending?describe('Displaying turn…','正在显示转动…'):
  lag?describe('Move recorded. Refresh without counting again.','动作已记录，只需刷新画面。'):
  checkResult==='silent'?describe('No state reply. Check the cube.','未收到局面，请核对实物。'):
  checkResult==='checking'?describe('Reading all 54 stickers…','正在读取 54 格…'):
  checkResult==='confirmed'?describe('Position verified.','实体局面已核对。'):
  describe('Turn not received? Check the physical position.','转了却没反应？可读取实物局面。');
}
$('ganAction').onclick=()=>{
 if(phase!=='live'||recovery)return;
 if($('ganAction').dataset.action==='refresh'){
  debug.mark('display.refresh',{serial});
  api.refreshView();refreshLesson();syncPanel()
 }else sync.click()
};
$('c').addEventListener('cube-settled',()=>{if(phase==='live'&&$('c').dataset.displayed===lastState&&!$('lab').inert)shownCount=count;if($('ganDialog').open)syncPanel();if(phase==='live')followStatus()});
function buttons(){
  $('ganPair').hidden=phase==='paused';
  $('ganPair').disabled=phase!=='idle';
  $('ganReconnect').hidden=phase!=='paused'||!!candidate;
  $('ganNewCase').hidden=phase!=='paused'||!candidate||!reconnecting||!$('ganCaseLimit').hidden;
  $('ganDisconnect').disabled=!conn && !['connecting','paused'].includes(phase);
  const available=!!conn&&!recovery&&['live','paused'].includes(phase);
  $('ganCalActions').hidden=!available&&!calibration;
  $('ganResetState').disabled=$('ganSetState').disabled=!available||!!calibration;
  $('ganCalCancel').disabled=!!calibration;
  $('ganClose').disabled=!!calibration;
  const labels={idle:['Connect GAN','连接 GAN'],connecting:['Connecting…','连接中…'],
    syncing:['Syncing GAN…','同步 GAN…'],calibrating:['Calibrating GAN…','校准 GAN…'],live:['● GAN live','● GAN 实时同步'],paused:['GAN paused','GAN 已暂停']};
  if(phase==='connecting'&&retryTarget)labels.connecting=['Reconnecting '+Math.min(retryTimes.length+1,3)+'/3','连接中 · 重连 '+Math.min(retryTimes.length+1,3)+'/3'];
  $('ganConnect').textContent=describe(...labels[phase]);
  $('ganConnect').toggleAttribute('data-beta',phase==='idle');
  $('ganConnect').setAttribute('aria-label',describe(...labels[phase])+(phase==='idle'?describe(' · Beta',' · 测试版'):''));
  $('ganConnect').style.borderColor=phase==='live'&&!recovery?'#76dfbf':phase==='paused'||recovery?'#f5cb79':'';
  photoButtons();followStatus();syncPanel();
}
const follow=document.createElement('button');follow.type='button';follow.className='ctl';follow.id='ganFollowPhysical';follow.hidden=true;
$('ganConnect').after(follow);
function showPhysical(){
 if(api.current()!==lastNode)api.go(lastNode);
 api.refreshView();
 followStatus();
}
follow.onclick=()=>{if(phase==='live'&&!recovery&&anchorEpoch===api.caseEpoch()&&nodeState(lastNode)===lastState)showPhysical()};
// V0.6.8 · one-click sync: return to the physical node, restore the default view, then ask the cube for its state.
// A reported state that differs goes through the existing verified recovery path; nothing is guessed here.
const sync=document.createElement('button');sync.type='button';sync.className='ctl';sync.id='ganSync';sync.hidden=true; // inserted on first connection, so the landing page keeps its five actions
sync.onclick=()=>{
 if(phase==='paused'&&!candidate&&!editor.mode){pair(true);return}
 if(phase!=='live'||recovery||editor.mode){openDialog();return}
 if(anchorEpoch!==api.caseEpoch()||nodeState(lastNode)!==lastState){
  // A case switch invalidates the old node. Read the current device again.
  pause('Checking current position','正在校对实体局面');
  pair(true);return
 }
 if(checkResult==='silent')endCheck();
 showPhysical();api.resetView?.();
 verifyLesson(true);
 followStatus();
};
const chapterSync=document.createElement('button');
chapterSync.type='button';chapterSync.className='ctl';chapterSync.id='chapterSync';
chapterSync.hidden=true;chapterSync.onclick=()=>sync.click();
$('chapterReset').before(chapterSync);
function paintSync(){
 chapterSync.hidden=sync.hidden;
 chapterSync.disabled=sync.disabled;
 const checking=checkResult==='checking',ok=checkResult==='confirmed';
 const label=recovery?describe('Recovering…','补同步中'):phase!=='live'?describe('Reconnect','重新连接'):
  checking?describe('Checking…','核对中…'):ok?describe('Verified ✓','已核对 ✓'):
  checkResult==='silent'?describe('No reply · Retry','未应答 · 重试'):null;
 sync.textContent=label||describe('⟳ Check cube','⟳ 校对实物');
 chapterSync.textContent=label||describe('⟳ Check','⟳ 校对');
 chapterSync.title=sync.title;
}
let applyingMove=false;
function followStatus(){
 if(applyingMove)return;
 const preview=phase==='live'&&anchorEpoch===api.caseEpoch()&&api.current()!==lastNode;
 document.dispatchEvent(new CustomEvent('gan-position',{detail:{live:phase==='live'||!!recovery,preview:preview||!!recovery,node:lastNode,count,shown:shownCount}}));
 follow.hidden=!preview&&!recovery;
 follow.disabled=!!recovery;
 if(phase!=='idle'&&conn&&!sync.isConnected)follow.after(sync); sync.hidden=phase==='idle'||(!conn&&phase!=='paused');sync.disabled=!!recovery||!['live','paused'].includes(phase);sync.title=describe('Show the physical cube state in the default view and re-read it from the cube','回到实体魔方当前状态、恢复默认视角，并向魔方重新读取状态核对');
 paintSync();
 follow.textContent=recovery?describe('GAN resynchronizing…','GAN 正在补同步…'):describe('Return to physical cube · S'+lastNode,'返回实体魔方 · S'+lastNode);
}
document.addEventListener('cube-logic-state-change',followStatus);
document.addEventListener('cube-logic-before-solve',event=>{
 if(anchorEpoch!==api.caseEpoch())return;
 if(recovery||['paused','calibrating','syncing'].includes(phase)){
  event.preventDefault();openDialog();return;
 }
 if(phase==='live'){
  if(nodeState(lastNode)!==lastState){event.preventDefault();pause('State mismatch. Reconnect to sync.','状态校验失败，请重连同步。');return}
  if(api.current()!==lastNode)api.go(lastNode);
  event.physicalNode=lastNode;
 }
});

// Local to this tab. Keep connection stages, never device IDs, addresses or cube state.
const trace=document.createElement('details'),summary=document.createElement('summary'),report=document.createElement('div');
trace.id='ganTrace';trace.className='note';report.style.whiteSpace='pre-wrap';
trace.append(summary,report);$('ganDetail').after(trace);
const debug=createGanDebug(trace,describe,()=>({phase,battery:batteryLevel,connected:conn?.device?.gatt?.connected??null,steps:count}));
const events=[];
function record(en,cn){
 events.push(new Date().toLocaleTimeString()+' · '+describe(en,cn));
 if(events.length>18)events.shift();
 report.textContent=events.join('\n');
}
function detail(){
  syncPanel();
  const el=$('ganDetail');
  el.textContent=conn ? [conn.deviceName,batteryLevel===null?describe('Battery not reported','电量未上报'):describe('Battery ','电量 ')+batteryLevel+'%',describe(count+(count===1?' move':' moves'),count+' 步'),lastState?'S'+lastNode:'',lastState?describe('54 facelets','54 个色块'):'',softwareAnchor?describe('Software calibration','软件校准'):''].filter(Boolean).join(' · '):'';
  if(batteryLevel===null)el.removeAttribute('title');
  else el.title=describe('Battery: ','电量：')+batteryLevel+'%';
}
function translateDialog(){
  debug.language();
  summary.textContent=describe('Connection history · this tab','连接记录 · 仅本页');
  $('ganTitle').textContent=describe('GAN · Bluetooth','GAN · 蓝牙');
  $('ganClose').textContent=describe('Close','关闭');
  $('ganPair').textContent=describe('Pair device','配对设备');
  $('ganDisconnect').textContent=describe('Disconnect','断开连接');
  $('ganHelp').textContent=describe('The first verified GAN state opens a new case. Disconnect other cube apps before pairing.','首次校验成功的 GAN 状态会建立新案例。连接前请断开其他魔方应用。');
  $('ganReconnect').textContent=describe('Reconnect','重新连接');
  $('ganNewCase').textContent=describe('Confirm new start · create case','确认新起点 · 新建案例');
  $('ganMacLabel').textContent=describe('Hardware MAC address (AA:BB:CC:DD:EE:FF)','魔方硬件 MAC 地址（AA:BB:CC:DD:EE:FF）');
  $('ganMacApply').textContent=describe('Use this address','使用此地址');
  $('ganCaseLabel').textContent=describe('The 12 case slots are full. Export or choose the case to replace.','会话案例已达 12 个。请先导出，或选择要替换的案例。');
  $('ganCaseExport').textContent=describe('Export selected case','导出选中案例');
  $('ganCaseReplace').textContent=describe('Replace selected case','替换选中案例');
  if(!$('ganMacForm').hidden)checkMac();
  $('ganResetState').textContent=describe('Reset State · Solved','校准已复原状态');
  $('ganSetState').textContent=describe('Set State · Scrambled','校准打乱状态');
  $('ganCalHint').textContent=describe('Calibrate state without disconnecting Bluetooth.','实体魔方状态校准 · 保持蓝牙连接');
  $('ganCalResetHint').textContent=describe('Confirm all six physical faces are solved, then keep the cube still. A new sync case preserves the previous experiment.','请确认实体魔方六面已经全部复原，然后保持静止。此操作新建同步案例，不删除原实验。');
  if(editor.mode)editor.render();
  $('ganStatus').textContent=describe(...statusText);
  buttons();
  detail();
}
function checkMac(){
  const value=$('ganMac').value.trim();
  const valid=validMac(value);
  $('ganMac').setAttribute('aria-invalid',String(!!value&&!valid));
  $('ganMacFeedback').textContent=value&&!valid?describe('Enter six pairs of hexadecimal digits separated by colons.','请输入六组十六进制字符，每组两位，以冒号分隔。'):'';
  $('ganMacApply').disabled=!valid;
  return valid;
}
function finishMac(value){
  if(!resolveMac)return;
  const finish=resolveMac;resolveMac=null;$('ganMacForm').hidden=true;finish(value);
}
function openDialog(){
  syncPanel();
  if(!$('ganDialog').open)$('ganDialog').showModal();
}
function clearTimer(){if(timer){clearTimeout(timer);timer=null}}
function clearRecovery(){
 if(recovery)clearTimeout(recovery.timer);recovery=null;
}
let confirmTimer=null,verifyPending=false,manualCheck=false;
function endCheck(){
 clearTimeout(confirmTimer);verifyPending=false;manualCheck=false;checkResult='';syncPanel()
}
function verifiedContact(){
 if(!verifyPending||recovery)return;
 endCheck();
 publishGan('snapshot',{facelets:lastState,serial,count,status:'live'});
 checkResult='confirmed';syncPanel();publishGan('health',{health:'confirmed'});
 debug.mark('lesson.verified',{serial})
}
function verifyLesson(manual=false){
 if(!conn||phase!=='live'||recovery||editor.mode||(verifyPending&&confirmTimer))return;
 if(conn.device?.gatt?.connected===false){lostLink('gatt');return}
 verifyPending=true;manualCheck=manual===true;
 const current=conn;
 debug.mark('lesson.check',{serial});
 checkResult='checking';syncPanel();publishGan('health',{health:'checking'});
 // Require an actual device reply. A cached iframe snapshot is not a hardware check.
 confirmTimer=setTimeout(()=>{
   if(!verifyPending||current!==conn||phase!=='live')return;
   debug.mark('lesson.no-state',{serial});
   checkResult='silent';syncPanel();publishGan('health',{health:'silent'});
   confirmTimer=setTimeout(()=>{confirmTimer=null},3000);
   if(!reading&&current.renewNotifications){
     current.renewNotifications().then(()=>{
       if(current===conn&&phase==='live'&&verifyPending)readSnapshot()
     }).catch(e=>debug.error('renew',e))
   }
 },2400);
 readSnapshot()
}
bindGanMonitor(debug.mark,verifyLesson,result=>{
 lessonDisplay=result;
 if(result==='rendered')shownCount=count;
 syncPanel()
});
function stopPoll(){endCheck();clearRecovery();clearInterval(poll);poll=null;reading=false;readGeneration++}
async function readSnapshot(heartbeat=false){
 if(!conn||phase!=='live'||reading)return;
 const transport=conn,g=readGeneration;reading=true;
 debug.mark('snapshot.request',{recovery:!!recovery,heartbeat});
 try{
   await transport.sendCubeCommand({type:'REQUEST_FACELETS'});
   if(g!==readGeneration)return;
   // A completed write confirms transport, but only a real snapshot verifies colours.
   failures=0;
   if(heartbeat&&missed>=2&&!recovery)await transport.sendCubeCommand({type:'REQUEST_BATTERY'});
 }catch{if(g===readGeneration)failures++}
 finally{if(g===readGeneration)reading=false}
}
let failures=0,blocked=0,missed=0,retryTarget=null,retryTimes=[],lastContact=0;
function probe(){
 if(document.hidden||phase!=='live'||recovery||editor.mode)return;
 debug.mark('probe',{blocked,failures,missed,reading,quiet:debug.quiet,contactAge:Math.round(performance.now()-lastContact)});
 // Quiet notifications alone must never make us disconnect a working GATT link.
 blocked=reading?blocked+1:0;
 if(conn?.device?.gatt?.connected===false){lostLink('gatt');return}
 // A stalled write is not a lost link while valid turn notifications still arrive.
 if((blocked>=3||failures>=3)&&performance.now()-lastContact>=11500){
   lostLink(blocked>=3?'blocked':'write');return
 }
 if(reading||debug.quiet)return;
 missed++;
 if(missed===3){
   status('Checking GAN · turn once to confirm','正在核对 GAN · 请轻转一格确认连接');
   verifyLesson();return
 }
 readSnapshot(missed%2===0);
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){missed=0;probe()}
});
function startPoll(){
 failures=blocked=missed=0;
 if(poll)return;
 // Only while connected. Detect a missed final notification even when no further turn arrives.
 poll=setInterval(probe,4000);
}
function stop(messageEn='Disconnected',messageCn='已断开'){
  debug.mark('stop',{phase,connected:conn?.device?.gatt?.connected??null});
  record(messageEn,messageCn);
  endPhoto();scanWatch=null;
  const pendingDevice=retryTarget?.device;
  retryTarget=null;retryTimes=[];attempt++;finishMac(null);clearTimer();stopPoll();calibration=null;editor.close();sub?.unsubscribe();sub=null;
  if(pendingDevice&&!conn)try{pendingDevice.gatt.disconnect()}catch{}
  // setFirst revalidates device, case epoch and all facelets before resuming.
  resume=verifiedDevice&&lastState?{device:verifiedDevice,epoch:anchorEpoch,node:lastNode}:null;
  const old=conn;conn=null;phase='idle';lastState='';lastNode=null;serial=null;count=0;batteryLevel=null;
  verifiedDevice='';anchorEpoch=null;candidate=null;reconnecting=false;deviceShadow='';softwareAnchor=false;$('ganCaseLimit').hidden=true;
  if(old)Promise.resolve(old.disconnect()).catch(()=>{});
  status(messageEn,messageCn);buttons();detail();
  publishGan('status',{status:'disconnected'});
}
function pause(en,cn){
  debug.mark('pause',{connected:conn?.device?.gatt?.connected??null,hasCandidate:!!candidate,caseChanged:anchorEpoch!==api.caseEpoch(),gap:!!recovery});
  record(en,cn);
  retryTarget=null;clearTimer();stopPoll();phase='paused';status(en,cn);buttons();detail();
  publishGan('status',{status:'paused',link:!conn||conn.device?.gatt?.connected===false?'lost':candidate&&reconnecting?'changed':''});
  if(!document.getElementById('lab').inert)openDialog();
}
function expectedAfter(s,m){const result=[];api.traditional[m].p.forEach((d,i)=>result[d]=s[i]);return result.join('')}
function nodeState(i){const n=api.history()[i];return n?canonical(n.s):null}
function verified(){
  lessonDisplay=checkResult='';shownCount=null;debug.live();
  record('State verified','局面校验通过');lastContact=performance.now();
  lastState=candidate.facelets;serial=candidate.serial;deviceShadow=candidate.shadow||lastState;softwareAnchor=!!candidate.software;const calibrated=!!candidate.calibrated,restored=!!candidate.restored;candidate=null;phase='live';clearTimer();editor.close();
  retryTarget=null;verifiedDevice=deviceId;reconnecting=false;anchorEpoch=api.caseEpoch();
  if(deviceId&&validMac(conn?.deviceMAC)){try{localStorage.setItem('cubeLogic.gan.mac.'+deviceId,conn.deviceMAC)}catch{}}
  saveSoft();
  if(restored)status('Connected · software calibration restored (cube unchanged since disconnect)','已连接 · 软件校准已恢复（断开期间魔方未转动）');
  else if(softwareAnchor)status('Connected · user-calibrated software state','已连接 · 用户校准（软件基准）');
  else if(calibrated)status('Connected · calibration verified by device','已连接 · 设备状态校准通过');
  else status('Connected · initial state verified','已连接 · 初始状态校验通过');
  clearRecovery();startPoll();buttons();detail();$('ganDialog').close();
  publishGan('snapshot',{facelets:lastState,count,serial,status:'live'});
}
// A verified device snapshot is authoritative. Archive the old tree intact,
 // and start at S0 without inventing moves for the disconnected interval.
function adoptPhysical(){
 candidate.recovered=true;
 newCase();
 if(phase!=='live')return;
 const en='Restored from device snapshot. Previous case saved.',cn='已从实体快照恢复，原案例已保留';
 record(en,cn);status(en,cn);
 checkResult='confirmed';syncPanel();
}
function newCase(replacement=null){
  if(!candidate||!conn)return;
  try{
    if(!api.newGanCase(candidate.facelets,replacement,!!candidate.recovered)){
      const select=$('ganCaseSlot');
      select.replaceChildren(new Option(describe('Choose a case','选择案例'),''));
      for(const [i,name] of api.caseNames().entries())select.add(new Option(name,String(i)));
      $('ganCaseLimit').hidden=false;select.onchange();buttons();
      pause('Case limit reached. Export or select a case to replace.','案例已达上限。请导出或选择替换。');
      return;
    }
    $('ganCaseLimit').hidden=true;
    lastNode=api.current();count=0;verified();
  }catch(err){pause('Cannot start GAN case: '+err.message,'无法新建 GAN 案例：'+err.message)}
}
function setFirst(e){
  const initialSerial=serialByte(e.serial);
  const next=validatedFacelets(e.facelets);
  if(initialSerial===null||!next)return;
  if(photoPlan?.device&&photoPlan.device!==deviceId){
    photoPlan=null;pause('Wrong device. Reconnect the original cube.','设备不符，照片已作废，请连接原魔方。');return
  }
  const pending=eligiblePhoto(conn)&&pendingPhoto(conn);
  if(eligiblePhoto(conn)&&(photoPlan||pending)){
    startPhotoCompare(photoPlan||{target:pending.target,pending:true});return
  }
  if(photoPlan){photoPlan=null;pause('Photo write requires i Carry Gen2.','照片写回仅支持初代 i Carry Gen2。');return}
  candidate={facelets:next,serial:initialSerial};
  const soft=loadSoft();
  if(soft){
    if(next!==soft.shadow){
      candidate=null;resume=null;
      pause('The cube was turned or reset while disconnected, and its calibration is software-only, so the real state cannot be verified. Use Set State (or Reset State if the cube is solved).','断开期间魔方被转动或自身记录被重置，当前为软件校准，无法确认实际状态。请重新录入打乱状态；魔方已复原时校准已复原状态，之后重连无需再校准。');
      return;
    }
    candidate={facelets:soft.state,serial:initialSerial,shadow:next,software:true,restored:true};
  }
  if(reconnecting){
    if(candidate.facelets===lastState&&deviceId===verifiedDevice&&anchorEpoch===api.caseEpoch()&&nodeState(lastNode)===lastState){
      showPhysical();verified();
      return;
    }
    if(softwareAnchor){
      candidate=null;
      pause('Software calibration cannot be verified after reconnect. Reset or set the physical state again.','软件校准断线后无法直接验证，请重新校准已复原状态或打乱状态。');
      return;
    }
    adoptPhysical();
    return;
  }
  // a manual disconnect and reconnect of the same, unchanged cube continues the same case at the same node
  const back=resume;resume=null;
  if(back&&back.device===deviceId&&back.epoch===api.caseEpoch()){
    if(nodeState(back.node)===candidate.facelets){
      lastNode=back.node;showPhysical();verified();return
    }
    adoptPhysical();
    return
  }
  newCase();
}
function dropTransport(){
  clearTimer();stopPoll();sub?.unsubscribe();sub=null;conn=null;
}
function startCalibration(mode){
  if(!conn||calibration||recovery||!['live','paused'].includes(phase))return;
  editor.open(mode);buttons();editor.message(describe('Keep the physical cube unchanged while entering colors.','录入期间请勿转动任何一层；可以整体转动观察六面。'));
}
function calibrationFailure(en,cn){
  clearTimer();calibration=null;candidate=null;editor.block(describe(en,cn));pause(en,cn);
}
async function applyCalibration(mode,facelets){
  if(!conn||calibration||recovery||!['live','paused'].includes(phase))return;
  const tx={conn,attempt,mode,facelets,requested:false};
  stopPoll();calibration=tx;candidate=null;$('ganCaseLimit').hidden=true;phase='calibrating';buttons();
  editor.block(describe('Reading a fresh device baseline…','正在读取新的设备同步基准…'));
  status('Calibrating · keep cube still','校准中 · 保持魔方静止');publishGan('status',{status:'paused'});
  // Never write a reset command for arbitrary scrambled input.
  timer=setTimeout(()=>{if(calibration===tx)calibrationFailure('Calibration timed out. No case was changed. Try again.','校准超时，未修改案例。请重新校准。')},8000);
  try{
    if(mode==='reset'){
      try{await tx.conn.sendCubeCommand({type:'REQUEST_RESET'})}
      catch{tx.resetUnsupported=true}
    }
    if(calibration!==tx||conn!==tx.conn||attempt!==tx.attempt)return;
    tx.requested=true;
    await tx.conn.sendCubeCommand({type:'REQUEST_FACELETS'});
  }catch(err){if(calibration===tx)calibrationFailure('Calibration failed: '+err.message,'校准失败：'+err.message)}
}
function acceptCalibration(e){
  const tx=calibration;
  if(!tx||!tx.requested)return;
  const shadow=validatedFacelets(e.facelets),byte=serialByte(e.serial);
  if(!shadow||byte===null)return;
  clearTimer();calibration=null;editor.close();
  if(tx.mode==='reset'&&shadow===tx.facelets)forgetPhoto(conn);
  candidate={facelets:tx.facelets,serial:byte,shadow,software:shadow!==tx.facelets,calibrated:true};
  // A legal device snapshot supplies the move serial; the user's entered stickers supply the true state.
  // If firmware cannot store it, track the reported state separately, rather than accepting it over the user state.
  phase='paused';newCase();
}
// The physical anchor is independent of the selected solution or visible history node.
function applyPhysical(e){
 if(anchorEpoch!==api.caseEpoch()||nodeState(lastNode)!==lastState){pause('Experiment changed. Reconnect to sync.','实验状态已变更，请重连同步。');return false}
 const expected=expectedAfter(lastState,e.move);
 applyingMove=true;
 try{if(api.current()!==lastNode)api.go(lastNode);api.move('@'+e.move,true)}finally{applyingMove=false}
 if(api.state()!==expected){pause('State mismatch. Reconnect to sync.','状态校验失败，请重连同步。');return false}
 deviceShadow=expectedAfter(deviceShadow||lastState,e.move);
 lastState=expected;lastNode=api.current();serial=serialByte(e.serial);count++;if(softwareAnchor)saveSoft();
 status(softwareAnchor?'Connected · software calibrated · live':'Connected · live',softwareAnchor?'已连接 · 软件校准 · 实时同步':'已连接 · 实时同步');
 if($('c').dataset.displayed===lastState)shownCount=count;
 detail();followStatus();if(!recovery)publishGan('move',{facelets:lastState,count,move:e.move,serial});
 return true;
}
function finishRecovery(){
 debug.mark('gap.resolved');
 clearRecovery();status(softwareAnchor?'Connected · software calibrated · live':'Connected · live',softwareAnchor?'已连接 · 软件校准 · 实时同步':'已连接 · 实时同步');buttons();detail();publishGan('snapshot',{facelets:lastState,count,serial,status:'live'});
}
function recoveryFailed(){
 pause('Move sequence gap: current physical state could not be verified. Reconnect or recalibrate.','转动序列丢失：无法核对实体当前状态，请重连或重新校准。');
}
function startRecovery(){
 if(recovery)return recovery;
 endCheck();
 debug.mark('gap.start',{serial});
 const tx={moves:new Map(),snapshot:null,requested:false,timer:null,deadline:Date.now()+5200};
 recovery=tx;status('Recovering physical state…','正在自动核对实体状态…');buttons();publishGan('status',{status:'paused'});
 // Give the vendor's history recovery a chance to deliver the missing turns first.
 function retry(){
  if(recovery!==tx)return;
  if(Date.now()>=tx.deadline){recoveryFailed();return}
  tx.requested=true;tx.timer=setTimeout(retry,750);readSnapshot();
 }
 tx.timer=setTimeout(retry,700);
 return tx;
}
function drainRecovery(){
 const tx=recovery;if(!tx)return;
 // Validate the complete contiguous run before committing any buffered move.
 // A partial history reply must never move the held position during a gap.
 const ahead=Math.max(0,...[...tx.moves.keys()].map(k=>serialDelta(k,serial)));
 const span=tx.snapshot?serialDelta(tx.snapshot.serial,serial):ahead;
 if(span!==ahead)return;
 let predicted=softwareAnchor?deviceShadow:lastState;
 const run=[];
 for(let i=1;i<=span;i++){
  const e=tx.moves.get((serial+i)&255);
  if(!e)return;
  predicted=expectedAfter(predicted,e.move);run.push(e)
 }
 if(tx.snapshot&&tx.snapshot.facelets!==predicted)return;
 for(const e of run)if(!applyPhysical(e))return;
 finishRecovery()
}
function acceptRecoverySnapshot(reported,byte){
 const tx=recovery;
 if(!tx||!tx.requested)return;
 const delta=serialDelta(byte,serial);
 if(delta>128)return; // late snapshot, not a new anchor
 // A snapshot must include every ahead move already observed.
 if([...tx.moves.keys()].some(k=>serialDelta(k,byte)>0&&serialDelta(k,byte)<128))return;
 if(softwareAnchor){
  pause('Missing moves cannot be recovered safely from a software-only calibration. Recalibrate.','软件校准基准下缺失转动无法安全恢复，请重新校准。');return;
 }
 if(reported===lastState&&anchorEpoch===api.caseEpoch()&&nodeState(lastNode)===lastState){
  serial=byte;deviceShadow=reported;showPhysical();finishRecovery();return
 }
 clearRecovery();candidate={facelets:reported,serial:byte};
 adoptPhysical();
}
const reasons={
 gatt:['System reported GATT disconnection','系统报告 GATT 已断开'],
 cube:['Cube sent disconnect command','魔方发来断开指令'],
 blocked:['App recovery · write stalled','程序恢复 · 写入卡住且无回包'],
 write:['App recovery · repeated write failures','程序恢复 · 连续写入失败'],
 connect:['GATT setup failed','GATT 建连失败'],
 timeout:['GATT setup timed out','GATT 建连超时'],
 snapshot:['No initial state after repeated requests','多次请求仍未收到初始局面'],
 stream:['Notification stream stopped','通知通道停止']
};
function lostLink(reason='stream'){
 debug.lost(reason);
 if(calibration?.photo){endPhoto();retryTarget=null}
 if(scanWatch)retryTarget=null;
 const why=reasons[reason]||reasons.stream;
 const power=batteryLevel===null?describe('Battery not reported','电量未上报'):describe('Last battery ','最近电量 ')+batteryLevel+'%';
 if(phase==='live'||phase==='syncing')record(why[0]+' · '+power,why[1]+' · '+power);
 else record(...why);
 const old=conn,device=old?.device;
 if(phase==='live'&&!editor.mode&&!scanWatch&&device?.gatt&&device.id===verifiedDevice&&validMac(old.deviceMAC)){
   retryTarget={device,mac:old.deviceMAC};
 }
 const id=++attempt;
 dropTransport();calibration=null;editor.close();candidate=null;$('ganCaseLimit').hidden=true;
 const link=(device||retryTarget?.device)?.gatt;
 // For a protocol disconnect the driver owns teardown; a system disconnect has already ended it.
 if(reason!=='cube'&&reason!=='gatt'&&link&&(link.connected!==false||reason==='timeout')){
   try{link.disconnect()}catch{}
 }
 retryTimes=retryTimes.filter(t=>Date.now()-t<60000);
 if(!retryTarget||retryTimes.length>=3){
   pause(why[0]+'. Reconnect to verify the cube state.',why[1]+'。请重新连接并核对状态。');
   return;
 }
 const n=retryTimes.length+1;
 phase='connecting';buttons();detail();
 status('GAN reconnecting '+n+'/3','GAN 自动重连 '+n+'/3');
 record(...statusText);
 debug.mark('retry.scheduled',{try:n,ms:1000*2**(n-1)});
 publishGan('status',{status:'waiting',link:'retry'});
 timer=setTimeout(()=>{
   if(id!==attempt)return;
   retryTimes.push(Date.now());
   pair(true,retryTarget);
 },1000*2**(n-1));
}
function contact(){
 lastContact=performance.now();
 if(missed>=3&&!recovery)status('Connected · live','已连接 · 实时同步');
 failures=missed=0;
}
function onEvent(e){
  debug.received(e);
  if(e.type==='MOVE'||e.type==='GAP'){
    if(scanWatch)scanWatch.moved=true;
    if(photoPlan&&!calibration){photoPlan=null;buttons();status('Movement detected. Retake photos.','检测到转动，请重新拍照。')}
  }
  if(calibration?.photo&&e.type!=='DISCONNECT'){
    if(e.type==='FACELETS')calibration.photo.feed(e);
    if(e.type==='MOVE'||e.type==='GAP')failPhoto(calibration,'Movement detected. Retake photos.','检测到转动，照片已作废，请重新拍摄。');
    return;
  }
  if(e.type==='DISCONNECT'){lostLink(e.reason||'gatt');return}
  if(e.type==='GAP'&&phase==='live'&&!editor.mode){
    record('Move buffer gap · checking state','转动缺失 · 保持连接并核对局面');
    startRecovery();return
  }
  if(phase==='calibrating'){
    if(e.type==='MOVE'){calibrationFailure('Cube moved during calibration. Keep still and restart.','校准时魔方发生转动，请保持静止后重新校准。');return}
    if(e.type==='FACELETS')acceptCalibration(e);
    return;
  }
  if(editor.mode&&e.type==='MOVE'&&serialByte(e.serial)!==serial){
    editor.block(describe('Cube moved during entry. Cancel and enter the current state again.','录入期间发生层转动，请取消并重新录入当前状态。'));
  }
  if(phase==='paused'&&candidate&&e.type==='FACELETS'){
    const facelets=validatedFacelets(e.facelets), byte=serialByte(e.serial);
    if(facelets&&byte!==null){
      if(candidate.calibrated){
        if(byte===candidate.serial&&facelets===candidate.shadow)return;
        candidate=null;$('ganCaseLimit').hidden=true;pause('Device changed while awaiting a case slot. Calibrate again.','等待案例位置时设备状态变化，请重新校准。');
      }else if(serialDelta(byte,candidate.serial)<=128)candidate={...candidate,facelets,serial:byte};
    }
    return;
  }
  if(phase==='paused'&&candidate&&e.type==='MOVE'){
    const byte=serialByte(e.serial);
    if(byte!==null&&serialDelta(byte,candidate.serial)===1&&Object.hasOwn(api.traditional,e.move))
      candidate={...candidate,facelets:expectedAfter(candidate.facelets,e.move),shadow:candidate.shadow?expectedAfter(candidate.shadow,e.move):undefined,serial:byte};
    else if(byte===null||serialDelta(byte,candidate.serial)!==0){
      candidate=null;$('ganCaseLimit').hidden=true;
      pause('Physical state needs verification. Reconnect.','实体状态需要核对，请重新连接。');
    }
    return;
  }
  if(e.type==='BATTERY'&&['syncing','live'].includes(phase)&&Number.isInteger(e.batteryLevel)&&e.batteryLevel>=0&&e.batteryLevel<=100){
    if(phase==='live')contact();
    if(batteryLevel!==e.batteryLevel){
      batteryLevel=e.batteryLevel;
      record('Battery reported '+batteryLevel+'%','魔方上报电量 '+batteryLevel+'%');
      detail();
    }
    return
  }
  if(phase==='syncing'&&e.type==='FACELETS'){setFirst(e);return}
  if(phase!=='live')return;
  if(e.type==='MOVE'){
    if(!Object.hasOwn(api.traditional,e.move)){pause('Unsupported move. Reconnect to sync.','未知转动指令，请重连同步。');return}
    const nextSerial=serialByte(e.serial);
    if(nextSerial===null){pause('Invalid move serial. Reconnect to sync.','转动序号无效，请重连同步。');return}
    contact();
    const delta=serialDelta(nextSerial,serial);
    if(delta===0||delta>128)return; // duplicate or delayed event within the serial window
    if(delta===1&&!recovery){
     if(!applyPhysical(e))return;
     endCheck();
    }else{
     const tx=startRecovery();if(!tx.moves.has(nextSerial))tx.moves.set(nextSerial,e);drainRecovery();
    }
  }else if(e.type==='FACELETS'){
    const reported=validatedFacelets(e.facelets),byte=serialByte(e.serial);
    if(!reported||byte===null){debug.mark('snapshot.invalid');return}
    const delta=serialDelta(byte,serial);
    contact();
    if(delta>128)return; // stale snapshot must never pause or overwrite a newer state
    const expected=softwareAnchor?deviceShadow:lastState;
    if(delta===0&&reported===expected&&!recovery){verifiedContact();return}
    // A manual check has already requested a fresh full read. Automatic
    // gap recovery still allows the vendor to supply missing moves first.
    const requested=manualCheck&&!recovery;
    const tx=startRecovery();
    if(requested)tx.requested=true;
    tx.snapshot={facelets:reported,serial:byte};
    drainRecovery();
    if(recovery===tx&&tx.requested)acceptRecoverySnapshot(reported,byte);
  }
}
async function pair(resume=false,target=null){
  if(phase!==(target?'connecting':resume?'paused':'idle'))return;
  if(!target){retryTimes=[];retryTarget=null}
  const unavailable=unavailability();
  if(unavailable){if(target)pause(...unavailable);else status(...unavailable);return}
  reconnecting=resume&&!!lastState;editor.close();
  const old=conn;
  // A paused lesson or changed case is not a disconnected radio.
  const reuse=resume&&!target&&old?.device?.gatt?.connected===true;
  if(reuse)record('Bluetooth still connected · verifying state','蓝牙仍连接 · 重新核对局面');
  else if(!target)record('Opening picker','打开设备选择器');
  dropTransport();
  candidate=null;deviceId='';$('ganCaseLimit').hidden=true;
  phase='connecting';const id=++attempt;debug.begin(reuse?'reuse':target?'retry':'picker');buttons();if(!target&&!reuse)status('Choose a GAN device…','请选择 GAN 设备…');
  if(!resume)publishGan('status',{status:'waiting'});
  try{
    // The old subscription is removed before disconnect, including during an active BLE pause.
    // A successful connect must leave a full discovery window. Bound the whole
    // attempt as well, even if the adapter keeps starting new operations.
    let started=0;
    const deadline=(stage='gatt')=>{
      if(!started)started=performance.now();
      clearTimer();
      const ms=Math.min(stage==='services'?16000:12000,36000-(performance.now()-started));
      timer=setTimeout(()=>{
        if(id!==attempt)return;
        debug.mark('stage.timeout',{stage});lostLink('timeout')
      },Math.max(0,ms))
    };
    if(target)deadline();
    // Start the chooser on the click, but finish closing the old GATT session before opening another.
    const closing=old&&!reuse?Promise.resolve(old.disconnect()).catch(()=>{}):null;
    if(reuse)deviceId=old.device.id;
    let selectedDevice;
    const opening=reuse?old:connectGanCube(async(device,fallback)=>{
      if(closing)await closing;
      if(id!==attempt)throw Error('Cancelled');
      if(target){
        if(device!==target.device)throw Error('Unexpected device');
        deviceId=device.id;return target.mac;
      }
      deviceId=device.id;let stored=null;try{stored=localStorage.getItem('cubeLogic.gan.mac.'+device.id)}catch{}
      if(!fallback&&validMac(stored))return stored;
      if(!fallback)return null;
      if(android()){
        $('ganMac').value=stored||'';$('ganMacForm').hidden=false;checkMac();$('ganMac').focus();
        return new Promise(resolve=>{resolveMac=resolve});
      }
      const value=prompt(describe('Enter the cube hardware MAC address in AA:BB:CC:DD:EE:FF format.','输入魔方硬件 MAC 地址，格式为 AA:BB:CC:DD:EE:FF。'),stored||'');
      if(!value)return null;
      if(!validMac(value.trim()))throw Error(describe('Invalid MAC address format','MAC 地址格式无效'));
      return value.trim().toUpperCase();
    },target?.device,()=>id===attempt,(device,mac)=>{
      if(id!==attempt)return;
      // Start the deadline only after permission and MAC entry. Never time out the picker.
      selectedDevice=device;
      if(validMac(mac))retryTarget={device,mac};
      record('Device selected · opening GATT','设备已选择 · 正在建立 GATT 连接');
      status('Connecting to GAN…','正在连接所选 GAN…');
      deadline();
    },(event,data)=>{
      if(id!==attempt&&conn?.device!==selectedDevice)return;
      debug.driver(event,data);
      if(event!=='stage'||phase!=='connecting'||id!==attempt)return;
      const names={gatt:['Connecting Bluetooth','建立蓝牙连接'],services:['Discovering services','查找蓝牙服务'],notifications:['Starting notifications','订阅转动通知']};
      const stage=names[data.stage]||(data.stage.startsWith('GEN')?['Opening data channel','打开数据通道']:null);
      if(stage){
        deadline(data.stage);
        const prefix=target?Math.max(1,retryTimes.length)+'/3 · ':'';
        status(prefix+stage[0]+'…',prefix+stage[1]+'…');
        if(target)$('ganConnect').textContent=describe('Retry ','重连 ')+prefix+describe(...stage);
      }
    });
    const next=reuse?old:await opening;
    if(id!==attempt){
      // The same BluetoothDevice may already belong to a newer attempt.
      if(!next.device||phase==='idle'&&!conn)await next.disconnect();
      return;
    }
    clearTimer();
    if(next.device?.gatt&&validMac(next.deviceMAC))retryTarget={device:next.device,mac:next.deviceMAC};
    if(!reuse){batteryLevel=null;record('Notifications enabled','已订阅转动通知')}
    conn=next;phase='syncing';buttons();status('Reading full cube state. Keep cube still.','正在读取完整魔方状态，请保持魔方静止。');
    const current=()=>id===attempt&&conn===next;
    sub=conn.events$.subscribe({
      next:e=>{if(current())try{onEvent(e)}catch(err){pause('Sync error: '+err.message,'同步错误：'+err.message)}},
      error:()=>{if(current())lostLink()},
      complete:()=>{if(current())lostLink()}
    });
    if(!current())return;
    // Notification setup can complete before the cube will answer. Retry the
    // read in place without re-opening the picker or deleting a known good MAC.
    let requests=0,inFlight=false,powerRequested=false;
    const request=async()=>{
      if(!current()||phase!=='syncing')return;
      if(requests===4){lostLink('snapshot');return}
      requests++;
      debug.mark('initial.read',{try:requests,inFlight});
      timer=setTimeout(request,2000);
      if(inFlight)return;
      inFlight=true;
      try{
        await next.sendCubeCommand({type:'REQUEST_FACELETS'});
        if(current()&&!powerRequested&&['live','syncing'].includes(phase)){
          powerRequested=true;
          await next.sendCubeCommand({type:'REQUEST_BATTERY'}).catch(()=>{});
        }
      }catch{
        if(current()&&phase==='syncing')record('State read failed · retrying','局面读取失败 · 正在重试');
      }finally{inFlight=false}
    };
    await request();
  }catch(e){
    if(id!==attempt)return;
    debug.error('open',e);
    if(retryTarget&&(target||['NetworkError','InvalidStateError','OperationError'].includes(e.name))){
      if(phase==='connecting'||phase==='syncing')lostLink('connect');
      return
    }
    if(reconnecting)pause('Connection failed: '+e.message,'连接失败：'+e.message);
    else stop('Connection failed: '+e.message,'连接失败：'+e.message);
  }
}
$('ganConnect').onclick=event=>{event.preventDefault();openDialog()};
$('ganConnect').onkeydown=event=>{
  if(event.key!==' '||event.repeat)return;
  event.preventDefault();openDialog();
};
$('ganClose').onclick=()=>{if(!calibration)$('ganDialog').close()};
$('ganResetState').onclick=()=>startCalibration('reset');
$('ganSetState').onclick=()=>startCalibration('manual');
$('ganCalCancel').onclick=()=>{if(!calibration){editor.close();buttons()}};
$('ganDialog').addEventListener('cancel',e=>{if(calibration)e.preventDefault()});
$('ganPair').onclick=()=>pair();
$('ganReconnect').onclick=()=>pair(true);
$('ganNewCase').onclick=()=>{
 const recovered=candidate?.recovered;newCase();
 if(recovered&&phase==='live')status('Connected · recovered from device snapshot; previous case preserved','已连接 · 已从实体快照恢复，原案例已保留');
};
$('ganMac').oninput=checkMac;
$('ganMac').onkeydown=event=>{if(event.key==='Enter'){$('ganMacApply').click();event.preventDefault()}};
$('ganMacApply').onclick=()=>{if(checkMac())finishMac($('ganMac').value.trim().toUpperCase())};
$('ganDialog').addEventListener('close',()=>{finishMac(null);if(!calibration){endPhoto();editor.close();buttons()}});
$('ganCaseSlot').onchange=()=>{
  const disabled=$('ganCaseSlot').value==='';
  $('ganCaseExport').disabled=disabled;$('ganCaseReplace').disabled=disabled;
};
$('ganCaseExport').onclick=()=>api.exportSlot(+$('ganCaseSlot').value);
$('ganCaseReplace').onclick=()=>newCase(+$('ganCaseSlot').value);
$('ganDisconnect').onclick=()=>{debug.mark('manual.disconnect');record('Manual disconnect','手动断开');stop()};
window.addEventListener('pagehide',()=>stop());
document.addEventListener('cube-logic-language-change',translateDialog);
translateDialog();
