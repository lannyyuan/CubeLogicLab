// Bundle a pinned git archive. The hooks retain information otherwise discarded by the upstream API.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = path.resolve(__dirname, '..');
const project = root;
const upstream = process.env.LBL_UPSTREAM || path.join(project, 'upstream/lbl-duct');
const esbuild = require(process.env.LBL_ESBUILD || 'esbuild');
const commit = '74b66ff2182d101805f38bca18dcc5276c3cb90c';
const run = process.env.LBL_RUN_DIR || os.tmpdir();
if (esbuild.version !== '0.28.2') throw Error('Expected esbuild 0.28.2');
fs.mkdirSync(run, {recursive:true});
const staged = fs.mkdtempSync(path.join(run, 'lbl-'));

function replaceOnce(source, oldText, newText) {
  if (source.split(oldText).length !== 2) throw Error('Pinned source does not match hook: ' + oldText);
  return source.replace(oldText, newText);
}
function edit(relative, edits) {
  const file = path.join(staged, 'src', relative);
  fs.writeFileSync(file, edits.reduce((source, [from, to]) => replaceOnce(source, from, to), fs.readFileSync(file, 'utf8')));
}
try {
  const archive = execFileSync('git', ['-C', upstream, 'archive', commit, 'src'], { maxBuffer: 8 * 1024 * 1024 });
  execFileSync('tar', ['-xf', '-', '-C', staged], { input: archive });
  fs.copyFileSync(path.join(root, 'vendor-src/lbl-duct/adapter.ts'), path.join(staged, 'src/adapter.ts'));
  edit('i18n/index.ts', [
    ["import { EN,", "import { message, upper } from './capture';\nimport { EN,"],
    ["const loaders = import.meta.glob<{ default: Translation }>(['./locales/*.ts', '!./locales/en.ts']);", "const loaders = {};"],
    ["  let tpl: string | undefined;", "  return message(key, params);\n  let tpl: string | undefined;"],
    ["(s ? s[0].toLocaleUpperCase(locale) + s.slice(1) : s)", "upper(s)"],
  ]);
  edit('solve/mask.ts', [
    ["import { t }", "import { colors } from '../i18n/capture';\nimport { t }"],
    ["cs.map(colorWord).join(t('color.sep'))", "colors(cs)"],
  ]);
  edit('solve/beginner/index.ts', [
    ["import { cap, getLocale, t }", "import { list } from '../../i18n/capture';\nimport { cap, t }"],
    ["new Intl.ListFormat(getLocale(), { type: 'unit', style: 'short' }).format(shown.map(names))", "list(shown.map(names))"],
    ["class Builder {", "export const algorithms = { SEXY, LEFT_SEXY, MIDDLE_RIGHT, MIDDLE_LEFT, YELLOW_CROSS, YELLOW_EDGES, CORNER_CYCLE, CORNER_TWIST };\n\nclass Builder {"],
    ["pieces: Color[][] | 'all' | 'eo')", "pieces: Color[][] | 'all' | 'eo', teachingParts?: string[])"],
    ["this.steps.push({ stage, ...s, alg:", "this.steps.push({ stage, ...s, teachingParts: (teachingParts ?? parts).map(p => formatAlg(simplifyAlg(typeof p === 'string' ? parseAlg(p) : p))), teachingRaw: teachingParts ?? parts, alg:"],
    ["type Plan = { alg: string; colors:", "type Plan = { alg: string; setup: string; insertion: string; colors:"],
    ["              alg: full,", "              alg: full,\n              setup: alg,\n              insertion: tr.ins,"],
    ["const { alg, colors, caseName, hint } = best!;", "const { alg, setup, insertion, colors, caseName, hint } = best!;"],
    ["      [...crossEdges, ...shownCorners],\n    );", "      [...crossEdges, ...shownCorners],\n      [setup, insertion],\n    );"],
  ]);
  // The adapter can import this module without a cycle through the solver implementation.
  fs.writeFileSync(path.join(staged, 'src/i18n/capture.ts'), `
let values: unknown[] = [];
export const clear = () => { values = []; };
export const message = (key: string, params: Record<string, unknown> = {}) => {
  const normalized = Object.fromEntries(Object.entries(params).map(([k,v]) =>
    [k, typeof v === 'string' && v.includes('\\uE000') ? read(v) : v]));
  return '\\uE000' + (values.push({ key, params: normalized }) - 1) + '\\uE001';
};
export function read(s: string): unknown {
  const refs = s.split(/\\uE000(\\d+)\\uE001/).map((v,i) => i % 2 ? values[+v] : v).filter(v => v !== '');
  return refs.length === 1 ? refs[0] : { key: '$sequence', params: { values: refs } };
}
export const upper = (s: string) => message('$upper', { value: s });
export const list = (items: string[]) => message('$list', { values: items.map(read) });
export const colors = (items: string[]) => message('$colors', { colors: items });
`);
  esbuild.buildSync({
    absWorkingDir: staged,
    entryPoints: ['src/adapter.ts'],
    bundle: true,
    minify: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'CubeLabLBL',
    legalComments: 'none',
    outfile: process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'dist/puzzles/cube3/lbl.bundle.js'),
  });
} finally {
  fs.rmSync(staged, { recursive: true, force: true });
}
