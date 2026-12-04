'use strict';
// ---------- context bar: scenario, grid axes, focus ----------
const ctlName = c => c === 'human' ? 'you' : c === 'ai' ? 'AI' : Array.isArray(c) ? 'script' : 'dummy';
function scenTip(s) {
  const who = [s.a, s.b, ...(s.more || []).map(m => m.c)].map(ctlName);
  const script = Array.isArray(s.a) ? `\nscript: ${s.a.map(i => typeof i === 'number' ? i + 's' : i.hold ? `hold ${i.hold} ${i.t}s` : i).join(', ')}` : '';
  return `${who[0]} vs ${who.slice(1).join(' + ')}${s.period ? ` · restarts every ${s.period}s` : ''}${script}`;
}
// who fights, then the scripted tests by topic ([name, icon, tip, test]); a scenario goes in the first group that takes it
const SCEN_GROUPS = [
  ['my scenarios', 'person', 'Built by you in this browser (new scenario, or copy in the builder)', (s, k) => s.user && !BASE_SCENARIOS[k]],
  ['you', 'keyboard', 'You on the keyboard.', s => s.a === 'human'],
  ['engine AI', 'smart_toy', 'The built-in AI walks in and throws random chains.', s => !Array.isArray(s.a) && s.a !== 'human'],
  ['chains', 'timeline', 'Scripted: normals chaining into each other and into specials.', ['jab spam', 'J,J,J', 'K,K', 'J,J,K', 'J,K,K', 'sweep', 'dash punch', 'J→rush', 'J,K→spin', 'sandwich', 'showcase']],
  ['juggles & falls', 'trending_up', 'Scripted: launchers, air combos, knockdowns and getting up.', ['juggle', 'rising', 'chase jump', 'air combo', 'tech', 'tech edge', 'tech inside', 'air recover', 'wall bounce', 'OTG stomp', 'pounce', 'wake-up attack', 'wake-up roll']],
  ['guard & counters', 'shield', 'Scripted: guards, parries, throws and counters.', ['vs guard', 'vs low guard', 'parry', 'just guard', 'push block', 'guard cancel', 'throw', 'back throw', 'throw break', 'break edge', 'break inside', 'catch', 'high counter', 'low counter']],
  ['specials', 'bolt', 'Scripted: specials, projectiles and the roster\'s signature moves.', ['specials (S)', 'super showcase', 'claws stance', 'fireball', 'fireball clash', 'fireball reflect', 'grenade', 'multi shot', 'laser beam', 'flash kick', 'lightning legs', 'turnaround', 'roll through', 'roll back', 'teleport', 'taunt', 'win pose']],
  ['movement', 'directions_run', 'Scripted: walking, jumping, dashes and the 2.5D sidestep.', ['walk', 'jump', 'air kick', 'sidestep', 'ninja flip', 'dash & run']],
  ['weapons', 'swords', 'Scripted: picking up, throwing and clashing weapons.', ['pick up & slash', 'weapon throw', 'disarm', 'weapon clash', 'deflect']],
  ['other tests', 'science', 'Scripted: repeatable inputs, the same fight every loop, ideal for the experiment tab.', s => Array.isArray(s.a)],
];
const scenGroup = k => SCEN_GROUPS.find(([, , , f]) => Array.isArray(f) ? f.includes(k) : f(SCENARIOS[k], k))?.[0];
// current: the picked key, for the popup's "on" highlight and the button's own label (default: the lab's own scenario)
function scenButton(onPick, current = () => lab.scen) {
  const b = button('', 'Choose who fights · scenarios grouped by who fights, scripted tests by topic', (e, b) => {
    const pick = k => { closePop(); onPick(k); }, rows = [];
    const q = h('input', { cls: 'macro', placeholder: 'filter scenarios…', tip: 'Letters of a scenario or group name narrow the list · Enter picks the first one left',
      oninput: () => { const t = q.value.toLowerCase(); for (const [hd, bar, os] of rows) { let any = false; for (const o of os) any = !(o.hidden = !(o.textContent.toLowerCase().includes(t) || hd.textContent.toLowerCase().includes(t))) || any; hd.hidden = bar.hidden = !any; } },
      onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') { const o = rows.flatMap(r => r[2]).find(o => !o.hidden); if (o) pick(o.textContent); } else if (e.key === 'Escape') closePop(); } });
    popup(b, h('div', { cls: 'bar' }, q, button(':add: new scenario', 'A scenario of your own, starting from this one: pick the characters, who controls them (or a script), where they stand and the settings it brings', () => { closePop(); newScen(); })),
      ...SCEN_GROUPS.flatMap(([g, ic, info]) => {
      const os = Object.entries(SCENARIOS).filter(([k]) => scenGroup(k) === g).map(([k, s]) => {
        const o = button(k, scenTip(s), () => pick(k));
        reg(o, () => o.classList.toggle('on', current() === k));
        return o;
      });
      if (!os.length) return [];
      const hd = h('h4', { tip: info }, ...rich(`:${ic}: ${g}`)), bar = h('div', { cls: 'bar' }, os);
      rows.push([hd, bar, os]);
      return [hd, bar];
    }));
    q.focus();
  });
  reg(b, () => { setRich(b, `:sports_kabaddi: ${current()}`); });
  return b;
}
// next/previous scenario hotkeys: step through the same flat order scenButton lists them in (grouped, then as entered)
function stepScenario(d) {
  if (mode() !== labMode) return;
  const list = SCEN_GROUPS.flatMap(([g]) => Object.keys(SCENARIOS).filter(k => scenGroup(k) === g));
  const i = list.indexOf(lab.scen);
  lab.scen = list[(i + d + list.length) % list.length]; lab.playback = lab.branch = null; build(); panels();
}
const prevScenario = () => stepScenario(-1), nextScenario = () => stepScenario(1);
// grid axis: pick a variable (grouped like the side panel) and its range
function axisButton(ax, name) {
  const b = button('', `${name} axis: the variable swept across the cells`, (e, b) => {
    const groups = [];
    for (const s of SCHEMA) {
      if (Array.isArray(s)) groups.push([s[0], []]);
      else if (s.k !== 'scope') groups[groups.length - 1][1].push(s);
    }
    const range = ['lo', 'hi'].map(end => {
      const inp = h('input', { type: 'number', onchange: () => { ax[end] = parseFloat(inp.value); build(); } });
      reg(inp, () => { const s = SPEC[ax.k]; inp.disabled = !s || s.min === undefined; inp.value = inp.disabled ? '' : ax[end] ?? s[end === 'lo' ? 'min' : 'max']; });
      return inp;
    });
    const pick = k => { ax.k = k; ax.lo = SPEC[k]?.min; ax.hi = SPEC[k]?.max; build(); };
    popup(b, name === 'Y' && h('div', { cls: 'bar' }, button('none', 'Only one axis: 9 values of X', () => { pick(''); closePop(); }),
      button(':sports_kabaddi: scenario', `One row per fight: ${AXIS_SCENS.join(' · ')}`, () => { lab.rows = null; pick('scenario'); closePop(); })),
      ...groups.flatMap(([g, vars]) => [h('h4', { textContent: g }), h('div', { cls: 'bar' }, vars.map(s => {
        const o = button(s.k, s.tip, () => pick(s.k));
        reg(o, () => o.classList.toggle('on', ax.k === s.k));
        return o;
      }))]),
      h('h4', { textContent: 'range' }), h('div', { cls: 'bar' }, 'from', range[0], 'to', range[1]));
  });
  reg(b, () => { setRich(b, `${name}: ${ax.k || 'none'}`); });
  return b;
}
// what a cell's own little graph shows: auto (today's default, from the swept axis) or any of these, explicitly -
// health, stun and speed were never otherwise reachable here, only in the debug popup's oscilloscope (same SCOPE_SERIES)
const PLOT_TIPS = { spring: 'Pose filter step response (torso / forearm)', ease: 'Easing curves', stop: 'Hit-stop bars: freeze wanted (outline) vs granted (fill)', move: 'Velocity (black) + height (red)',
  angle: 'Bone angle (cfg.scope): target (grey) vs drawn (red)', health: 'Health: P1 (grey) vs P2 (red)', stun: 'Stun meter: P1 (grey) vs P2 (red)', speed: 'P1 horizontal speed (vx)' };
function plotButton() {
  const b = button('', 'What the cells\' own little graph shows · fuzzy search', (e, anchor) => {
    const list = h('div', { cls: 'plist' });
    const inp = h('input', { cls: 'macro', placeholder: 'plot…', tip: 'Fuzzy search over what a cell\'s little graph can show',
      oninput: fill, onkeydown: ev => { ev.stopPropagation(); if (ev.key === 'Escape') { inp.value = ''; fill(); } } });
    const pick = k => { lab.plot = k; closePop(); build(); };
    function fill() {
      const q = inp.value.trim();
      const shown = [['', 'Auto: from the swept axis (today\'s default)'], ...Object.entries(PLOT_TIPS)]
        .map(([k, tip]) => [paletteRank(q, { name: k || 'auto', tip, kind: '' }), k, tip]).filter(([r]) => r > 0).sort((a, c) => c[0] - a[0]).slice(0, 8);
      list.replaceChildren(...shown.map(([, k, tip]) => h('div', { cls: 'pitem', onmousedown: ev => { ev.preventDefault(); pick(k); } },
        h('b', { textContent: k || 'auto' }), h('span', { cls: 'pt' }, ...rich(tip)))));
    }
    popup(anchor, h('b', { textContent: 'plot' }), inp, list); fill(); inp.focus();
  }, 'mini');
  reg(b, () => setRich(b, `:timeline: ${lab.plot || 'auto'}`));
  return b;
}
const GALLERY_TARGETS = {
  dummy: ['A dummy stands in range: hits, hit stop and advantage', {}],
  whiff: ['Nobody in range: the move whiffs, pure animation', { bx: 720 }],
  ai: ['The engine AI: moves, attacks back', { b: 'ai' }],
};
// training tools (play): record your inputs, then the dummy replays them (mirrored to its facing)
function trainingCtl() {
  const human = () => SCENARIOS[lab.scen].a === 'human';
  const rec = toggle(':fiber_manual_record: rec', 'Record your inputs (from now until you switch it off); the replay dummy then plays them back', () => lab.rec, v => {
    const w = lab.cells[0].w;
    lab.rec = v;
    if (v) { lab.replay = false; w.tape = []; } else { lab.tape = w.tape; w.tape = null; }
  });
  const rep = toggle(':replay: replay', 'The dummy plays your recording in a loop: practise against your own combo or pressure', () => lab.replay, v => { lab.replay = v; build(); });
  reg(rec, () => { rec.disabled = !human(); });
  reg(rep, () => { rep.disabled = !human() || lab.rec || !lab.tape?.length; });
  return [grp('dummy', 'Record your inputs for the dummy to play back', rec, rep)];
}
// the export/import menus' replay items: export the play fight so far (play only), import one to play back (switches to play)
function replayExportItem() {
  const b = button('replay', `Export the play fight so far as a replay file: its inputs, settings and characters, pinned to engine v${ENGINE_VERSION} (other versions play it out differently)`, saveReplay);
  reg(b, () => { b.disabled = app.mode !== 'play' || !lab.cells[0]?.w.log.length; });
  return b;
}
const replayImportItem = () => button('replay', 'Play a saved replay file in play (inputs, settings and characters of a recorded fight). A file from another engine version plays out differently: it asks first, and the top line shows where it goes out of sync', loadReplay);
// the menu bar's replay group: only a loaded replay file needs stopping (picking a scenario already clears it)
function stopReplayButton() {
  const b = button(':close: stop', 'Stop playing this replay file and return to the live fight', () => { lab.playback = null; build(); });
  reg(b, () => { b.disabled = !lab.playback; });
  return b;
}
// the blow controls (impact's ragdoll, the creator's impact preview): what, how hard, from which side, and stand it up again
// under the preview, not the toolbar — it is its own thing to play with, not a setting of the view
// (inPv: the creator/animate split layout, where the preview is only the right-hand pane, not the whole canvas)
function blowBar(w, reset) {
  return h('div', { cls: 'over dock blowbar' },
    dockRow('blow', 'Hit the body with a blow', ...Object.entries(BLOWS).map(([k, [, , tip]]) => button(k, tip, () => blow(w(), k), 'mini'))),
    dockRow('power', 'How hard, and from which side',
      seg(Object.keys(BLOW_POWER), () => lab.blowPower, v => { lab.blowPower = v; }, { light: 'Light blows: power × 0.6', normal: 'The move\'s own power', heavy: 'Heavy blows: power × 1.7' }),
      seg(['front', 'back'], () => lab.blowSide, v => { lab.blowSide = v; }, { front: 'Blows from in front of the body', back: 'Blows from behind it' })),
    dockRow('', '', button(':restart_alt: stand up', 'Put the body back on its feet', reset, 'mini')));
}
// replay files (see makeReplay): download the play fight, or load one and play it in place of the scenario
function saveReplay() {
  const w = lab.cells[0].w, name = lab.playback?.scenario || lab.scen;
  if (!w.log.length) return;
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(makeReplay(w, name))], { type: 'application/json' })),
    download: `${name.replace(/\W+/g, '-')}-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}.replay.json` });
  a.click(); URL.revokeObjectURL(a.href);
}
function loadReplay() { pickReplay(r => { lab.playback = r; lab.branch = null; app.paused = false; if (app.mode === 'play') build(); else setMode('play'); syncAll(); }); }
// a replay file from disk, checked (format, engine version: asks), handed to then
function pickReplay(then) {
  const inp = h('input', { type: 'file', accept: '.json,application/json' });
  inp.onchange = async () => {
    let r;
    try { r = JSON.parse(await inp.files[0].text()); } catch (err) { return notice('Not a replay file', err.message); }
    try { r = readReplay(r); } catch (err) { return notice('Not a replay file', `This JSON file is ${err.message}.`); }
    if (r.version !== ENGINE_VERSION && !await askYes('Open an old replay?', `This replay was recorded with engine v${r.version}; this is v${ENGINE_VERSION}. The simulation changed since, so it will play out differently. Open it anyway?`, ':play_arrow: open')) return;
    then(r);
  };
  inp.click();
}
// the playing replay: engine version, time, and where it went out of sync
function drawPlayback(w) {
  const pb = w.playback, at = pb.at ??= pb.frames.reduce((a, f) => (a.push(a[a.length - 1] + f[0]), a), [0]), t = n => at[Math.min(n, at.length - 1)].toFixed(1);
  const old = pb.version !== ENGINE_VERSION, out = w.desync !== null;
  text(`replay · engine v${pb.version}${old ? ` (this is v${ENGINE_VERSION})` : ''} · ${t(w.log.length)} / ${t(pb.frames.length)} s${out ? ` · out of sync from ${t(w.desync)} s` : pb.over ? ' · matches the recording' : ''}`,
    canvas.width / 2, 20 * dpr, out || old ? RED[0] : '#2e8b57', 12, 'bold', 'center');
}
function sortButton() {
  return button(':sort: sort', 'Reorder the cells once by a metric (they keep running)', (e, b) => popup(b, h('div', { cls: 'bar' },
    Object.entries(METRICS).map(([k, [tip, f]]) => button(k, tip, () => { lab.cells.sort((p, q) => avg(q, f) - avg(p, f)); closePop(); })))));
}
function zoomBack() {
  const back = button(':grid_view: back to grid', 'Show all cells again (Esc)', () => { lab.zoom = false; });
  reg(back, () => { back.hidden = !lab.zoom; });
  return back;
}
function labCtx() {
  if (labIs('gallery')) return [charStancePicker(),
    grp('target', 'What the moves play against', seg(Object.keys(GALLERY_TARGETS), () => lab.target, v => { lab.target = v; build(); }, mapVals(GALLERY_TARGETS, t => t[0]))),
    grp('filter', 'Fuzzy filter by move name: letters in order match (e.g. "lk" finds lowKick)', h('input', { cls: 'macro', value: lab.filter, placeholder: 'fuzzy filter…',
      oninput: e => { lab.filter = e.target.value; lab.scroll = 0; }, onkeydown: e => e.stopPropagation() })),
    showGrp(['meter', 'boxes', 'ghost', 'hud', 'labels'])];
  const els = [];
  if (labIs('play') && lab.branch) els.push(grp('branch', `A branch of the replay "${lab.branch.reel.name}" from ${lab.branch.n} frames in: you play P${lab.branch.side}`,
    button(':history: keep', 'Keep this branch: back to the replay tab, compared with its reel', keepBranch), button(':close: drop', 'Drop the branch: back to the normal fight', dropBranch)));
  if (labIs('experiment')) els.push(grp('experiment', 'What the nine cells compare', seg(Object.keys(BREED_TIPS), () => lab.kind, v => { lab.kind = v; build(); panels(); }, BREED_TIPS)));
  if ((lab.kind !== 'attacks' && lab.kind !== 'impact' && lab.kind !== 'body') || labIs('play')) els.push(grp('scenario', 'Who fights', scenButton(k => { lab.scen = k; lab.playback = lab.branch = null; build(); panels(); })));
  if (labIs('play') && !SCENARIOS[lab.scen]?.user) els.push(grp('fighters', 'Who fights: P1 (you), P2 and any extra fighters of the scenario, each any character; unset = the one being edited (P3 on: as P2)',
    SCENARIOS[lab.scen]?.select ? button(':sports_kabaddi: select screen', 'Open the character-select screen for this scenario', selectScreen) : null,
    fighterPick(0), shieldButton(0), swapFighters(), fighterPick(1), shieldButton(1), Array.from({ length: fighterCount(SCENARIOS[lab.scen]) - 2 }, (_, i) => [fighterPick(i + 2), shieldButton(i + 2)])));
  if (labIs('play') && SCENARIOS[lab.scen]?.waves) els.push(grp('waves', SPEC.waves.tip + ' Changing it starts over at wave 1',
    seg(SPEC.waves.opts, () => CFG.waves, v => { setCfg({ waves: v }); mode().restart(); }, SPEC.waves.optTips),
    toggle(':casino: mixed', SPEC.waveMix.tip, () => CFG.waveMix, v => { setCfg({ waveMix: v }); mode().restart(); })));
  if (labIs('play') && SCENARIOS[lab.scen]?.rumble) els.push(grp('rumble', 'How many are in the ring and when a new one runs in; see the Rumble settings for the rest',
    toggle(':casino: mixed', SPEC.rumbleMix.tip, () => CFG.rumbleMix, v => { setCfg({ rumbleMix: v }); mode().restart(); })));
  if (labIs('experiment') && bred()) els.push(...breedCtx());
  else if (labIs('experiment', 'compare')) els.push(grp('sides', 'The settings of the two cells (the compare panel lists what differs)', cmpSource('a'), cmpSource('b')), zoomBack());
  else if (bodyKind()) { /* its controls are the side panel, expPanel() */ }
  else if (labIs('experiment', 'impact')) els.push(
    grp('kind', 'The nine scripted hits, or one body alone to strike', seg(['hits', 'ragdoll'], () => lab.impact, v => { lab.impact = v; build(); panels(); },
      { hits: 'Nine scripted hits on the character, struck by the stick fighter', ragdoll: 'One body alone, no attacker: strike it low, mid, high… with the buttons, or drag on it' },
      v => v === 'hits' ? ':grid_view: hits' : ':accessibility_new: ragdoll')),
    grp('falls', SPEC.falls.tip, seg(SPEC.falls.opts, () => CFG.falls, v => setCfg({ falls: v }), SPEC.falls.optTips)),
    showGrp(['meter', 'boxes', 'hud', 'labels'], lab.impact === 'ragdoll' ? null : toggle(':person_off: no attacker', 'Hide the attacker: only the struck body, its blows still land the same way (and drags strike it unobstructed)', () => lab.solo, v => { lab.solo = v; build(); })), zoomBack());
  else if (labIs('experiment')) {
    const adopt = button(':check: use these values', 'Copy the focused cell\'s values into the settings (side panel)', () => setCfg(lab.focus.over));
    const back = zoomBack();
    reg(adopt, () => { adopt.hidden = !lab.zoom; });
    els.push(grp('axes', 'The variables swept across the cells', axisButton(lab.x, 'X'), axisButton(lab.y, 'Y'), plotButton()),
      grp('tests', 'Ready-made comparisons', button(':science: tests :expand_more:', 'Ready-made comparisons: collision modes, chain rules, combo effects, planes', (e, tb) => popup(tb, h('div', { cls: 'bar col', onclick: closePop }, button(':target: collision test', 'Every hitTest mode (columns) on three fights (rows): compare hits and whiffs of the collision modes', () => {
        Object.assign(lab.x, { k: 'hitTest' }); Object.assign(lab.y, { k: 'scenario' }); lab.rows = null; build();
      }),
      button(':sync_alt: cancel test', `Every chain rule (columns) on combo fights (rows: ${CANCEL_SCENS.join(' · ')}): what each rule lets through; the meter shows cancel windows in purple`, () => {
        Object.assign(lab.x, { k: 'chains' }); Object.assign(lab.y, { k: 'scenario' }); lab.rows = CANCEL_SCENS; lab.meter = true; build();
      }),
      button(':auto_awesome: combo fx test', 'One cell per combo escalation (longer pauses, growing shake, faster attacks, faster game…) on the air combo: pick the feel, then copy its values', () => {
        Object.assign(lab.x, { k: 'comboFx' }); lab.y.k = ''; lab.scen = 'air combo'; build();
      }),
      button(':view_in_ar: 2.5D test', `Every plane (columns: 2D, lanes, belt) on depth fights (rows: ${PLANE_SCENS.join(' · ')}): sidesteps dodge, flips, dashes, AI lining up`, () => {
        Object.assign(lab.x, { k: 'plane' }); Object.assign(lab.y, { k: 'scenario' }); lab.rows = PLANE_SCENS; build();
      }),
      button(':timer: window edge test', `lastFrame off and on (columns) on presses one frame inside the tech window and on its last frame (rows: ${EDGE_SCENS.join(' · ')}): off, the edge press is too late (THROW, no TECH); on, it still counts (BREAK, TECH)`, () => {
        Object.assign(lab.x, { k: 'lastFrame' }); Object.assign(lab.y, { k: 'scenario' }); lab.rows = EDGE_SCENS; build();
      }))))), adopt, back);
  }
  if (labIs('experiment') && lab.kind !== 'attacks' && lab.kind !== 'impact' && lab.kind !== 'body') els.push(grp('stats', 'How the cells are measured and ordered',
    seg([1, 3, 5], () => lab.seeds, v => { lab.seeds = v; build(); }, { 1: 'One fight per cell', 3: 'Each cell fought with 3 seeds; stats averaged (AI fights differ per seed)', 5: '5 seeds per cell, averaged' }, v => `${v} seed${v > 1 ? 's' : ''}`),
    sortButton()));
  if (!(labIs('experiment', 'impact'))) els.push(showGrp(['meter', ...labIs('play') ? ['inputs'] : [], 'boxes', 'ghost', 'hud', 'labels', 'timer']));
  // compare settings only in experiment (it drives its own compare kind); play just gets its scenario builder, if it has one
  const panelNames = [...labIs('experiment') && lab.kind !== 'impact' && lab.kind !== 'body' ? ['compare'] : [], ...labIs('play') ? ['builder'] : []];
  if (panelNames.length) els.push(panelsGrp(panelNames, { compare: CMP_PANEL_TIP, builder: BUILDER_TIP }));
  if (labIs('play')) els.push(...trainingCtl(),
    grp('theater', 'No toolbars, no side panel, just the fight — for streaming or recording (Esc, or the key again, leaves it); health bars, frame meter, timer and labels are set in the show group',
      toggle(':crop_landscape: theater', 'Theater mode: no toolbars, no side panel, just the fight, and tries for fullscreen' + keyTip('theater') + ' (Esc, or the key again, leaves it)',
        () => app.theater, setTheater),
      seg(SPEC.hudPos.opts, () => CFG.hudPos, v => setCfg({ hudPos: v }), SPEC.hudPos.optTips, v => v === 'top' ? ':vertical_align_top: top' : ':person: body'),
      CFG.hudPos === 'top' ? SHOW.hudNames() : null));
  return els;
}
