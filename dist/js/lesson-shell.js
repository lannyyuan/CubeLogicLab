import { readGanMessage, sendGanMessage } from './gan-lesson-channel.js?v=0.6.10';

const lab = document.getElementById('lab');
const learn = document.getElementById('learn');
const frame = document.getElementById('lessonFrame');
let ready = false;
let status = 'disconnected';
let latest = null;
let labScroll = 0;
let pendingPlan = null;

export function publishGan(type, payload) {
  if (type === 'status') {
    status = payload.status;
    if (status !== 'paused') latest = null;
  } else {
    status = 'live';
    latest = { facelets: payload.facelets, serial: payload.serial };
  }
  if (ready) sendGanMessage(frame.contentWindow, type, payload);
}

function caseSummary() {
  sendGanMessage(frame.contentWindow, 'case-summary', {name:window.cubeLogic.activeCaseName()});
}
function openFrame() {
  if (frame.hidden) labScroll = window.scrollY;
  if (!frame.hasAttribute('src')) frame.src = learn.href;
  lab.inert = true;
  document.body.classList.add('lesson-open');
  frame.hidden = false;
  frame.focus();
  if (ready) caseSummary();
}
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
    if (latest) sendGanMessage(frame.contentWindow, 'snapshot', { ...latest, status });
    else sendGanMessage(frame.contentWindow, 'status', { status });
    if (pendingPlan) {
      sendGanMessage(frame.contentWindow, 'plan', pendingPlan);
      pendingPlan = null;
    }
  } else if (data?.type === 'snapshot-request') {
    // V0.6.8: the lesson lost track of the physical cube; resend the Lab's latest verified state.
    if (latest && status === 'live') sendGanMessage(frame.contentWindow, 'snapshot', { ...latest, status });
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
    frame.hidden = true;
    lab.inert = false;
    document.body.classList.remove('lesson-open');
    window.scrollTo(0, labScroll);
    learn.focus({ preventScroll: true });
  }
});

function translateFrameTitle() {
  frame.title = document.documentElement.lang === 'en' ? 'Cube Logic Lab lessons' : 'Cube Logic Lab 课程';
}
document.addEventListener('cube-logic-language-change', translateFrameTitle);
translateFrameTitle();
