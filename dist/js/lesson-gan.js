import { readGanMessage, sendGanMessage, serialDelta } from './gan-lesson-channel.js?v=0.6.10';

export function attachGanLesson({ decode, applyMove, update, solution }) {
  if (window.parent === window || location.origin === 'null') return;
  let latest = null;
  let phase = 'waiting';
  let asked = 0;
  const requestSnapshot = () => {
    if (Date.now() - asked < 250) return;
    asked = Date.now();
    sendGanMessage(window.parent, 'snapshot-request');
  };

  function changeStatus(status) {
    phase = status;
    update({ status });
  }

  window.addEventListener('message', event => {
    const data = readGanMessage(event, window.parent);
    if (!data) return;
    if (['plan','solution-status','case-summary'].includes(data.type)) {
      solution?.(data);
      return;
    }
    if (data.type === 'status') {
      changeStatus(data.status);
      return;
    }
    if (data.type === 'snapshot') {
      const stickers = decode(data.facelets);
      if (!stickers) return;
      phase = data.status;
      latest = { stickers, serial: data.serial };
      asked = 0;
      update({ status: phase, stickers, facelets: data.facelets, resync: true });
      return;
    }
    if (data.type !== 'move' || phase !== 'live') return;

    // V0.6.8: a move that does not continue the cached state (gap, or a state that contradicts the move) is not
    // applied, and it no longer freezes the view: the lesson asks the Lab for its verified physical snapshot,
    // which replaces the cache (the snapshot branch above), so every later move applies again.
    if (!latest) { requestSnapshot(); return; }
    const delta = serialDelta(data.serial, latest.serial);
    if (delta === 0 || delta > 128) return; // duplicate or late message
    const stickers = decode(data.facelets);
    if (!stickers) return;
    if (delta !== 1 || !applyMove(latest.stickers, data.move).every((id, i) => id === stickers[i])) { requestSnapshot(); return; }
    latest = { stickers, serial: data.serial };
    update({ status: phase, stickers, facelets: data.facelets, move: data.move });
  });

  document.getElementById('back').addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    sendGanMessage(window.parent, 'back');
  });
  sendGanMessage(window.parent, 'ready');
}
