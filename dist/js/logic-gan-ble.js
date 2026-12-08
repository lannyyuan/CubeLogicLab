import {connectGanCube} from '../vendor/gan/gan-web-bluetooth.mjs?v=0.6.10';
import {serialDelta} from './gan-lesson-channel.js?v=0.6.10';
import {publishGan} from './lesson-shell.js?v=0.6.10';
import {calibrationEditor} from './gan-calibration.js?v=0.6.10';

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
  $('ganConnect').textContent=describe(...labels[phase]);
  $('ganConnect').toggleAttribute('data-beta',phase==='idle');
  $('ganConnect').setAttribute('aria-label',describe(...labels[phase])+(phase==='idle'?describe(' · Beta',' · 测试版'):''));
  $('ganConnect').style.borderColor=phase==='live'&&!recovery?'#76dfbf':phase==='paused'||recovery?'#f5cb79':'';
  followStatus();
}
const follow=document.createElement('button');follow.type='button';follow.className='ctl';follow.id='ganFollowPhysical';follow.hidden=true;
$('ganConnect').after(follow);
follow.onclick=()=>{if(phase==='live'&&anchorEpoch===api.caseEpoch()&&nodeState(lastNode)===lastState)api.go(lastNode);followStatus()};
// V0.6.8 · one-click sync: return to the physical node, restore the default view, then ask the cube for its state.
// A reported state that differs goes through the existing verified recovery path; nothing is guessed here.
const sync=document.createElement('button');sync.type='button';sync.className='ctl';sync.id='ganSync';sync.hidden=true; // inserted on first connection, so the landing page keeps its five actions
sync.onclick=()=>{
 if(phase!=='live'||recovery){openDialog();return}
 if(anchorEpoch!==api.caseEpoch()||nodeState(lastNode)!==lastState){pause('Experiment changed. Reconnect to sync.','实验状态已变更，请重连同步。');openDialog();return}
 api.go(lastNode);api.resetView?.();readSnapshot();
 status(softwareAnchor?'Connected · software calibrated · live':'Connected · live',softwareAnchor?'已连接 · 软件校准 · 实时同步':'已连接 · 实时同步');
 sync.dataset.done=String(Date.now());followStatus();
};
function followStatus(){
 const preview=phase==='live'&&anchorEpoch===api.caseEpoch()&&api.current()!==lastNode;
 follow.hidden=!preview&&!recovery;
 follow.disabled=!!recovery;
 if(phase!=='idle'&&conn&&!sync.isConnected)follow.after(sync); sync.hidden=phase==='idle'||!conn;sync.disabled=!!recovery;sync.textContent=phase==='live'?describe('⟳ Sync physical cube','⟳ 同步实体魔方'):describe('⟳ Reconnect to sync','⟳ 重新连接同步');sync.title=describe('Show the physical cube state in the default view and re-read it from the cube','回到实体魔方当前状态、恢复默认视角，并向魔方重新读取状态核对');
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

function detail(){
  const el=$('ganDetail');
  el.textContent=conn ? [conn.deviceName,describe(count+(count===1?' move':' moves'),count+' 步'),lastState?'S'+lastNode:'',lastState?describe('54 facelets','54 个色块'):'',softwareAnchor?describe('Software calibration','软件校准'):''].filter(Boolean).join(' · '):'';
  if(batteryLevel===null)el.removeAttribute('title');
  else el.title=describe('Battery: ','电量：')+batteryLevel+'%';
}
function translateDialog(){
  $('ganTitle').textContent=describe('GAN · Bluetooth','GAN · 蓝牙');
  $('ganClose').textContent=describe('Close','关闭');
  $('ganPair').textContent=describe('Pair device','配对设备');
  $('ganDisconnect').textContent=describe('Disconnect','断开连接');
  $('ganHelp').textContent=describe('The first verified GAN state opens a new case. Disconnect other cube apps before pairing.','首次校验成功的 GAN 状态会建立新案例。连接前请断开其他魔方应用。');
  $('ganReconnect').textContent=describe('Reconnect','重新连接');
  $('ganNewCase').textContent=describe('Start a case from the physical cube state','从实体魔方当前状态新建案例');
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
  if(!$('ganDialog').open)$('ganDialog').showModal();
}
function clearTimer(){if(timer){clearTimeout(timer);timer=null}}
function clearRecovery(){
 if(recovery)clearTimeout(recovery.timer);recovery=null;
}
function stopPoll(){clearRecovery();clearInterval(poll);poll=null;reading=false;readGeneration++}
async function readSnapshot(){
 if(!conn||phase!=='live'||reading)return;
 const transport=conn,g=readGeneration;reading=true;
 try{await transport.sendCubeCommand({type:'REQUEST_FACELETS'})}
 catch{/* The bounded recovery timer, not a rejected read, decides when to pause. */}
 finally{if(g===readGeneration)reading=false}
}
function startPoll(){
 if(poll)return;
 // Only while connected. Detect a missed final notification even when no further turn arrives.
 poll=setInterval(()=>{if(phase==='live'&&!recovery&&!editor.mode)readSnapshot()},4000);
}
function stop(messageEn='Disconnected',messageCn='已断开'){
  attempt++;finishMac(null);clearTimer();stopPoll();calibration=null;editor.close();sub?.unsubscribe();sub=null;
  resume=phase==='live'&&lastState?{device:deviceId,epoch:anchorEpoch,node:lastNode}:null;
  const old=conn;conn=null;phase='idle';lastState='';lastNode=null;serial=null;count=0;batteryLevel=null;
  verifiedDevice='';anchorEpoch=null;candidate=null;reconnecting=false;deviceShadow='';softwareAnchor=false;$('ganCaseLimit').hidden=true;
  if(old)Promise.resolve(old.disconnect()).catch(()=>{});
  status(messageEn,messageCn);buttons();detail();
  publishGan('status',{status:'disconnected'});
}
function pause(en,cn){
  clearTimer();stopPoll();phase='paused';status(en,cn);buttons();detail();
  publishGan('status',{status:'paused'});
  if(!document.getElementById('lab').inert)openDialog();
}
function expectedAfter(s,m){const result=[];api.traditional[m].p.forEach((d,i)=>result[d]=s[i]);return result.join('')}
function nodeState(i){const n=api.history()[i];return n?canonical(n.s):null}
function verified(){
  lastState=candidate.facelets;serial=candidate.serial;deviceShadow=candidate.shadow||lastState;softwareAnchor=!!candidate.software;const calibrated=!!candidate.calibrated,restored=!!candidate.restored;candidate=null;phase='live';clearTimer();editor.close();
  verifiedDevice=deviceId;reconnecting=false;anchorEpoch=api.caseEpoch();
  if(deviceId&&validMac(conn?.deviceMAC)){try{localStorage.setItem('cubeLogic.gan.mac.'+deviceId,conn.deviceMAC)}catch{}}
  saveSoft();
  if(restored)status('Connected · software calibration restored (cube unchanged since disconnect)','已连接 · 软件校准已恢复（断开期间魔方未转动）');
  else if(softwareAnchor)status('Connected · user-calibrated software state','已连接 · 用户校准（软件基准）');
  else if(calibrated)status('Connected · calibration verified by device','已连接 · 设备状态校准通过');
  else status('Connected · initial state verified','已连接 · 初始状态校验通过');
  clearRecovery();startPoll();buttons();detail();$('ganDialog').close();
  publishGan('snapshot',{facelets:lastState,serial,status:'live'});
}
function newCase(replacement=null){
  if(!candidate||!conn)return;
  try{
    if(!api.newGanCase(candidate.facelets,replacement)){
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
      verified();
      return;
    }
    if(softwareAnchor){
      candidate=null;
      pause('Software calibration cannot be verified after reconnect. Reset or set the physical state again.','软件校准断线后无法直接验证，请重新校准已复原状态或打乱状态。');
      return;
    }
    pause('Physical state or case changed. You can start a new case from this cube.','实体状态或案例已变更。可从当前实体魔方新建案例。');
    return;
  }
  // a manual disconnect and reconnect of the same, unchanged cube continues the same case at the same node
  const back=resume;resume=null;
  if(back&&back.device===deviceId&&back.epoch===api.caseEpoch()&&nodeState(back.node)===candidate.facelets){lastNode=back.node;api.go(lastNode);verified();return}
  newCase();
}
function dropTransport(){
  clearTimer();stopPoll();sub?.unsubscribe();sub=null;conn=null;
}
function startCalibration(mode){
  if(!conn||calibration||recovery||!['live','paused'].includes(phase))return;
  editor.open(mode);editor.message(describe('Keep the physical cube unchanged while entering colors.','录入期间请勿转动任何一层；可以整体转动观察六面。'));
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
  candidate={facelets:tx.facelets,serial:byte,shadow,software:shadow!==tx.facelets,calibrated:true};
  // A legal device snapshot supplies the move serial; the user's entered stickers supply the true state.
  // If firmware cannot store it, track the reported state separately, rather than accepting it over the user state.
  phase='paused';newCase();
}
// The physical anchor is independent of the selected solution or visible history node.
function applyPhysical(e){
 if(anchorEpoch!==api.caseEpoch()||nodeState(lastNode)!==lastState){pause('Experiment changed. Reconnect to sync.','实验状态已变更，请重连同步。');return false}
 const expected=expectedAfter(lastState,e.move);
 api.go(lastNode);api.move('@'+e.move);
 if(api.state()!==expected){pause('State mismatch. Reconnect to sync.','状态校验失败，请重连同步。');return false}
 deviceShadow=expectedAfter(deviceShadow||lastState,e.move);
 lastState=expected;lastNode=api.current();serial=serialByte(e.serial);count++;if(softwareAnchor)saveSoft();
 status(softwareAnchor?'Connected · software calibrated · live':'Connected · live',softwareAnchor?'已连接 · 软件校准 · 实时同步':'已连接 · 实时同步');
 detail();followStatus();if(!recovery)publishGan('move',{facelets:lastState,move:e.move,serial});return true;
}
function finishRecovery(){
 clearRecovery();status(softwareAnchor?'Connected · software calibrated · live':'Connected · live',softwareAnchor?'已连接 · 软件校准 · 实时同步':'已连接 · 实时同步');buttons();detail();publishGan('snapshot',{facelets:lastState,serial,status:'live'});
}
function recoveryFailed(){
 pause('Move sequence gap: current physical state could not be verified. Reconnect or recalibrate.','转动序列丢失：无法核对实体当前状态，请重连或重新校准。');
}
function startRecovery(){
 if(recovery)return recovery;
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
 while(recovery===tx&&tx.moves.has((serial+1)&255)){
  const k=(serial+1)&255,e=tx.moves.get(k);tx.moves.delete(k);if(!applyPhysical(e))return;
 }
 if(recovery!==tx)return;
 if(tx.snapshot){
  const delta=serialDelta(tx.snapshot.serial,serial);
  if(delta===0&&tx.snapshot.facelets===(softwareAnchor?deviceShadow:lastState)&&!tx.moves.size){finishRecovery();return}
  if(delta>128)tx.snapshot=null;
 }
 if(!tx.snapshot&&!tx.moves.size){finishRecovery();return}
 status('Recovering physical state…','正在自动核对实体状态…');buttons();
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
 if(anchorEpoch!==api.caseEpoch()||nodeState(lastNode)!==lastState){pause('Experiment changed. Reconnect to sync.','实验状态已变更，请重连同步。');return}
 // A full device state is authoritative; do not invent lost turns or overwrite the old tree.
 if(reported===lastState){serial=byte;deviceShadow=reported;api.go(lastNode);finishRecovery();return}
 if(api.isBusy()){
  // Keep latest snapshot, retry only after the current computation, never overwrite it.
  return;
 }
 clearRecovery();candidate={facelets:reported,serial:byte,recovered:true};phase='paused';newCase();
 if(phase==='live')status('Connected · recovered from device snapshot; previous case preserved','已连接 · 已从实体快照恢复，原案例已保留');
}
function onEvent(e){
  if(e.type==='DISCONNECT'){
    dropTransport();calibration=null;editor.close();candidate=null;$('ganCaseLimit').hidden=true;
    pause('Device disconnected. Reconnect to verify the cube state.','设备已断开。请重新连接并核对状态。');
    return;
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
      }else candidate={facelets,serial:byte};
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
  if(phase==='syncing'&&e.type==='FACELETS'){setFirst(e);return}
  if(phase!=='live')return;
  if(e.type==='MOVE'){
    if(!Object.hasOwn(api.traditional,e.move)){pause('Unsupported move. Reconnect to sync.','未知转动指令，请重连同步。');return}
    const nextSerial=serialByte(e.serial);
    if(nextSerial===null){pause('Invalid move serial. Reconnect to sync.','转动序号无效，请重连同步。');return}
    const delta=serialDelta(nextSerial,serial);
    if(delta===0||delta>128)return; // duplicate or delayed event within the serial window
    if(delta===1){
     if(!applyPhysical(e))return;
     if(recovery)drainRecovery();
    }else{
     const tx=startRecovery();tx.moves.set(nextSerial,e);
    }
  }else if(e.type==='FACELETS'){
    const reported=validatedFacelets(e.facelets),byte=serialByte(e.serial);
    if(!reported||byte===null)return;
    const delta=serialDelta(byte,serial);
    if(delta>128)return; // stale snapshot must never pause or overwrite a newer state
    const expected=softwareAnchor?deviceShadow:lastState;
    if(delta===0&&reported===expected&&!recovery)return;
    const tx=startRecovery();
    tx.snapshot={facelets:reported,serial:byte};
    drainRecovery();
    if(recovery===tx&&tx.requested)acceptRecoverySnapshot(reported,byte);
  }else if(e.type==='BATTERY'&&Number.isFinite(e.batteryLevel)){
    batteryLevel=e.batteryLevel;detail();
  }
}
async function pair(resume=false){
  if(phase!==(resume?'paused':'idle'))return;
  const unavailable=unavailability();
  if(unavailable){status(...unavailable);return}
  reconnecting=resume&&!!lastState;editor.close();
  const old=conn;
  dropTransport();
  candidate=null;deviceId='';$('ganCaseLimit').hidden=true;
  phase='connecting';const id=++attempt;buttons();status('Choose a GAN device…','请选择 GAN 设备…');
  if(!resume)publishGan('status',{status:'waiting'});
  try{
    // The old subscription is removed before disconnect, including during an active BLE pause.
    const opening=connectGanCube(async(device,fallback)=>{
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
    });
    if(old)await Promise.resolve(old.disconnect()).catch(()=>{});
    const next=await opening;
    if(id!==attempt){await next.disconnect();return}
    conn=next;phase='syncing';buttons();status('Reading full cube state. Keep cube still.','正在读取完整魔方状态，请保持魔方静止。');
    sub=conn.events$.subscribe({next:e=>{try{onEvent(e)}catch(err){pause('Sync error: '+err.message,'同步错误：'+err.message)}},error:e=>pause('BLE error: '+e.message,'蓝牙错误：'+e.message)});
    timer=setTimeout(()=>{
      try{localStorage.removeItem('cubeLogic.gan.mac.'+deviceId)}catch{}
      if(reconnecting){pause('No valid state received. Check the MAC and reconnect.','未收到合法状态。请核对 MAC 后重连。');return}
      stop('No valid state received. Check hardware MAC and retry.','未收到合法状态，请核对真实 MAC 地址并重试。');
    },8000);
    await conn.sendCubeCommand({type:'REQUEST_FACELETS'});
    if(id===attempt&&conn)await conn.sendCubeCommand({type:'REQUEST_BATTERY'}).catch(()=>{});
  }catch(e){
    if(id!==attempt)return;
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
$('ganCalCancel').onclick=()=>{if(!calibration)editor.close()};
$('ganDialog').addEventListener('cancel',e=>{if(calibration)e.preventDefault()});
$('ganPair').onclick=()=>pair();
$('ganReconnect').onclick=()=>pair(true);
$('ganNewCase').onclick=()=>newCase();
$('ganMac').oninput=checkMac;
$('ganMac').onkeydown=event=>{if(event.key==='Enter'){$('ganMacApply').click();event.preventDefault()}};
$('ganMacApply').onclick=()=>{if(checkMac())finishMac($('ganMac').value.trim().toUpperCase())};
$('ganDialog').addEventListener('close',()=>{finishMac(null);if(!calibration)editor.close()});
$('ganCaseSlot').onchange=()=>{
  const disabled=$('ganCaseSlot').value==='';
  $('ganCaseExport').disabled=disabled;$('ganCaseReplace').disabled=disabled;
};
$('ganCaseExport').onclick=()=>api.exportSlot(+$('ganCaseSlot').value);
$('ganCaseReplace').onclick=()=>newCase(+$('ganCaseSlot').value);
$('ganDisconnect').onclick=()=>stop();
window.addEventListener('pagehide',()=>stop());
document.addEventListener('cube-logic-language-change',translateDialog);
translateDialog();
