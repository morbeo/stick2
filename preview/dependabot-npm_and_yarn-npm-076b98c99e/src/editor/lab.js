'use strict';
// ---------- fight modes: play / grid (parameter sweep) / gallery (every move); each cell is an independent World ----------
// the lab's state, view and cell building; its tables are in lab-data.js, render in lab-draw.js, context bar in lab-ctx.js, mouse and labMode in lab-input.js
const canvas = $('c'), ctx = canvas.getContext('2d');
const cursor = c => { if (canvas.style.cursor !== c) canvas.style.cursor = c; }; // the mouse cursor follows what is under it
let dpr = 1;
const lab = { mode: 'play', scen: 'you vs dummy', rows: null, x: { k: 'hitstop' }, y: { k: '' }, cells: [], cols: 1, focus: null, zoom: false, kind: 'sweep',
  seeds: 1, tape: null, rec: false, replay: false, target: 'dummy', playback: null, chars: [null, null], inv: [], impact: 'hits', blowPower: 'normal', blowSide: 'front', filter: '',
  plot: '' }; // what a cell's own little graph shows; unset (auto) keeps today's behavior, picked from the swept axis
layFlag(lab, 'meter'); layFlag(lab, 'inputs'); // per tab, in the layout
const newWorld = (...a) => Object.assign(new World(...a), { loop: app.loop });

// n values across [lo, hi] snapped to the slider step; categorical vars just take their options
// 'scenario' (Y only) runs each row on a different scripted fight
function axisValues(ax, n) {
  const s = SPEC[ax.k];
  if (ax.k === 'scenario') return (lab.rows || AXIS_SCENS).filter(k => SCENARIOS[k]); // a row can go stale (its "my scenario" deleted)
  if (ax.k === 'comboFx') return Object.keys(COMBO_FX);
  if (s.opts) return s.opts;
  if (typeof s.v === 'boolean') return [false, true];
  const lo = isNaN(ax.lo) ? s.min : ax.lo, hi = isNaN(ax.hi) ? s.max : ax.hi;
  return Array.from({ length: n }, (_, i) => +(Math.round((lo + (hi - lo) * i / (n - 1)) / s.step) * s.step).toFixed(4));
}

const ragdollWorld = (ch = currentChar()) => newWorld({ a: 'dummy', b: 'dummy', ax: 330, bx: 400, period: 0, init: w => { w.a.hidden = true; } }, {}, 7, [CHARS.stick, ch]);
function blow(w, k) {
  const [mv, share] = BLOWS[k], vic = w.b, P = vic.body(), sc = BLOW_POWER[lab.blowPower], side = lab.blowSide === 'front' ? -vic.dir : vic.dir;
  const { keys, next, lunge, hit, style, cancel, ...m0 } = typeof mv === 'string' ? CHARS.stick.moves[mv] : mv;
  const m = { ...m0, damage: 0, power: m0.power * sc, knock: (m0.knock || 0) * sc, launch: (m0.launch || 0) * sc };
  const bones = vic.ch.bones.filter(b => b.role !== 'weapon'), ys = bones.flatMap(b => [P[b.id][1], P[b.parent || 'hip'][1]]);
  const top = Math.min(...ys), y = vic.y - share * (vic.y - top), mid = b => b.shape === 'circle' ? P[b.id] : P[b.parent || 'hip'].map((v, i) => (v + P[b.id][i]) / 2);
  const bone = bones.reduce((a, b) => Math.abs(mid(b)[1] - y) < Math.abs(mid(a)[1] - y) ? b : a);
  if (k === 'K.O.') vic.hp = 1, m.damage = 1;
  w.strike(vic, bone, mid(bone), m, side);
}

const bred = () => lab.kind === 'breed' || lab.kind === 'attacks'; // the experiment kinds that breed cells (sweep and compare set settings)
// the lab's view is lab.mode (play | gallery | experiment) and, in experiment, lab.kind (what the nine cells compare; impact has
// lab.impact on top). labIs(mode, ...kinds) asks one question of it, so the combinations read the same everywhere.
const LAB_MODES = ['play', 'gallery', 'experiment'];
const labIs = (mode, ...kinds) => lab.mode === mode && (!kinds.length || kinds.includes(lab.kind));
const labRagdoll = () => labIs('experiment', 'impact') && lab.impact === 'ragdoll';
const bodyKind = () => labIs('experiment', 'body'); // vary body: creator.js's own expOn grid, reused as-is
// the experiment kinds whose cells are fights under different settings (attacks, impact and body vary something else)
const settingsKind = () => labIs('experiment') && !['attacks', 'impact', 'body'].includes(lab.kind);
// the app is on the lab in one of these modes (the tab can be another one, then lab.mode is only remembered)
const inLab = (...modes) => mode() === labMode && modes.includes(lab.mode);
// a gallery cell builds its fight when it is needed (scrolled into view) and drops it off screen, so it never runs a stale character
const lazyCell = (mk, c) => Object.defineProperty(c, 'w', { get() { return this._w ??= mk(); }, enumerable: true });
function build() {
  const scen = SCENARIOS[lab.scen];
  lab.cells = []; lab.cols = 3; lab.zoom = false; lab.scroll = 0;
  // vary body (a character-editor feature) lives here as a kind now; leaving it turns its own expOn flag back off,
  // so a later visit to the character tab itself doesn't still show its grid
  if (!bodyKind()) creator.expOn = false;
  if (labIs('play')) {
    const replay = lab.replay && lab.tape?.length && scen.a === 'human';
    lab.cells.push({ w: netWorld() || (lab.branch ? lab.branch.make() : lab.playback ? Object.assign(replayWorld(lab.playback), { loop: app.loop }) : newWorld(withInv(replay ? { ...scen, b: { tape: lab.tape } } : scen), {}, 1, playChars())) }); // an online match's world while it lasts (netui.js)
    lab.cells[0].w.sfx = playSound; lab.cols = 1;
  }
  else if (labRagdoll()) { lab.cells.push({ w: ragdollWorld() }); lab.cols = 1; }
  else if (labIs('experiment', 'impact')) for (const [k, [tip, s]] of Object.entries(IMPACTS))
    lab.cells.push({ w: newWorld({ b: 'dummy', period: 3, ...s, init: w => { s.init?.(w); w.a.hidden = lab.solo; } }, {}, 7, [CHARS.stick, currentChar()]), label: k, tip });
  else if (bodyKind()) { // nine body variations (creator.js's own buildExp/expPanel; its cells, render and side panel are reused as-is)
    if (!creator.expOn) { creator.expOn = true; creator.exp.kind = 'body'; creator.exp.parent = null; }
    buildExp();
  }
  else if (labIs('gallery')) {
    for (const m of galleryMoves()) lab.cells.push(lazyCell(() => newWorld({ ...galleryScen(m, undefined, currentChar().moves[m]), ...GALLERY_TARGETS[lab.target][1] }), { move: m, label: m }));
    for (const [k, [tip, s]] of Object.entries(MOVEMENTS)) lab.cells.push(lazyCell(() => newWorld({ period: 2.4, ...s }), { motion: true, label: k, tip: `${k}: ${tip}` }));
  }
  else if (bred()) lab.cells = lab.kind === 'breed' ? breedCells() : attackCells();
  else if (labIs('experiment', 'compare')) { // the same seed in both: only the settings differ
    lab.cols = 2;
    for (const s of ['a', 'b']) { const over = cmpCfg(cmp[s]); lab.cells.push({ w: newWorld(scen, over, 7), over, label: `${s.toUpperCase()} · ${cmp[s].name}` }); }
  }
  else {
    const xs = axisValues(lab.x, lab.y.k ? 3 : 9), ys = lab.y.k ? axisValues(lab.y, 3) : [null];
    if (lab.y.k) lab.cols = xs.length;
    for (const yv of ys) for (const xv of xs) {
      const fx = lab.x.k === 'comboFx', over = fx ? { ...FX_OFF, ...COMBO_FX[xv] } : { [lab.x.k]: xv }, sy = lab.y.k === 'scenario';
      if (lab.y.k && !sy) over[lab.y.k] = yv;
      // same seed everywhere: every cell replays the identical fight, only the swept values differ
      lab.cells.push({ w: newWorld(sy ? SCENARIOS[yv] : scen, over, 7), over,
        label: (fx ? xv : Object.entries(over).map(([k, v]) => `${k}=${fmt(v)}`).join('  ')) + (sy ? `  ${yv}` : '') });
    }
  }
  // extra seeds: the same cell fought again with other random rolls (AI, sparks); the stats average them
  if (settingsKind() && lab.seeds > 1)
    for (const c of lab.cells) c.extra = Array.from({ length: lab.seeds - 1 }, (_, i) => newWorld(c.w.scen, c.over, 8 + i));
  lab.focus = lab.cells[0];
}

// rects of n cells in cols columns inside area (device px); with minH the cells keep at least that height and scroll
function cellRects(n, cols, area, minH = 0, scroll = 0) {
  const rows = Math.ceil(n / cols), g = n > 1 ? 4 * dpr : 0;
  const cw = (area.w - g * (cols + 1)) / cols, ch = Math.max(minH, (area.h - g * (rows + 1)) / rows);
  return Array.from({ length: n }, (_, i) => ({ x: area.x + g + (i % cols) * (cw + g), y: area.y + g + Math.floor(i / cols) * (ch + g) - scroll, w: cw, h: ch }));
}
const fullArea = () => ({ x: 0, y: 0, w: canvas.width, h: canvas.height });
// the lab's cells; the gallery keeps its cells readable and scrolls (mouse wheel) instead of shrinking them
const labRects = (n = shown().length) => cellRects(n, lab.zoom ? 1 : lab.cols, fullArea(), labIs('gallery') && !lab.zoom ? 190 * dpr : 0, lab.zoom ? 0 : lab.scroll);
const maxScroll = () => { const r = labRects(); return r.length ? Math.max(0, r[r.length - 1].y + r[r.length - 1].h + lab.scroll + 4 * dpr - canvas.height) : 0; };
const shown = () => lab.zoom ? [lab.focus] : labIs('gallery') && lab.filter.trim() ? lab.cells.filter(c => fuzzy(lab.filter, c.label)) : lab.cells;
// the shown cells whose rect is on the canvas: only these are drawn, and in the gallery only these run
const onScreen = () => { const r = labRects(); return shown().filter((c, i) => r[i].y + r[i].h > 0 && r[i].y < canvas.height); };
const hitRect = (rects, x, y) => rects.findIndex(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);

// play's fighters: P1, P2, P3… by name, null = the character being edited (P3 on: the same as P2); a scenario's own chars win
const pickName = i => CHARS[lab.chars[i]] ? lab.chars[i] : i >= 2 ? pickName(1) : CURRENT;
const playChars = () => lab.chars.some(Boolean) ? Array.from({ length: Math.max(2, lab.chars.length) }, (_, i) => CHARS[pickName(i)]) : null;
// jump into Play with this scenario, the character being edited as P1 and opponent (a name, or 'self'/null for none) as P2 -
// lets any preview's "send to play" button hand its matchup over to Play's full toolset (recording, replay, builder…)
function sendToPlay(scen, opponent = null) {
  lab.chars[0] = null; lab.chars[1] = opponent && opponent !== 'self' ? opponent : null;
  lab.scen = scen; lab.playback = lab.branch = null; setMode('play'); build(); panels();
}
// how many fighters the scenario starts with (waves, survival, rumble: you and the first enemy, P2)
const fighterCount = s => s.waves || s.survival || s.rumble ? 2 : 2 + (s.more?.length || 0);
function fighterPick(i) {
  const set = v => { lab.chars[i] = v; build(); }, cv = h('canvas'), name = () => pickName(i);
  const who = i === 0 ? 'the fighter you play (the left one)' : i === 1 ? 'the opponent' : 'an extra fighter (unset: the same as P2)';
  const b = button('', `P${i + 1}: ${who} · click: pick from every character`, (e, el) => popup(el,
    h('b', { textContent: `P${i + 1}` }), h('p', { textContent: SCENARIOS[lab.scen].chars ? 'This scenario brings its own fighters; the pick applies to the others.' : `Who fights as P${i + 1}` }),
    h('div', { cls: 'bar' }, toggle(i >= 2 ? ':content_copy: as P2' : ':edit: editor', i >= 2 ? 'The same character as P2' : `Follow the character being edited (now ${CURRENT})`, () => !lab.chars[i], () => { closePop(); set(null); }),
      button(':casino: random', 'A random character from the roster', () => { closePop(); const ks = rosterKeys(); set(ks[Math.floor(Math.random() * ks.length)]); }),
      i ? button(':content_copy: mirror', 'The same character as P1', () => { closePop(); set(lab.chars[0]); }) : null),
    h('div', { cls: 'cards' }, rosterKeys().map(k => charCard(k, set, k => name() === k && !!lab.chars[i])))));
  b.classList.add('fpick');
  reg(b, () => { b.replaceChildren(cv, h('span', { textContent: `P${i + 1} ${name()}` })); drawThumb(cv, CHARS[name()], undefined, 20, 22); });
  return b;
}
// a scenario flagged select (the builder's "select screen" toggle): a full-screen picker for P1 and P2 over its roster
// (empty roster = every character), instead of the small per-slot popup. Confirm sets lab.chars like fighterPick does
function selectScreen() {
  const scen = SCENARIOS[lab.scen], roster = scen.roster?.length ? scen.roster : rosterKeys();
  const picks = [lab.chars[0], lab.chars[1]];
  const box = h('div', { cls: 'pop modal' });
  const end = () => { back.remove(); lab.chars[0] = picks[0] ?? null; lab.chars[1] = picks[1] ?? null; build(); };
  const render = () => box.replaceChildren(h('b', { textContent: 'select your fighter' }),
    h('p', {}, ...rich('P1 is you, P2 the opponent (any extra fighter keeps its own pick).')),
    ...[0, 1].map(i => h('div', {}, h('h4', { textContent: `P${i + 1}` }),
      h('div', { cls: 'cards' }, roster.map(k => charCard(k, v => { picks[i] = v; render(); }, k => (picks[i] ?? pickName(i)) === k))))),
    h('div', { cls: 'bar' }, button(':sports_kabaddi: fight!', 'Start the fight with these fighters', end)));
  const back = h('div', { cls: 'modalback' }, box);
  back.addEventListener('mousedown', e => { if (e.target === back) end(); });
  document.body.append(back); render();
}
// play's shields: invulnerability per fighter (null, nodamage, untouchable), put in the scen as the fighters' overrides so replays keep it
const INV_OPTS = [null, 'nodamage', 'untouchable'];
const withInv = s => s.user || !lab.inv.some(Boolean) ? s : { ...s, ...lab.inv[0] && { aover: { ...s.aover, inv: lab.inv[0] } }, ...lab.inv[1] && { bover: { ...s.bover, inv: lab.inv[1] } },
  ...s.more && { more: s.more.map((m, i) => lab.inv[i + 2] ? { ...m, over: { ...m.over, inv: lab.inv[i + 2] } } : m) } };
function shieldButton(i) {
  const b = button('', '', () => { lab.inv[i] = INV_OPTS[(INV_OPTS.indexOf(lab.inv[i] ?? null) + 1) % 3]; build(); }, 'tog');
  reg(b, () => { const v = lab.inv[i];
    setRich(b, v ? `:shield: ${v === 'nodamage' ? 'no damage' : 'untouchable'}` : ':shield:'); b.classList.toggle('on', !!v);
    b.dataset.tip = `P${i + 1}'s shield, now ${v === 'nodamage' ? 'no damage: hit reactions, but no health lost' : v ? 'untouchable: nothing hits it' : 'off'} · click: off → no damage → untouchable`; });
  return b;
}
const swapFighters = () => button(':swap_horiz:', 'Swap the characters of P1 and P2 (the fight restarts)', () => { [lab.chars[0], lab.chars[1]] = [lab.chars[1] ?? null, lab.chars[0] ?? null]; build(); });
