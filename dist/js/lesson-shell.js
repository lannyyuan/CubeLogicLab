import { readGanMessage, sendGanMessage } from './gan-lesson-channel.js?v=0.6.12-r1';

const lab = document.getElementById('lab');
const learn = document.getElementById('learn');
const frame = document.getElementById('lessonFrame');
let ready = false;
let status = 'disconnected';
let latest = null;
let labScroll = 0;
let pendingPlan = null;
let link='',delivery=0,ackTimer=null;
let trace=()=>{},verify=()=>{},display=()=>{};
let opener=learn;
export function refreshLesson(){
 if(ready&&!frame.hidden&&latest&&status==='live')current()
}
export function bindGanMonitor(mark,request,report){trace=mark;verify=request;display=report}
function deliver(type,payload,retry=0){
  const id=++delivery;
  clearTimeout(ackTimer);
  sendGanMessage(frame.contentWindow,type,{...payload,caseId:latest?.caseId,delivery:id});
  if(frame.hidden||status!=='live'||type==='status')return;
  display('sent');
  trace('lesson.send',{delivery:id,serial:payload.serial,retry});
  // If the last move is lost there may never be a following move to reveal the gap.
  ackTimer=setTimeout(()=>{
    if(id!==delivery||frame.hidden||status!=='live'||!latest)return;
    display('missing');
    trace('lesson.no-render',{delivery:id,serial:latest.serial});
    if(retry<2)deliver('snapshot',{...latest,status},retry+1);
    else publishGan('health',{health:'lag'})
  },550);
}
function current(){
  if(!ready||frame.hidden)return;
  if(latest)deliver('snapshot',{...latest,status,link});
  else deliver('status',{status,link})
}

export function publishGan(type, payload) {
  if(type==='health'){
    if(ready&&!frame.hidden)sendGanMessage(frame.contentWindow,type,payload);
    return
  }
  link=payload.link||'';
  if (type === 'status') {
    status = payload.status;
    if (status !== 'paused'&&link!=='retry') latest = null;
  } else {
    status = 'live';
    latest = { caseId:window.cubeLogic.caseEpoch(),facelets: payload.facelets, serial: payload.serial, count: payload.count };
  }
  if (ready&&!frame.hidden) deliver(type,payload);
}

function caseSummary() {
  sendGanMessage(frame.contentWindow, 'case-summary', {name:window.cubeLogic.activeCaseName()});
}
function openFrame(chapter=false) {
  if (frame.hidden){
    labScroll=window.scrollY;
    opener=document.activeElement?.closest('button,a')|| (chapter?beginner:learn);
    window.dispatchEvent(new Event('lab-hide'));
  }
  if (!frame.hasAttribute('src')) frame.src = learn.href+(chapter?'#0.1':'');
  else if(ready){
    const here=frame.contentWindow.location;
    if(chapter&&!here.hash.startsWith('#0.'))here.hash='0.1';
    if(!chapter&&here.hash.startsWith('#0.'))here.hash='1.2';
  }
  lab.inert = true;
  document.body.classList.add('lesson-open');
  frame.hidden = false;
  frame.focus();
  if (ready) {caseSummary();frame.contentWindow.dispatchEvent(new Event('lab-show'));current();}
}
const beginner=document.createElement('a');
beginner.id='littleStart';beginner.className='ctl';beginner.href=learn.href+'#0.1';
beginner.dataset.i18nIgnore='';
learn.before(beginner);
beginner.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openFrame(true)};
if(new URLSearchParams(location.search).get('chapter')==='0')window.addEventListener('load',()=>openFrame(true),{once:true});
function openPlan(plan) {
  openFrame();
  pendingPlan = plan;
  if (ready) {
    sendGanMessage(frame.contentWindow, 'plan', pendingPlan);
    pendingPlan = null;
  }
}
function solutionStatus(status, reason = '') {
  if (ready) sendGanMessage(frame.contentWindow, 'solution-status', {status, reason});
}
document.addEventListener('cube-logic-open-plan', event => openPlan(event.detail));
learn.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if(!window.cubeLogic.openCurrentLesson())openFrame();
});

window.addEventListener('message', event => {
  const data = readGanMessage(event, frame.contentWindow);
  if (data?.type === 'ready') {
    ready = true;
    caseSummary();
    current();
    if (pendingPlan) {
      sendGanMessage(frame.contentWindow, 'plan', pendingPlan);
      pendingPlan = null;
    }
  } else if(data?.type==='lesson-ack'&&!frame.hidden){
    if(data.delivery!==delivery||status!=='live'||data.serial!==latest?.serial)return;
    display(data.result);
    trace('lesson.'+data.result,{delivery:data.delivery,serial:data.serial});
    if(data.result!=='mismatch')clearTimeout(ackTimer);
    if(data.result==='received'){
      ackTimer=setTimeout(()=>{
        if(data.delivery!==delivery||status!=='live'||frame.hidden)return;
        display('missing');publishGan('health',{health:'lag'});trace('lesson.display-timeout',{delivery,serial:data.serial});
      // Only the visual ACK waits for a slow turn. Leave BLE and receipt timers alone.
      },Math.max(1800, 1380 / CubeView.speed() + 900));
    }
  } else if(data?.type==='refresh-request'&&!frame.hidden){
    refreshLesson();
  } else if(data?.type==='verify-request'&&!frame.hidden){
    if(status==='live')verify();
    else current();
  } else if (data?.type === 'connection-request' && !frame.hidden) {
    if (latest && status === 'live') current();
    else document.getElementById('ganConnect').click();
  } else if (data?.type === 'snapshot-request') {
    // V0.6.8: the lesson lost track of the physical cube; resend the Lab's latest verified state.
    if (latest && status === 'live') current();
  } else if (data?.type === 'position' && !frame.hidden) {
    window.cubeLogic.returnFromLesson(data);
  } else if (data?.type === 'solution-request' && !frame.hidden) {
    if (data.source === 'physical' && status !== 'live') {
      solutionStatus('unavailable');
      return;
    }
    solutionStatus('loading');
    window.cubeLogic.openSolution(null, null, data.source === 'physical' ? latest?.facelets : null)
      .catch(error => solutionStatus('failed', String(error.message).slice(0,500)));
  } else if (data?.type === 'back' && !frame.hidden) {
    clearTimeout(ackTimer);
    frame.contentWindow.dispatchEvent(new Event('lab-hide'));
    frame.hidden = true;
    window.dispatchEvent(new Event('lab-show'));
    lab.inert = false;
    document.body.classList.remove('lesson-open');
    window.scrollTo(0, labScroll);
    (opener?.isConnected?opener:learn).focus({ preventScroll: true });
  }
});

function translateFrameTitle() {
  beginner.textContent=document.documentElement.lang==='en'?'Starter':'启蒙';
  frame.title = document.documentElement.lang === 'en' ? 'Cube Logic Lab lessons' : 'Cube Logic Lab 课程';
}
document.addEventListener('cube-logic-language-change', translateFrameTitle);
translateFrameTitle();
