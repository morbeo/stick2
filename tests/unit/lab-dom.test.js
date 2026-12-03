// the lab's DOM-facing parts (src/editor/lab.js, lab-draw.js, lab-ctx.js, lab-input.js) without a page: tests/unit/ui-stub.js
// stands in for the toolkit and a call-recording canvas for the 2D context, so every tab and kind is built, drawn, its
// context bar clicked through and its mouse driven, the way app.js would
const test = require('node:test'), assert = require('node:assert/strict'), load = require('./load'), vm = require('vm'), fs = require('fs');
const { ENGINE, srcFile, expand } = require('../../tools/lib/engine');
const { run, ctx } = load([...ENGINE, 'scenarios']);
run(require('./ui-stub'));
run(`var calls = [], fake = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k in t ? t[k] : fake(),
    set: (t, k, v) => (t[k] = v, true), apply: (t, _, a) => (calls.push(a), fake()) });
  var cv = { width: 900, height: 600, style: {}, dataset: {}, getContext: () => fake() }, $ = () => cv, app = { loop: true, mode: 'play', theater: false, paused: true },
  layFlag = (o, k) => { o[k] = false; }, creator = { expOn: false, exp: { cells: [] } }, fuzzy = (q, s) => s.includes(q), fmt = v => typeof v === 'number' ? String(+v.toFixed(3)) : String(v),
  LOG = [], log = k => (...a) => { LOG.push([k, ...a]); }, NET = null, netWorld = () => NET, playSound = () => {}, buildExp = log('buildExp'),
  breedCells = () => [{ w: new World(SCENARIOS['ai vs ai'], {}, 7), over: { hitstop: 0.1 }, parent: true, label: 'p' }, { w: new World(SCENARIOS['ai vs ai'], {}, 7), over: {}, label: 'c' }],
  attackCells = () => [{ w: new World(SCENARIOS['ai vs ai'], {}, 7), label: 'a', btns: [{ x: 0, y: 0, w: 900, h: 600, open: true }] }],
  cmp = { a: { name: 'current' }, b: { name: 'raw' } }, cmpCfg = s => ({ hitstop: s.name === 'raw' ? 0 : 0.1 }),
  creatorMode = { clipRects: () => ['body'] }, creatorRender = log('creatorRender'), expPanel = () => 'exp', labSide = () => 'side', creatorMouse = log('creatorMouse'),
  STAGE = '', stageOpen = () => STAGE, compareView = () => 'compare', fightHint = () => 'fight', saveAttack = log('saveAttack'), followMove = log('followMove'),
  breedFrom = log('breedFrom'), setCfg = o => { Object.assign(CFG, o); LOG.push(['setCfg', o]); }, drawCellButtons = log('buttons'), refreshMovelist = () => {},
  ui = { hints: true }, DBG = null, dbgWorld = () => DBG, MODE = null, mode = () => MODE, keepBranch = log('keep'), dropBranch = log('drop'),
  BREED_TIPS = { sweep: '', compare: '', breed: '', attacks: '', impact: '', body: '' }, charStancePicker = () => el('div'), showGrp = (ks, ...k) => el('div', {}, k),
  breedCtx = () => [el('div')], cmpSource = s => el('div'), CMP_PANEL_TIP = '', setTheater = log('theater'), SHOW = { hudNames: () => el('div') },
  paletteRank = (q, o) => !q || o.name.includes(q) ? 1 : 0, ASK = true, askYes = async () => ASK, setMode = m => { lab.mode = m; LOG.push(['setMode', m]); }, syncAll = () => {},
  panels = () => {}, dockRow = (n, t, ...k) => el('div', {}, k), rosterKeys = () => Object.keys(CHARS), drawThumb = () => {}, fuzzyFinder = o => el('div', {}, [button('x', '', () => {})]),
  charCard = (k, pick, on) => { const c = ctl('card', k, '', () => pick(k)); c.on = on(k); return c; },
  URL = { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }, Blob = function (p) { this.p = p; };
  document.body = el('body');`);
for (const f of expand(['lab'])) vm.runInContext(fs.readFileSync(srcFile(f), 'utf8'), ctx, { filename: srcFile(f) });
run(`MODE = labMode;
  var reset = () => { Object.assign(lab, { mode: 'play', scen: 'you vs dummy', kind: 'sweep', impact: 'hits', zoom: false, chars: [null, null], inv: [], playback: null, branch: null,
    x: { k: 'hitstop' }, y: { k: '' }, rows: null, seeds: 1, filter: '', plot: '', drag: null, tape: null, rec: false, replay: false, meter: true, inputs: true }); STAGE = ''; LOG.length = 0; FAKE.regs = []; };
  // every control under root clicked once, and every control of a popup it opens, and its inputs typed into
  var typeIn = e => { for (const k of ['a', '', 'zzz']) { e.value = k; e.oninput?.({ target: e }); e.onchange?.({ target: e }); }
    for (const key of ['x', 'Enter', 'Escape']) e.onkeydown?.({ key, stopPropagation() {}, target: e }); };
  var tapAll = (root, deep = 1) => { for (const c of controls(root)) { FAKE.pop = null; try { c.act ? c.act({}, c) : c.onclick?.({}); } catch (err) { LOG.push(['err', c.label, err.message]); }
      const p = FAKE.pop; if (p) { walk(p).filter(e => e.tag === 'input').forEach(typeIn); walk(p).filter(e => e.onmousedown).forEach(e => e.onmousedown({ preventDefault() {} }));
        if (deep) tapAll(p, deep - 1); } }
    walk(root).filter(e => e.tag === 'input').forEach(typeIn); refresh(); };
  var tick = (n = 5) => { for (const w of labMode.worlds()) { w.loop = false; for (let i = 0; i < n; i++) w.advance(1 / 60, NOIN); } };`);
const js = src => JSON.parse(run(`JSON.stringify((() => { ${src} })())`));

test('lab dom: every tab and experiment kind builds, runs and draws', () => {
  const r = js(`const out = {};
    for (const [mode, kind, extra] of [['play'], ['gallery'], ['experiment', 'sweep'], ['experiment', 'compare'], ['experiment', 'breed'], ['experiment', 'attacks'],
      ['experiment', 'impact'], ['experiment', 'impact', { impact: 'ragdoll' }], ['experiment', 'body'], ['experiment', 'sweep', { seeds: 3, y: { k: 'scenario' } }],
      ['experiment', 'sweep', { x: { k: 'comboFx' } }], ['experiment', 'sweep', { y: { k: 'freq' } }]]) {
      reset(); Object.assign(lab, { kind: kind || 'sweep' }, extra); labMode.enter(mode); tick();
      for (const p of ['spring', 'ease', 'stop', 'move', 'angle', 'health', '']) { lab.plot = p; labMode.render(); }
      lab.zoom = true; labMode.render(); lab.zoom = false;
      out[[mode, kind, JSON.stringify(extra || '')].join(' ')] = [lab.cells.length, lab.cols, labMode.worlds().length, labMode.clipRects().length, labMode.overlay().length, labMode.side(), labMode.hint().length > 0];
    }
    reset(); return out;`);
  assert.deepEqual(r['play  ""'].slice(0, 2), [1, 1]);
  assert.equal(r['experiment sweep ""'][0], 9);
  assert.deepEqual(r['experiment compare ""'].slice(0, 2), [2, 2]);
  assert.equal(r['experiment impact ""'][0], 9);
  assert.deepEqual(r['experiment impact {"impact":"ragdoll"}'].slice(0, 2), [1, 1]);
  assert.equal(r['experiment impact {"impact":"ragdoll"}'][4], 1);
  assert.equal(r['experiment body ""'][5], 'exp');
  assert.equal(r['experiment sweep {"seeds":3,"y":{"k":"scenario"}}'][2], 27);
  assert.equal(r['experiment sweep {"x":{"k":"comboFx"}}'][0], 9);
  assert.equal(r['experiment sweep {"y":{"k":"freq"}}'][0], 9);
  assert.ok(r['gallery  ""'][0] > 10);
});

test('lab dom: the context bar of every view, every control clicked and every popup gone through', () => {
  const r = js(`const out = {};
    for (const [mode, kind, extra] of [['play', 'sweep', { scen: 'you vs 3 dummies' }], ['play', 'sweep', { branch: { reel: { name: 'r' }, n: 3, side: 1, make: () => new World(SCENARIOS['ai vs ai'], {}, 1) } }],
      ['gallery'], ['experiment', 'sweep'], ['experiment', 'compare'], ['experiment', 'breed'], ['experiment', 'attacks'], ['experiment', 'impact'],
      ['experiment', 'impact', { impact: 'ragdoll' }], ['experiment', 'body']]) {
      reset(); Object.assign(lab, { kind: kind || 'sweep' }, extra); labMode.enter(mode);
      const bar = el('div', {}, labMode.ctxBar()); lab.zoom = true; refresh(); lab.zoom = false; refresh();
      tapAll(bar); reset(); Object.assign(lab, { kind: kind || 'sweep' }, extra); labMode.enter(mode);
      out[mode + ' ' + (kind || '')] = controls(bar).length;
    }
    for (const s of Object.keys(SCENARIOS).filter(k => SCENARIOS[k].waves || SCENARIOS[k].rumble || SCENARIOS[k].select).slice(0, 6)) {
      reset(); lab.scen = s; labMode.enter('play'); tapAll(el('div', {}, labMode.ctxBar()));
    }
    reset(); CFG.hudPos = 'top'; labMode.enter('play'); labMode.ctxBar(); CFG.hudPos = 'body';
    out.errs = LOG.filter(l => l[0] === 'err'); reset(); labMode.enter('play'); return out;`);
  assert.deepEqual(r.errs, []);
  assert.ok(r['play sweep'] > 10 && r['experiment sweep'] > 5, JSON.stringify(r));
});

test('lab dom: each swept axis draws its own plot, a dragged blow and the scrollbar draw, and the scope follows the debug world', () => {
  const r = js(`const out = {};
    for (const k of ['freq', 'dampRate', 'filter', 'easing', 'hitstop', 'gravity', 'scope']) {
      reset(); lab.x = { k }; lab.scen = 'J,J,K'; labMode.enter('experiment'); tick(k === 'hitstop' ? 120 : 3); labMode.render(); out[k] = plotKind(k);
    }
    reset(); lab.x = { k: 'filter' }; labMode.enter('experiment'); for (const f of ['spring', 'damp', 'none']) for (const c of lab.cells) c.w.cfg.filter = f, labMode.render();
    lab.x = { k: 'easing' }; labMode.enter('experiment'); for (const c of lab.cells) c.w.cfg.easing = 'authored'; labMode.render();
    reset(); labMode.enter('gallery'); tick(30); labMode.render(); lab.filter = 'qqqq'; labMode.render(); lab.filter = '';
    out.scroll = labMode.wheel(100); out.at = lab.scroll; lab.drag = { x0: 1, y0: 2, x: 30, y: 40 }; labMode.render(); lab.drag = null;
    reset(); labMode.enter('experiment'); out.noScroll = labMode.wheel(100);
    reset(); labMode.enter('play'); tick(60); DBG = null; drawScope(); DBG = lab.cells[0].w;
    for (const k of Object.keys(SCOPE_SERIES)) { CFG.scopeKind = k; drawScope(); out['scope ' + k] = stats.textContent.split('\\n')[0]; }
    MODE = null; drawScope(); out.other = stats.textContent.split(' ')[0]; MODE = labMode; DBG.adv = 3; drawScope(); DBG.adv = -2; drawScope(); DBG = null; CFG.scopeKind = 'angle';
    lab.cells[0].w.inputs = [{ n: 5, f: 3 }, { n: 6, b: 'J', f: 1 }]; ui.hints = true; labMode.render(); ui.hints = false; labMode.render(); ui.hints = true;
    reset(); labMode.enter('experiment'); lab.cells[0].w.adv = 4; lab.focus = lab.cells[1]; lab.cells[1].over = null; drawCell(lab.cells[1], { x: 0, y: 0, w: 500, h: 300 }, { selected: 'tag', full: false, meter: true });
    drawCell(lab.cells[0], { x: 0, y: 0, w: 200, h: 100 }, { selected: true, full: true, meter: true });
    drawLabel('a=1  bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb  c=3', { x: 0, y: 0, w: 250, h: 100 }, false);
    return out;`);
  assert.deepEqual([r.freq, r.dampRate, r.easing, r.hitstop, r.gravity, r.scope], ['spring', 'spring', 'ease', 'stop', 'move', 'scope']);
  assert.equal(r.scroll, true); assert.ok(r.at > 0); assert.equal(r.noScroll, false);
  assert.equal(r['scope health'], 'you vs dummy — health: P1 (grey) vs P2 (red)');
  assert.equal(r.other, 'play');
});

test('lab dom: the mouse focuses, zooms, breeds, saves attacks, strikes bodies and drags builder fighters', () => {
  const r = js(`const out = {}, M = (t, x, y, e = {}) => labMode.mouse(t, x, y, e);
    reset(); labMode.enter('play'); M('down', 10, 10); M('move', 10, 10); out.play = [lab.zoom, LOG.length];
    reset(); lab.x = { k: 'hitstop' }; labMode.enter('experiment'); M('down', 10, 10); out.pick = [lab.zoom, LOG.at(-1)[0]]; M('down', 10, 10); out.back = lab.zoom;
    M('down', 10, 10, { shiftKey: true }); out.shift = LOG.filter(l => l[0] === 'setCfg').length; lab.zoom = false; M('down', 2, 2); M('move', 2, 2);
    lab.cells[0].tip = 'tip!'; M('move', 10, 10); out.tip = cv.dataset.tip; M('move', 2, 2); out.noTip = cv.dataset.tip;
    out.esc = [labMode.key({ code: 'Escape' }), (lab.zoom = true, labMode.key({ code: 'Escape' })), lab.zoom];
    reset(); lab.kind = 'breed'; labMode.enter('experiment'); M('down', 10, 10); out.breed = LOG.some(l => l[0] === 'breedFrom'); out.hb = labMode.hint();
    reset(); lab.kind = 'attacks'; labMode.enter('experiment'); lab.hover = 0; labMode.render(); lab.cells[0].btns = [{ x: 0, y: 0, w: 900, h: 600, open: true }]; M('down', 10, 10); out.save = LOG.some(l => l[0] === 'saveAttack'); out.ha = labMode.hint();
    reset(); labMode.enter('gallery'); M('down', 10, 10); out.follow = LOG.some(l => l[0] === 'followMove'); out.hg = labMode.hint();
    reset(); lab.kind = 'body'; labMode.enter('experiment'); M('down', 5, 5); out.body = LOG.some(l => l[0] === 'creatorMouse'); creator.expOn = false; labMode.enter('experiment');
    out.bodyEsc = [labMode.key({ code: 'Escape' }), lab.kind];
    reset(); lab.kind = 'impact'; labMode.enter('experiment'); tick(20); labMode.render(); out.hi = labMode.hint();
    const w = lab.cells[0].w, v = w.view, bx = v.ox + w.b.x * v.s, by = labRects()[0].y + labRects()[0].h * 0.6;
    M('move', bx, by); M('down', bx, by); M('move', bx + 50, by); labMode.render(); M('up', bx + 60, by - 20); out.strike = lab.drag;
    M('down', bx, by); M('up', bx, by); M('down', 1, 1); M('up', 1, 1); out.zoomed = lab.zoom;
    M('down', 1, 1, { shiftKey: true }); lab.zoom = false; M('down', 899, 599); M('move', 899, 599);
    lab.cells.forEach(c => delete c.w.view); M('down', 10, 10);
    reset(); lab.scen = 'you vs dummy'; labMode.enter('play'); STAGE = 'builder'; out.hbuild = labMode.hint(); out.ov = labMode.overlay().length;
    tick(2); labMode.render(); const pw = lab.cells[0].w, pv = pw.view, fx = pv.ox + pw.fighters[0].x * pv.s;
    M('move', fx, 100); M('down', fx, 100); M('move', fx + 30, 100); M('up', fx + 30, 100); out.drop = lab.drag;
    M('down', 2, 100); M('move', 2, 100);
    myStore['you vs dummy'] = { p: [{ x: 1 }], props: [] }; M('down', fx, 100); M('up', fx + 30, 100); out.saved = myStore['you vs dummy'].p[0].x; delete myStore['you vs dummy'];
    pw.props.push({ x: 600 }); const px = pv.ox + 600 * pv.s; M('down', px, 100); M('up', px + 5, 100); pw.props.pop();
    delete pw.view; M('down', 10, 10); STAGE = 'compare'; out.cmp = labMode.overlay(); reset(); labMode.enter('play'); return out;`);
  assert.deepEqual(r.play, [false, 0]);
  assert.deepEqual(r.pick, [true, 'setCfg']); assert.equal(r.back, false); assert.equal(r.shift, 1);
  assert.equal(r.tip, 'tip!'); assert.equal(r.noTip, undefined);
  assert.deepEqual(r.esc, [null, true, false]);
  assert.deepEqual({ breed: r.breed, save: r.save, follow: r.follow, body: r.body }, { breed: true, save: true, follow: true, body: true });
  assert.deepEqual(r.bodyEsc, [true, 'sweep']);
  assert.equal(r.strike, null); assert.equal(r.drop, null);
  assert.equal(typeof r.saved, 'number'); assert.notEqual(r.saved, 1);
  assert.deepEqual(r.cmp, ['compare']); assert.equal(r.ov, 1);
  for (const k of ['hb', 'ha', 'hg', 'hi', 'hbuild']) assert.ok(r[k].length > 4, k);
});

test('lab dom: play picks, select screen, shields, blows, send to play, scenario stepping and replay files', async () => {
  const r = js(`const out = {};
    reset(); labMode.enter('play'); const fp = fighterPick(2); fp.act({}, fp); tapAll(FAKE.pop, 0); out.p3 = lab.chars[2];
    const f0 = fighterPick(0); f0.act({}, f0); out.title = FAKE.pop.children[1].textContent;
    lab.scen = Object.keys(SCENARIOS).find(k => SCENARIOS[k].chars) || lab.scen; fighterPick(1).act({}, {}); lab.scen = 'you vs dummy';
    document.body = el('body'); selectScreen(); const back = document.body.children[0]; back.remove = () => { out.removed = true; };
    controls(back).find(c => c.tag === 'card').act({}, {}); back.listeners.mousedown[0]({ target: {} }); back.listeners.mousedown[0]({ target: back });
    SCENARIOS['you vs dummy'].roster = ['stick']; document.body = el('body'); selectScreen(); delete SCENARIOS['you vs dummy'].roster;
    document.body.children[0].remove = () => {}; const fb = controls(document.body).find(c => c.label?.startsWith(':sports_kabaddi:')); fb.act({}, fb);
    const sb = shieldButton(0); for (let i = 0; i < 3; i++) { sb.act({}, sb); refresh(); } out.shield = lab.inv[0];
    const before = lab.chars.slice(0, 2); swapFighters().act({}, {}); out.swapped = [lab.chars[0] === (before[1] ?? null), lab.chars[1] === (before[0] ?? null)];
    reset(); lab.kind = 'impact'; lab.impact = 'ragdoll'; labMode.enter('experiment');
    for (const p of ['light', 'heavy']) for (const s of ['front', 'back']) { lab.blowPower = p; lab.blowSide = s; for (const k of Object.keys(BLOWS)) blow(ragdollWorld(), k); }
    tapAll(el('div', {}, labMode.overlay()));
    reset(); sendToPlay('ai vs ai', 'stick'); out.sent = [lab.scen, lab.chars[1], lab.mode]; sendToPlay('ai vs ai', 'self'); out.self = lab.chars[1];
    reset(); labMode.enter('play'); const s0 = lab.scen; nextScenario(); out.next = lab.scen !== s0; prevScenario(); out.prev = lab.scen; MODE = null; nextScenario(); out.stay = lab.scen; MODE = labMode;
    lab.scen = 'nope'; nextScenario();
    reset(); labMode.enter('play'); tick(1); lab.cells[0].w.log.length = 0; saveReplay(); out.empty = LOG.length;
    const ex = replayExportItem(); refresh(); out.exportOff = ex.disabled; tick(30); refresh(); out.exportOn = ex.disabled; saveReplay();
    const st = stopReplayButton(); refresh(); out.stopOff = st.disabled; out.importLabel = replayImportItem().label;
    const rec = makeReplay(lab.cells[0].w, 'you vs dummy'); FAKE.pick = readReplay(JSON.parse(JSON.stringify(rec)));
    const realPick = pickReplay; pickReplay = then => then(FAKE.pick); loadReplay(); out.pb = !!lab.playback; tick(40); labMode.render(); lab.cells[0].w.desync = 3; labMode.render(); lab.cells[0].w.desync = null;
    lab.cells[0].w.playback.version = 1; lab.cells[0].w.playback.over = true; labMode.render(); saveReplay();
    st.act({}, st); out.stopped = lab.playback; app.mode = 'gallery'; loadReplay(); out.modeTo = LOG.filter(l => l[0] === 'setMode').length; app.mode = 'play'; pickReplay = realPick;
    lab.branch = { reel: { name: 'r' }, n: 3, side: 2, make: () => new World(SCENARIOS['ai vs ai'], {}, 1) }; build(); labMode.render();
    NET = new World(SCENARIOS['ai vs ai'], {}, 1); build(); out.net = lab.cells[0].w === NET; NET = null;
    reset(); lab.tape = [{ t: 0 }]; lab.replay = true; labMode.enter('play'); out.tape = !!lab.cells[0].w.b;
    reset(); labMode.enter('play'); const tr = el('div', {}, trainingCtl()); const [recT, repT] = controls(tr); recT.act({}, recT); out.rec = [lab.rec, lab.replay]; recT.act({}, recT); out.tape2 = Array.isArray(lab.tape);
    reset(); return out;`);
  assert.equal(typeof r.p3, 'string'); assert.ok(r.title.length > 10);
  assert.equal(r.removed, true); assert.equal(r.shield, null); assert.deepEqual(r.swapped, [true, true]);
  assert.deepEqual(r.sent, ['ai vs ai', 'stick', 'play']); assert.equal(r.self, null);
  assert.equal(r.next, true); assert.equal(r.prev, 'you vs dummy'); assert.equal(r.stay, 'you vs dummy');
  assert.equal(r.empty, 0); assert.deepEqual([r.exportOff, r.exportOn, r.stopOff], [true, false, true]);
  assert.equal(r.pb, true); assert.equal(r.stopped, null); assert.equal(r.modeTo, 1); assert.equal(r.net, true); assert.equal(r.tape, true);
  assert.deepEqual(r.rec, [true, false]); assert.equal(r.tape2, true);
  // pickReplay: a broken file, a file that is not a replay, an old version declined and accepted
  const picks = await run(`(async () => { const out = []; const orig = h; let inp;
    h = (tag, props, ...k) => { const e = orig(tag, props, ...k); if (tag === 'input' && props?.type === 'file') { inp = e; e.click = () => {}; } return e; };
    for (const [txt, ask] of [['{', true], ['{"a":1}', true], [JSON.stringify({ ...makeReplay(new World(SCENARIOS['ai vs ai'], {}, 1), 'x'), version: 1 }), false], [JSON.stringify({ ...makeReplay(new World(SCENARIOS['ai vs ai'], {}, 1), 'x'), version: 1 }), true]]) {
      FAKE.notices.length = 0; ASK = ask; let got = null; pickReplay(r => { got = r.version; }); inp.files = [{ text: async () => txt }]; await inp.onchange(); out.push([FAKE.notices[0] || null, got]); }
    h = orig; ASK = true; return JSON.stringify(out); })()`);
  assert.deepEqual(JSON.parse(picks), [['Not a replay file', null], ['Not a replay file', null], [null, null], [null, 1]]);
});
