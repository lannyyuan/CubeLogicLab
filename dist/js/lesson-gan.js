import { readGanMessage, sendGanMessage, serialDelta } from './gan-lesson-channel.js?v=0.6.12-r1';

export function attachGanLesson({ isPhysical, decode, applyMove, update, solution }) {
  if (window.parent === window || location.origin === 'null') return;
  let latest = null;
  let phase = 'waiting';
  let asked = -Infinity;
  let pending;
  function recover(){
    changeStatus('paused');
    clearTimeout(pending);
    pending=setTimeout(()=>{if(phase==='paused')requestSnapshot()},Math.max(0,251-(Date.now()-asked)));
  }
  const requestSnapshot = () => {
    if (Date.now() - asked < 250) return;
    asked = Date.now();
    sendGanMessage(window.parent, 'snapshot-request');
  };

  const cube=document.getElementById('cube');
  let waiting=null,lastDelivery=0;
  function ack(data,result){
    sendGanMessage(window.parent,'lesson-ack',{delivery:data.delivery,serial:data.serial,result});
  }
  function settled(){
    if(!waiting)return;
    const data=waiting;
    if(!isPhysical())ack(data,'virtual');
    else if(cube.dataset.displayed===data.facelets)ack(data,'rendered');
    else return;
    waiting=null;
  }
  cube.addEventListener('cube-settled',settled);
  function acknowledge(data){
    if(!Number.isSafeInteger(data.delivery)||phase!=='live')return;
    if(!isPhysical()){ack(data,'virtual');return}
    if(cube.dataset.state!==data.facelets){ack(data,'mismatch');return}
    // A 0.25x quarter turn takes 3800 ms. Receipt cancels the 550 ms transport watchdog.
    ack(data,'received');waiting=data;settled();
  }
  function changeStatus(status,link='') {
    phase = status;
    update({ status,link });
  }

  window.addEventListener('message', event => {
    const data = readGanMessage(event, window.parent);
    if (!data) return;
    if (['plan','solution-status','case-summary'].includes(data.type)) {
      solution?.(data);
      return;
    }
    if(['status','snapshot','move'].includes(data.type)&&Number.isSafeInteger(data.delivery)){
      if(data.delivery<=lastDelivery)return;
      lastDelivery=data.delivery;waiting=null;
    }
    if (data.type === 'status') {
      changeStatus(data.status,data.link);
      return;
    }
    if(data.type==='health'){
      if(phase==='live')update({health:data.health});
      return
    }
    if (data.type === 'snapshot') {
      const stickers = decode(data.facelets);
      if (!stickers) return;
      phase = data.status;
      latest = { stickers, serial: data.serial };
      clearTimeout(pending);asked = -Infinity;
      update({ status: phase, stickers, facelets: data.facelets, count: data.count, caseId:data.caseId, resync: true,link:data.link });
      acknowledge(data);
      return;
    }
    if (data.type !== 'move' || phase !== 'live') return;

    // V0.6.8: a move that does not continue the cached state (gap, or a state that contradicts the move) is not
    // applied, and it no longer freezes the view: the lesson asks the Lab for its verified physical snapshot,
    // which replaces the cache (the snapshot branch above), so every later move applies again.
    if (!latest) { recover(); return; }
    const delta = serialDelta(data.serial, latest.serial);
    if (delta === 0 || delta > 128) return; // duplicate or late message
    const stickers = decode(data.facelets);
    if (!stickers) return;
    if (delta !== 1) { recover(); return; }
    if (!applyMove(latest.stickers, data.move).every((id, i) => id === stickers[i])) {
      requestSnapshot();return;
    }
    latest = { stickers, serial: data.serial };
    update({ status: phase, stickers, facelets: data.facelets, count: data.count, caseId:data.caseId, move: data.move });
    acknowledge(data);
  });

  document.getElementById('back').addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    sendGanMessage(window.parent, 'back');
  });
  sendGanMessage(window.parent, 'ready');
}
