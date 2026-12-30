'use strict';
// ---------- the lab's mouse (cell clicks, impact strikes, builder drags) and labMode, the mode object app.js runs ----------
function labClick(x, y, e) {
  if (labIs('play')) return;
  if (lab.zoom) { lab.zoom = false; return; }
  const i = hitRect(labRects(), x, y);
  if (i < 0) return;
  const b = lab.cells[i].btns?.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (b) return saveAttack(b.open, lab.cells[i]);
  lab.focus = lab.cells[i];
  if (labIs('gallery')) followMove(lab.focus.move);
  // a pick in a settings experiment also sets those settings (⌘Z undoes it); Shift+click only looks
  if (labIs('experiment') && !e.shiftKey && lab.focus.over) setCfg(lab.focus.over);
  if (labIs('experiment') && bred() && !e.shiftKey) breedFrom(lab.cells[i]); else lab.zoom = true;
}

// impact: drag from a point on a body to strike it there; a plain click is a medium blow from the front
function impactMouse(type, x, y) {
  const d = lab.drag;
  if (type === 'down') {
    const rects = labRects(), i = hitRect(rects, x, y), w = shown()[i]?.w;
    if (!w?.view) return false;
    lab.drag = { w, x0: x, y0: y, x, y };
    cursor('crosshair');
    return true;
  }
  if (!d) { cursor(hitRect(labRects(), x, y) >= 0 ? 'crosshair' : 'default'); return true; }
  Object.assign(d, { x, y });
  if (type === 'up') {
    lab.drag = null;
    const v = d.w.view, wx = (d.x0 - v.ox) / v.s, wy = (d.y0 - v.oy) / v.s;
    let dx = (x - d.x0) / v.s, dy = (y - d.y0) / v.s;
    if (Math.hypot(dx, dy) < 4) { const f = d.w.fighters.reduce((a, b) => Math.abs(b.x - wx) < Math.abs(a.x - wx) ? b : a); dx = -f.dir * 50; dy = -10; }
    if (!d.w.poke(wx, wy, dx, dy) && Math.hypot(dx, dy) < 4) { lab.focus = shown().find(c => c.w === d.w); lab.zoom = !lab.zoom; } // a click off the bodies: focus / back
  }
  return true;
}

// the scenario builder open over play: drag a fighter or a prop on the stage to reposition it (the x slider in the
// builder does the same thing; this is just a quicker way). Dragged live (cheap: just the fighter/prop's x) and only
// written back to the saved scenario (scenChanged, which rebuilds the preview) once the drag ends
function builderMouse(type, x, y) {
  const d = lab.drag, w = lab.cells[0]?.w;
  if (!w?.view) return false;
  const v = w.view, wx = clamp((x - v.ox) / v.s, 20, W - 20);
  const near = () => { let best = null, bd = 40;
    w.fighters.forEach((f, i) => { const dd = Math.abs(f.x - wx); if (dd < bd) { bd = dd; best = { kind: 'fighter', i }; } });
    w.props.forEach((p, i) => { const dd = Math.abs(p.x - wx); if (dd < bd) { bd = dd; best = { kind: 'prop', i }; } });
    return best; };
  if (type === 'down') {
    const hit = near();
    if (!hit) return false;
    lab.drag = { w, ...hit }; cursor('grabbing');
    return true;
  }
  if (!d) { cursor(near() ? 'grab' : 'default'); return true; }
  d.w[d.kind === 'fighter' ? 'fighters' : 'props'][d.i].x = wx;
  if (type === 'up') {
    lab.drag = null; cursor('default');
    const u = myStore[lab.scen], list = u && (d.kind === 'fighter' ? u.p : u.props);
    if (list?.[d.i]) { list[d.i].x = Math.round(wx); scenChanged(); }
  }
  return true;
}
const labMode = {
  enter(m) { lab.mode = LAB_MODES.includes(m) ? m : 'play'; build(); }, // an unknown tab falls back to play, never a lab.mode nothing draws,
  restart: build,
  overlay: () => bodyKind() ? [] : stageOpen() === 'compare' ? [compareView()] : stageOpen() === 'builder' && labIs('play') ? [scenBuilder()] :
    labRagdoll() && lab.cells[0] ? [blowBar(() => lab.cells[0].w, build)] : [],
  worlds: () => bodyKind() ? creator.exp.cells.map(c => c.w) : (labIs('gallery') ? onScreen() : lab.cells).flatMap(c => [c.w, ...(c.extra || [])]),
  clipRects: () => bodyKind() ? creatorMode.clipRects() : (() => { const r = labRects(); return shown().map((c, i) => ({ key: c, r: r[i] })); })(),
  render: () => bodyKind() ? creatorRender() : labRender(),
  ctxBar: labCtx,
  side: () => bodyKind() ? expPanel() : labSide(),
  get open() { return bodyKind() ? ['body experiment'] : labIs('gallery') ? ['move', 'key'] : labIs('play') ? ['netplay', 'presets', 'movelist'] : ['presets']; },
  mouse(type, x, y, e) {
    if (bodyKind()) return creatorMouse(type, x, y, e);
    if (labIs('experiment', 'impact') && !e.shiftKey && impactMouse(type, x, y)) return;
    if (labIs('play') && stageOpen() === 'builder' && builderMouse(type, x, y)) return;
    if (type === 'down') labClick(x, y, e);
    lab.hover = hitRect(labRects(), x, y);
    const tip = shown()[lab.hover]?.tip; // a cell's tip (gallery movements, impacts) shows on hover
    if (tip) canvas.dataset.tip = tip; else delete canvas.dataset.tip;
    cursor(!labIs('play') && (lab.zoom || hitRect(labRects(), x, y) >= 0) ? 'pointer' : 'default');
  },
  wheel(dy) { const ms = maxScroll(); if (!ms) return false; lab.scroll = clamp(lab.scroll + dy * dpr, 0, ms); return true; },
  key(e) {
    if (e.code === 'Escape' && bodyKind()) { lab.kind = 'sweep'; build(); panels(); return true; }
    if (e.code === 'Escape' && lab.zoom) { lab.zoom = false; return true; }
  },
  hint: () => bodyKind() ? 'click a cell: breed around it · Esc: back to sweep'
    : labIs('play') && stageOpen() === 'builder' ? 'drag a fighter or a prop on the stage to reposition it · ' + fightHint()
    : labIs('play') ? fightHint()
    : labIs('experiment', 'impact') ? 'drag on a body: strike it there (direction and length = the blow, long = knockdown) · click a body: a medium blow · click beside: focus / back · Esc back'
    : labIs('experiment') && bred() ? (labIs('experiment', 'attacks') ? 'click a cell: breed around it · its save / edit buttons: keep that attack · Shift+click: focus · Esc back' : 'click a cell: breed around it (and use its values, ⌘Z undoes) · Shift+click: focus · Esc back') : 'click a cell: focus it and use its values (⌘Z undoes) · Shift+click: only focus · Esc back',
};
