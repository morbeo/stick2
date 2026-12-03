// the lab (src/editor/lab*.js) without a page: its tables, its view questions (labIs and friends), the cell layout and
// hit tests, the swept values, the play picks and shields, and the scenario grouping and tips, pinned as they are
const test = require('node:test'), assert = require('node:assert/strict'), load = require('./load');
const { run, ctx } = load([...require('../../tools/lib/engine').ENGINE, 'scenarios']);
run(require('./ui-stub'));
run(`var fake = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : fake(), set: () => true, apply: () => fake() });
  var cv = { width: 900, height: 600, style: {}, dataset: {}, getContext: () => fake() }, $ = () => cv, app = { loop: true, mode: 'play' },
  layFlag = (o, k) => { o[k] = false; }, creator = { expOn: false, exp: {} }, fuzzy = (q, s) => s.includes(q);`);
const { srcFile, expand } = require('../../tools/lib/engine');
for (const f of expand(['lab'])) require('vm').runInContext(require('fs').readFileSync(srcFile(f), 'utf8'), ctx, { filename: srcFile(f) });
const js = src => JSON.parse(run(`JSON.stringify((() => { ${src} })())`));

test('lab: the tables a tab is built from', () => {
  const r = js(`return { modes: LAB_MODES, presets: Object.keys(PRESET_TIPS), powers: Object.keys(POWER_TIPS), icons: Object.keys(POWER_ICONS),
    fx: Object.keys(COMBO_FX), off: FX_OFF, impacts: Object.keys(IMPACTS), blows: Object.keys(BLOWS), power: BLOW_POWER, inv: INV_OPTS,
    targets: Object.keys(GALLERY_TARGETS), plots: Object.keys(PLOT_TIPS), metrics: Object.keys(METRICS), meter: Object.keys(METER_COLS),
    groups: SCEN_GROUPS.map(g => g[0]), scope: Object.keys(SCOPE_SERIES), axis: AXIS_SCENS, cancel: CANCEL_SCENS, plane: PLANE_SCENS, edge: EDGE_SCENS };`);
  assert.deepEqual(r.modes, ['play', 'gallery', 'experiment']);
  assert.deepEqual(r.presets, ['raw', 'tweened', 'spring', 'floaty', 'juicy']);
  assert.deepEqual(r.powers, ['normal', 'heavy', 'smash', 'pinball']);
  assert.deepEqual(r.icons, r.powers);
  assert.equal(r.fx.length, 9); assert.deepEqual(Object.keys(r.off), ['comboStop', 'comboShake', 'comboZoom', 'comboSpeed', 'comboTime']);
  assert.equal(r.impacts.length, 9); assert.equal(r.blows.length, 9);
  assert.deepEqual(r.power, { light: 0.6, normal: 1, heavy: 1.7 });
  assert.deepEqual(r.inv, [null, 'nodamage', 'untouchable']);
  assert.deepEqual(r.targets, ['dummy', 'whiff', 'ai']);
  assert.deepEqual(r.plots, ['spring', 'ease', 'stop', 'move', 'angle', 'health', 'stun', 'speed']);
  assert.deepEqual(r.metrics, ['hits', 'whiffs', 'frozen', 'adv']);
  assert.equal(r.meter.length, 12);
  assert.equal(r.groups.length, 10); assert.equal(r.groups[0], 'my scenarios');
  assert.deepEqual(r.scope, ['angle', 'health', 'stun', 'speed']);
  assert.deepEqual([r.axis, r.cancel, r.plane.length, r.edge.length], [['J,J,K', 'sweep', 'ai vs ai'], ['J,J,K', 'air combo', 'J,K→spin'], 4, 4]);
});

test('lab: labIs, labRagdoll, bodyKind and bred read lab.mode and lab.kind', () => {
  const r = js(`const out = [];
    for (const [mode, kind, impact] of [['play', 'sweep', 'hits'], ['experiment', 'impact', 'ragdoll'], ['experiment', 'impact', 'hits'], ['experiment', 'body'], ['experiment', 'breed'], ['experiment', 'attacks'], ['gallery', 'breed']]) {
      Object.assign(lab, { mode, kind, impact });
      out.push([labIs('play'), labIs('experiment'), labIs('experiment', 'impact', 'body'), labRagdoll(), bodyKind(), bred()]);
    }
    Object.assign(lab, { mode: 'play', kind: 'sweep', impact: 'hits' }); return out;`);
  assert.deepEqual(r, [
    [true, false, false, false, false, false], [false, true, true, true, false, false], [false, true, true, false, false, false],
    [false, true, true, false, true, false], [false, true, false, false, false, true], [false, true, false, false, false, true], [false, false, false, false, false, true]]);
});

test('lab: plotKind picks a cell graph from the swept variable', () => {
  assert.deepEqual(js(`return ['zeta', 'easing', 'hitstop', 'gravity', 'health', 'angle', 'nothing'].map(plotKind);`),
    ['spring', 'ease', 'stop', 'move', 'health', 'angle', 'scope']);
});

test('lab: plotKind keeps a plot picked by its own name', () => {
  assert.deepEqual(js(`return ['spring', 'ease', 'stop', 'move'].map(plotKind);`), ['spring', 'ease', 'stop', 'move']);
});

test('lab: axisValues spreads a range over the slider steps, takes options, booleans, combo fx and scenario rows', () => {
  const r = js(`const k = Object.keys(SPEC).find(k => typeof SPEC[k].v === 'number' && SPEC[k].step), s = SPEC[k];
    const b = Object.keys(SPEC).find(k => typeof SPEC[k].v === 'boolean'), o = Object.keys(SPEC).find(k => SPEC[k].opts);
    const out = { n: axisValues({ k }, 5), lo: s.min, hi: s.max, set: axisValues({ k, lo: 0, hi: 1 }, 3), b: axisValues({ k: b }, 9),
      o: o && axisValues({ k: o }, 9) === SPEC[o].opts, fx: axisValues({ k: 'comboFx' }, 9).length, sc: axisValues({ k: 'scenario' }, 3) };
    lab.rows = ['J,J,K', 'gone']; out.rows = axisValues({ k: 'scenario' }, 3); lab.rows = null; return out;`);
  assert.equal(r.n.length, 5); assert.equal(r.n[0], r.lo); assert.equal(r.n[4], r.hi);
  assert.equal(r.set.length, 3); assert.equal(r.set[0], 0);
  assert.deepEqual(r.b, [false, true]);
  if (r.o !== undefined) assert.equal(r.o, true);
  assert.equal(r.fx, 9);
  assert.deepEqual(r.sc, ['J,J,K', 'sweep', 'ai vs ai']);
  assert.deepEqual(r.rows, ['J,J,K']);
});

test('lab: cellRects lays cells in a gapped grid, hitRect finds the one under a point', () => {
  const r = js(`dpr = 1; const one = cellRects(1, 1, { x: 0, y: 0, w: 100, h: 50 }), g = cellRects(4, 2, { x: 0, y: 0, w: 204, h: 104 });
    const tall = cellRects(4, 2, { x: 0, y: 0, w: 204, h: 104 }, 80, 10);
    return { one, g, tall: tall.map(r => [r.y, r.h]), hit: [hitRect(g, 5, 5), hitRect(g, 110, 60), hitRect(g, 2, 2), hitRect(g, 500, 5)] };`);
  assert.deepEqual(r.one, [{ x: 0, y: 0, w: 100, h: 50 }]);
  assert.deepEqual(r.g, [{ x: 4, y: 4, w: 96, h: 46 }, { x: 104, y: 4, w: 96, h: 46 }, { x: 4, y: 54, w: 96, h: 46 }, { x: 104, y: 54, w: 96, h: 46 }]);
  assert.deepEqual(r.tall, [[-6, 80], [-6, 80], [78, 80], [78, 80]]);
  assert.deepEqual(r.hit, [0, 3, -1, -1]);
});

test('lab: the shown cells, zoom and the gallery filter', () => {
  const r = js(`Object.assign(lab, { mode: 'gallery', cells: [{ label: 'jab' }, { label: 'kick' }, { label: 'jab2' }], filter: 'jab', zoom: false, cols: 1, scroll: 0 });
    const f = shown().map(c => c.label); lab.filter = ' '; const all = shown().length;
    lab.focus = lab.cells[1]; lab.zoom = true; const z = shown().map(c => c.label), zr = labRects().length;
    Object.assign(lab, { mode: 'play', cells: [], filter: '', zoom: false, focus: null }); return { f, all, z, zr };`);
  assert.deepEqual(r, { f: ['jab', 'jab2'], all: 3, z: ['kick'], zr: 1 });
});

test('lab: play picks, fighter count and the shields put in the scenario', () => {
  const r = js(`lab.chars = [null, null]; const none = playChars(), p0 = pickName(0);
    lab.chars = ['stick', null, null]; const some = playChars().length, p2 = pickName(2), p1 = pickName(1);
    lab.chars = [null, null];
    const counts = [{}, { more: [{}, {}] }, { waves: 1, more: [{}] }, { survival: 1 }, { rumble: 1 }].map(fighterCount);
    lab.inv = []; const s = { a: 'human', more: [{ c: 'ai' }, { c: 'ai' }] }, same = withInv(s) === s;
    lab.inv = ['nodamage', 'untouchable', null, 'nodamage']; const w = withInv(s), user = withInv({ user: true }).aover;
    lab.inv = []; return { none, p0, some, p2, p1, counts, same, w, user };`);
  assert.equal(r.none, null); assert.equal(r.p0, 'stick'); assert.equal(r.some, 3);
  assert.equal(r.p1, 'stick'); assert.equal(r.p2, 'stick');
  assert.deepEqual(r.counts, [2, 4, 2, 2, 2]);
  assert.equal(r.same, true);
  assert.deepEqual(r.w, { a: 'human', aover: { inv: 'nodamage' }, bover: { inv: 'untouchable' }, more: [{ c: 'ai' }, { c: 'ai', over: { inv: 'nodamage' } }] });
  assert.equal(r.user, undefined);
});

test('lab: scenario groups and tips', () => {
  const r = js(`return { you: scenGroup('you vs dummy'), chain: scenGroup('J,J,K'), names: ['human', 'ai', [1], 'dummy'].map(ctlName),
    tip: scenTip({ a: ['jab', 0.5, { hold: 'b', t: 1 }], b: 'dummy', more: [{ c: 'ai' }], period: 3 }), plain: scenTip({ a: 'human', b: 'ai' }) };`);
  assert.equal(r.you, 'you'); assert.equal(r.chain, 'chains');
  assert.deepEqual(r.names, ['you', 'AI', 'script', 'dummy']);
  assert.equal(r.tip, 'script vs dummy + AI · restarts every 3s\nscript: jab, 0.5s, hold b 1s');
  assert.equal(r.plain, 'you vs AI');
});

test('lab: cell stats average the seeds, METRICS sort keys read a world', () => {
  const r = js(`const w = (hits, adv) => ({ hits, whiffs: 1, frozenT: 1, simT: 4, adv, blocks: 2, parries: 0 });
    return { one: cellStats({ w: w(3, 2) }), two: cellStats({ w: w(3, -1), extra: [w(4, 5)] }), none: cellStats({ w: { ...w(1, null), blocks: 0, parries: 1 } }),
      m: Object.values(METRICS).map(([, f]) => f(w(2, null))) };`);
  assert.equal(r.one, 'frozen 25%  3 hits  1 whiffs  2 blocked  +2f');
  assert.equal(r.two, 'frozen 25%  3.5 hits  1.0 whiffs  2 blocked  -1f');
  assert.equal(r.none, 'frozen 25%  1 hits  1 whiffs  1 parried');
  assert.deepEqual(r.m, [2, 1, 0.25, -99]);
});

test('lab: labMode enters a known tab or falls back to play, and its open panels follow the view', () => {
  const r = js(`const out = []; build = () => {}; for (const m of ['gallery', 'nope', 'experiment']) { labMode.enter(m); out.push([lab.mode, labMode.open]); }
    lab.mode = 'play'; out.push(labMode.open); return out;`);
  assert.deepEqual(r, [['gallery', ['move', 'key']], ['play', ['netplay', 'presets', 'movelist']], ['experiment', ['presets']], ['netplay', 'presets', 'movelist']]);
});
