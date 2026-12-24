// Version 1 carries canonical URFDLB-ordered color facelets, never engine state.
const channel = 'cube-logic-gan';
const version = 1;

export const serialDelta = (next, previous) => (next - previous) & 255;
const isSerial = value => Number.isInteger(value) && value >= 0 && value <= 255;
const isFacelets = value => typeof value === 'string' && /^[WYROGB]{54}$/.test(value);

const isIndex = value => Number.isSafeInteger(value) && value >= 0;
const isRoute = value => typeof value === 'string' && /^(?:B[0-9]*|physical)$/.test(value);
const groups = ['cross','corners','middle','topcross','topedges','topcorners','twist','auf'];
const isIdentity = data => isIndex(data.caseId) && isIndex(data.nodeId) && isRoute(data.routeKey);

export function sendGanMessage(target, type, payload) {
  if (location.origin !== 'null') {
    target.postMessage({ ...payload, channel, version, type }, location.origin);
  }
}

export function readGanMessage(event, source) {
  if (!source || event.source !== source || event.origin !== location.origin || location.origin === 'null') return null;
  const data = event.data;
  if (!data || data.channel !== channel || data.version !== version) return null;

  switch (data.type) {
    case 'ready':
    case 'back':
    case 'connection-request':
    case 'snapshot-request':
    case 'refresh-request':
    case 'verify-request':
      return data;
    case 'lesson-ack':
      return isIndex(data.delivery)&&isSerial(data.serial)&&['received','rendered','mismatch','virtual','other'].includes(data.result)?data:null;
    case 'health':
      return ['checking','silent','confirmed','lag'].includes(data.health)?data:null;
    case 'plan':
      return isIdentity(data) && isFacelets(data.facelets) && typeof data.name === 'string' && data.name.length <= 120 &&
        (data.group === null || groups.includes(data.group)) && typeof data.follow === 'boolean' && (data.step===undefined||isIndex(data.step)) ? data : null;
    case 'position':
      return isIdentity(data) && isIndex(data.step) ? data : null;
    case 'case-summary':
      return typeof data.name === 'string' && data.name.length <= 120 ? data : null;
    case 'solution-request':
      return ['case', 'physical'].includes(data.source) ? data : null;
    case 'solution-status':
      return ['loading','unavailable','failed'].includes(data.status) &&
        typeof data.reason === 'string' && data.reason.length <= 500 ? data : null;
    case 'status':
      return ['waiting', 'paused', 'disconnected'].includes(data.status) ? data : null;
    case 'snapshot':
      return isFacelets(data.facelets) && isSerial(data.serial) &&
        ['live', 'paused', 'waiting'].includes(data.status) ? data : null;
    case 'move':
      return isFacelets(data.facelets) && isSerial(data.serial) &&
        typeof data.move === 'string' && /^[URFDLB]['2]?$/.test(data.move) ? data : null;
    default:
      return null;
  }
}
