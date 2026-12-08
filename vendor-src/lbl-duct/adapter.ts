import { algorithms, solveBeginner } from './solve/beginner/index';
import { type Color, type Move, STICKERS, applyMovesToArray, formatAlg, fromColorArray, parseAlg } from './core/cube';
import { cubie, pieceSolved } from './solve/pieces';
import { EN } from './i18n/locales/en';
import ZH from './i18n/locales/zh';
import { clear, read } from './i18n/capture';

const faces = 'URFDLB';
const colors = 'YRGWOB';
const home = [...faces].flatMap((_, i) => Array<Color>(9).fill(colors[i] as Color));
type Phrase = { key: string; params: Record<string, Parameter> };
type Parameter = string | number | Phrase | Parameter[];
type Part = { kind: 'rotate' | 'setup' | 'alg'; held: string[]; lab: string[]; algName: string | null; times: number };
type CapturedStep = {
  stage: string; title: string; caseName?: string; hint?: string;
  alg: string; mask: string; teachingParts?: string[]; teachingRaw?: (string | Move[])[];
};

const topKeys: Record<string, string> = {
  'beg.topCross': 'topcross', 'beg.topEdges': 'topedges', 'beg.cornersPlace': 'topcorners',
  'beg.twistTitle': 'twist', 'beg.aufTitle': 'auf',
};
export function groupKey(stage: {stage: string; key?: string; title?: string}) {
  if (stage.stage !== 'top') return stage.stage === 'inspection' ? 'cross' : stage.stage;
  if (stage.key) return topKeys[stage.key] ?? 'top';
  const title = stage.title || '';
  if (/cross/i.test(title)) return 'topcross';
  if (/Top edges/i.test(title)) return 'topedges';
  if (/corners in place/i.test(title)) return 'topcorners';
  if (/Twist/i.test(title)) return 'twist';
  if (/Line up/i.test(title)) return 'auf';
  return 'top';
}

export function translate(key: string, params: Phrase['params'], locale = 'en', scheme = colors): string {
  const render = (value: Parameter): string => typeof value === 'object' && !Array.isArray(value)
    ? translate(value.key, value.params, locale, scheme) : String(value);
  const color = (value: string) => scheme[colors.indexOf(value)];
  if (key === '$sequence') return (params.values as Parameter[]).map(render).join('');
  if (key === '$list') return new Intl.ListFormat(locale, { type: 'unit', style: 'short' }).format((params.values as Parameter[]).map(render));
  if (key === '$upper') {
    const value = render(params.value);
    return value.charAt(0).toLocaleUpperCase(locale) + value.slice(1);
  }
  if (key === '$colors') return (params.colors as string[]).map(c => translate('color.' + c, {}, locale, scheme)).join(translate('color.sep', {}, locale, scheme));
  if (/^color\.[WYROGB]$/.test(key)) key = 'color.' + color(key.at(-1)!);
  const messages: Record<string, string> = locale === 'zh' ? ZH : EN;
  const lookup = (k: string) => messages[k] ?? (EN as Record<string, string>)[k];
  const count = params.count;
  const plural = typeof count === 'number'
    ? lookup(key + '_=' + count) ?? lookup(key + '_' + new Intl.PluralRules(locale).select(count)) ?? lookup(key + '_other')
    : undefined;
  return (plural ?? lookup(key) ?? key).replace(/\{(\w+)\}/g, (match, name) => name in params ? render(params[name]) : match);
}

const phrase = (source?: string): Phrase | null => source ? read(source) as Phrase : null;
const moveText = (move: Move) => formatAlg([move]);

function labMove(frame: Color[], move: Move) {
  if (!faces.includes(move.base)) throw Error('unsupported beginner move ' + move.base);
  return moveText({ ...move, base: faces[colors.indexOf(frame[faces.indexOf(move.base) * 9 + 4])] });
}

// These names index the orbits in the pinned stickeringMask serialization.
const orbit = {
  EDGES: ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'],
  CORNERS: ['UFR', 'URB', 'UBL', 'ULF', 'DRF', 'DFL', 'DLB', 'DBR'],
  CENTERS: ['U', 'L', 'F', 'R', 'B', 'D'],
};
function teachingMask(mask: string, before: Color[], after: Color[], group: string, parts: Part[]) {
  const focus: string[] = [];
  const keep: string[] = [];
  for (const record of mask.split(',')) {
    const [name, codes] = record.split(':');
    const names = orbit[name as keyof typeof orbit];
    if (!names || names.length !== codes.length) throw Error('Invalid stickering mask: ' + record);
    names.forEach((piece, i) => {
      if (piece.length === 1 || ['D', 'I'].includes(codes[i])) return;
      const slots = cubie(piece);
      const id = STICKERS[slots[0]].pos.join(',');
      if (pieceSolved(before, slots) && pieceSolved(after, slots) && group !== 'cross' ||
          pieceSolved(before, slots) && pieceSolved(after, slots) && parts.some(part => part.lab.length)) {
        keep.push(id);
      } else {
        focus.push(id);
      }
    });
  }
  return { focus, keep };
}

function formula(raw: string | Move[] | undefined) {
  if (typeof raw !== 'string') return { algName: null, times: 1 };
  const original = formatAlg(parseAlg(raw));
  for (const [name, alg] of Object.entries(algorithms)) {
    const times = parseAlg(original).length / parseAlg(alg).length;
    if (times > 0 && Number.isInteger(times) && Array(times).fill(alg).join(' ') === original) {
      return { algName: name, times };
    }
  }
  return { algName: null, times: 1 };
}

export function solveLBL(facelets: string) {
  clear();
  try {
    const start = [...facelets].map(c => colors[faces.indexOf(c)] as Color);
    const plan = solveBeginner(fromColorArray(start), 'W');
    let legacyFrame = home;
    let teachingFrame = home;
    let state = start;
    const moves: string[] = [];
    const stages: {stage: string; title: string; count: number}[] = [];
    const steps = (plan.steps as CapturedStep[]).map(step => {
      const title = phrase(step.title)!;
      const situation = phrase(step.caseName);
      const hint = phrase(step.hint);
      const group = groupKey({stage: step.stage, key: title.key});
      const previous = moves.length;
      for (const move of parseAlg(step.alg)) {
        if ('xyz'.includes(move.base)) legacyFrame = applyMovesToArray(legacyFrame, [move]);
        else moves.push(labMove(legacyFrame, move));
      }
      const count = moves.length - previous;
      if (count) stages.push({ stage: step.stage, title: translate(title.key, title.params), count });

      const parts: Part[] = [];
      const source = step.teachingParts ?? [];
      source.forEach((section, i) => {
        const { algName, times } = formula(step.teachingRaw?.[i]);
        const kind = title.key === 'beg.aufTitle' || title.key === 'beg.topEdges' && situation?.key === 'beg.lineUp' ||
          i < source.length - 1 ? 'setup' : 'alg';
        let active: Part | undefined;
        for (const move of parseAlg(section)) {
          const held = moveText(move);
          if ('xyz'.includes(move.base)) {
            teachingFrame = applyMovesToArray(teachingFrame, [move]);
            parts.push({ kind: 'rotate', held: [held], lab: [], algName: null, times: 1 });
            active = undefined;
          } else {
            if (!active) {
              active = { kind, held: [], lab: [], algName, times };
              parts.push(active);
            }
            active.held.push(held);
            active.lab.push(labMove(teachingFrame, move));
          }
        }
      });
      const before = state;
      const lab = parts.flatMap(part => part.lab);
      if (lab.join(' ') !== moves.slice(previous).join(' ')) throw Error('Teaching segmentation changed legacy moves: ' + title.key);
      state = applyMovesToArray(state, parseAlg(lab.join(' ')));
      return {
        stage: step.stage, group, key: title.key, params: title.params,
        caseKey: situation?.key ?? null, caseParams: situation?.params ?? {},
        hintKey: hint?.key ?? null, hintParams: hint?.params ?? {},
        parts, count, mask: teachingMask(step.mask, before, state, group, parts),
      };
    });
    return { moves, stages, steps };
  } finally {
    clear();
  }
}
