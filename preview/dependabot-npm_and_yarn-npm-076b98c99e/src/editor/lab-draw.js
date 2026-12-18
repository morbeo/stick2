'use strict';
// ---------- the lab's render: cells, labels, stats, frame meter, input strip, cell plots and the debug oscilloscope ----------
function clear() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ddd7cb'; ctx.fillRect(0, 0, canvas.width, canvas.height);
}
// one cell: arena, then (small cells) a plot strip, label and stats. selected = red frame (a string = its tag)
function drawCell(c, r, { full = false, plot = true, selected = false, meter = false } = {}) {
  const ph = plot ? Math.round(r.h * 0.24) : 0;
  ctx.fillStyle = '#f3f0e8'; ctx.fillRect(r.x, r.y, r.w, r.h);
  c.w.render(ctx, { ...r, h: r.h - ph }, full, c.shot);
  if (plot) {
    const pr = { x: r.x + 6 * dpr, y: r.y + r.h - ph, w: r.w - 12 * dpr, h: ph - 5 * dpr };
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
    drawPlot(c, pr);
  }
  if (selected) { // red frame + a tag in the corner
    ctx.strokeStyle = RED[0]; ctx.lineWidth = 4 * dpr;
    ctx.strokeRect(r.x + 2 * dpr, r.y + 2 * dpr, r.w - 4 * dpr, r.h - 4 * dpr);
    const tag = typeof selected === 'string' ? selected : 'selected', tw = (tag.length * 7 + 12) * dpr;
    ctx.fillStyle = RED[0]; ctx.fillRect(r.x + r.w - tw - 2 * dpr, r.y + 2 * dpr, tw, 16 * dpr);
    text(tag, r.x + r.w - tw / 2 - 2 * dpr, r.y + 14 * dpr, '#fff', 11, 'bold', 'center');
  }
  const ly = c.label && CFG.labels ? drawLabel(c.label, r, full) : r.y + 16 * dpr;
  if (meter) drawMeter(c.w, { x: r.x + 6 * dpr, y: r.y + r.h - ph - (full ? 40 : 16) * dpr, w: r.w - 12 * dpr, h: (full ? 30 : 10) * dpr }, full);
  if (!full && CFG.labels) text(cellStats(c), r.x + 8 * dpr, ly + 14 * dpr, '#999', r.w < 260 * dpr ? 9 : 11);
}
// the label's parts (split on double spaces, e.g. k=v pairs) wrapped to the cell width, smaller in small cells; returns the last line's y
function drawLabel(label, r, full) {
  const size = full || r.w > 360 * dpr ? 12 : r.w > 220 * dpr ? 10 : 9, cw = 0.62 * size * dpr, max = Math.max(4, Math.floor((r.w - 16 * dpr) / cw));
  const lines = [];
  for (const p of label.split(/\s{2,}/)) {
    const part = p.length > max ? p.slice(0, max - 1) + '…' : p, last = lines.length - 1;
    if (last >= 0 && lines[last].length + 2 + part.length <= max) lines[last] += '  ' + part; else lines.push(part);
  }
  const lh = (size + 3) * dpr, y0 = r.y + (size + 4) * dpr;
  ctx.fillStyle = 'rgba(243,240,232,0.8)';
  ctx.fillRect(r.x + 4 * dpr, r.y + 4 * dpr, Math.max(...lines.map(l => l.length)) * cw + 8 * dpr, lines.length * lh + 2 * dpr);
  lines.forEach((l, i) => text(l, r.x + 8 * dpr, y0 + i * lh, '#444', size, 'bold'));
  return y0 + (lines.length - 1) * lh;
}
// hits / whiffs / frozen % (averaged over the cell's seeds) and the last hit's frame advantage
const METRICS = {
  hits: ['Most hits first', w => w.hits], whiffs: ['Most whiffs first', w => w.whiffs],
  frozen: ['Most time in hit stop first', w => w.frozenT / (w.simT || 1)], adv: ['Best frame advantage first', w => w.adv ?? -99],
};
const avg = (c, f) => { const ws = [c.w, ...(c.extra || [])]; return ws.reduce((s, w) => s + f(w), 0) / ws.length; };
function cellStats(c) {
  const n = v => c.extra ? v.toFixed(1) : v, w = c.w;
  return `frozen ${Math.round(100 * avg(c, METRICS.frozen[1]))}%  ${n(avg(c, METRICS.hits[1]))} hits  ${n(avg(c, METRICS.whiffs[1]))} whiffs` +
    (w.blocks ? `  ${w.blocks} blocked` : '') + (w.parries ? `  ${w.parries} parried` : '') +
    (w.adv === null ? '' : `  ${w.adv >= 0 ? '+' : ''}${w.adv}f`);
}
// frame meter: one column per frame, newest on the right; top row = left fighter, bottom = right fighter
const METER_COLS = { idle: null, air: '#cfd8e0', move: '#b3a79a', startup: '#3a9d5d', active: '#c0392b', recovery: '#2c6fb0', cancel: '#8e44ad', hit: '#e6b422', block: '#7fb3d5', dizzy: '#e67e22', down: '#e8dcb5', stop: '#fff' };
const METER_TIPS = 'frame meter: green startup · red active · blue recovery · purple cancel window · yellow hitstun · light blue blockstun · orange dizzy · pale knocked down · white hit stop · grey air / other';
// c: the canvas context (another one: the replay editor's export)
function drawMeter(w, r, full, c = ctx) {
  const fs = w.hist.fs, n = full ? 120 : 60, cw = r.w / n, rh = r.h / 2 - dpr;
  c.fillStyle = '#0000000d'; c.fillRect(r.x, r.y, r.w, r.h);
  fs.slice(-n).forEach((st, i) => st.forEach((s, j) => {
    if (!METER_COLS[s]) return;
    c.fillStyle = METER_COLS[s];
    c.fillRect(r.x + (n - Math.min(n, fs.length) + i) * cw, r.y + j * (rh + 2 * dpr), Math.max(dpr, cw - (full ? dpr : 0)), rh);
  }));
  if (full && ui.hints && c === ctx) text(METER_TIPS, r.x, r.y - 4 * dpr, '#aaa', 10);
}
// input display: the human's last inputs in numpad notation, newest on top, with how many frames each was held
function drawInputs(w, x, y, c = ctx) {
  [...w.inputs].reverse().slice(0, 16).forEach((e, i) =>
    text(`${e.n}${e.b ? ' ' + e.b : ''}`.padEnd(6) + String(e.f).padStart(3), x, y + i * 14 * dpr, e.b ? '#c0392b' : '#888', 11, e.b ? 'bold' : '', 'left', c));
}
function labRender() {
  clear();
  lab.scroll = clamp(lab.scroll, 0, maxScroll()); // the canvas or the column count may have changed
  const cells = shown(), play = labIs('play'), onImpact = labIs('experiment', 'impact'), rag = onImpact && lab.impact === 'ragdoll', rects = labRects(cells.length);
  if (labIs('gallery') && !cells.length) text('no move matches the filter', canvas.width / 2, canvas.height / 2, '#999', 13, '', 'center');
  cells.forEach((c, i) => !(rects[i].y + rects[i].h > 0 && rects[i].y < canvas.height) ? delete c._w : drawCell(c, rects[i], { full: play || rag, plot: !play && !onImpact, meter: lab.meter,
    selected: !play && !rag && !lab.zoom && (labIs('experiment') && bred() ? c.parent && 'parent'
      : c.over ? Object.entries(c.over).every(([k, v]) => CFG[k] === v) && 'current settings' : c === lab.focus && 'focused') }));
  if (labIs('experiment', 'attacks') && !lab.zoom) cells.forEach((c, i) => { c.btns = null; if (i === lab.hover) drawCellButtons(c, rects[i]); });
  if (play && cells[0]) refreshMovelist(cells[0].w.a); // live: a mid-fight stance switch updates the side panel's movelist, not just on the next click
  if (play && lab.inputs && cells[0].w.ctl[0] === 'human') drawInputs(cells[0].w, 10 * dpr, 60 * dpr);
  if (play && cells[0].w.playback) drawPlayback(cells[0].w);
  if (play && lab.branch) text(`branch of ${lab.branch.reel.name} · you are P${lab.branch.side} · restart: back to the fork · keep it in the toolbar`, canvas.width / 2, 20 * dpr, '#b9770e', 12, 'bold', 'center');
  const d = lab.drag;
  if (d) { // the blow being dragged: from the struck point, its direction and strength
    ctx.strokeStyle = RED[0]; ctx.lineWidth = 3 * dpr; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(d.x0, d.y0); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x0, d.y0, 5 * dpr, 0, 7); ctx.fillStyle = RED[0]; ctx.fill();
  }
  const ms = maxScroll();
  if (ms > 0) { // scrollbar
    const h = canvas.height * canvas.height / (canvas.height + ms);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(canvas.width - 5 * dpr, lab.scroll / ms * (canvas.height - h), 3 * dpr, h);
  }
}

function text(s, x, y, col, size, weight = '', align = 'left', c = ctx) {
  c.fillStyle = col; c.textAlign = align;
  c.font = `${weight} ${size * dpr}px ui-monospace, Menlo, monospace`;
  c.fillText(s, x, y);
  c.textAlign = 'left';
}
function series(c, arr, r, lo, hi, col, len = arr.length) {
  c.strokeStyle = col; c.lineWidth = 1.5 * dpr; c.beginPath();
  arr.forEach((v, i) => c.lineTo(r.x + i / (len - 1) * r.w, r.y + r.h - (clamp(v, lo, hi) - lo) / (hi - lo) * r.h));
  c.stroke();
}
function hline(r, lo, hi, v) {
  const y = r.y + r.h - (v - lo) / (hi - lo) * r.h;
  ctx.strokeStyle = '#ddd'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
}

// unit step through the pose filter: how a joint chases a new target with this cell's settings
function stepResponse(cfg, depth) {
  const so = new SecondOrder(0), out = [];
  let d = 0;
  for (let i = 0; i < 90; i++) {
    const dt = 1 / 120;
    if (cfg.filter === 'spring') out.push(so.update(dt, 1, cfg.freq * cfg.followThru ** depth, cfg.zeta, cfg.response));
    else if (cfg.filter === 'damp') out.push(d += (1 - d) * (1 - Math.exp(-cfg.dampRate * dt)));
    else out.push(1);
  }
  return out;
}

function drawPlot(c, r) {
  const w = c.w, cfg = w.cfg, kind = c.move ? 'timeline' : c.motion ? 'move' : c.over ? plotKind(lab.plot || (c.plot ?? lab.x.k)) : 'scope';
  const note = s => text(s, r.x + 4 * dpr, r.y + 11 * dpr, '#aaa', 10);
  if (kind === 'spring') {
    hline(r, -0.5, 1.8, 0); hline(r, -0.5, 1.8, 1);
    series(ctx, stepResponse(cfg, 2), r, -0.5, 1.8, '#e0998f');
    series(ctx, stepResponse(cfg, 0), r, -0.5, 1.8, '#c0392b');
    note('step response: torso / forearm (light)');
  } else if (kind === 'ease') {
    const curve = e => Array.from({ length: 61 }, (_, i) => EASE[e](i / 60));
    hline(r, -0.3, 1.3, 0); hline(r, -0.3, 1.3, 1);
    if (cfg.easing === 'authored') for (const e of ['outQuad', 'outExpo', 'inOutCubic']) series(ctx, curve(e), r, -0.3, 1.3, '#c0392b');
    else series(ctx, curve(cfg.easing), r, -0.3, 1.3, '#c0392b');
    note(cfg.easing === 'authored' ? 'per key: outQuad/outExpo/inOutCubic' : cfg.easing);
  } else if (kind === 'stop') {
    // one bar per hit: outline = freeze asked for (after decay), fill = freeze granted by the budget
    const bw = r.w / 12, max = 0.4;
    w.freezes.forEach((f, i) => {
      const x = r.x + i * bw + bw * 0.15, hw = r.h * Math.min(1, f.want / max), hh = r.h * Math.min(1, f.hs / max);
      ctx.fillStyle = f.fin ? '#c0392b' : '#444'; ctx.fillRect(x, r.y + r.h - hh, bw * 0.7, hh);
      ctx.strokeStyle = '#999'; ctx.lineWidth = dpr; ctx.strokeRect(x, r.y + r.h - hw, bw * 0.7, hw);
    });
    // no hits yet looks the same as an empty graph otherwise: say so, instead of leaving it blank with only the generic note
    note(w.freezes.length ? 'freeze/hit 0-0.4s: fill got, outline wanted' : 'no hits yet');
  } else if (kind === 'move') {
    hline(r, -700, 700, 0);
    series(ctx, w.hist.vx, r, -700, 700, '#222', HIST);
    series(ctx, w.hist.y.map(y => y * 3.5), r, -700, 700, '#c0392b', HIST);
    note('vx (black) / height (red)');
  } else if (kind === 'timeline') {
    // keyframes of the move: width = duration, red = active, marker = current key
    const m = w.a.ch.moves[c.move], total = m.keys.reduce((s, k) => s + k.d, 0), a = w.a.action;
    let x = r.x, at = null;
    m.keys.forEach((k, i) => {
      const kw = k.d / total * r.w;
      ctx.fillStyle = k.active ? '#e0998f' : i === 0 ? '#ddd' : '#eee';
      ctx.fillRect(x + dpr, r.y + r.h * 0.45, kw - 2 * dpr, r.h * 0.5);
      text(k.e || 'linear', x + 3 * dpr, r.y + r.h * 0.8, '#888', 9);
      if (a?.m === m && a.i === i) at = x + Math.min(1, a.t / k.d) * kw;
      x += kw;
    });
    if (at !== null) { ctx.fillStyle = '#222'; ctx.fillRect(at - dpr, r.y + r.h * 0.4, 2 * dpr, r.h * 0.6); }
    const f = frameData(m, cfg.attackSpeed), adv = w.adv === null ? '' : `  ${w.adv >= 0 ? '+' : ''}${w.adv} on hit`;
    note(`${f.startup}f startup · ${f.active} active · ${f.recovery} recovery${adv}`);
  } else if (SCOPE_SERIES[kind]) { // explicitly picked (plotButton), not tied to the swept axis: health, stun or speed over the fight
    const { a, b, label } = SCOPE_SERIES[kind](w), all = a.concat(b), lo = Math.min(...all, 0) - 5, hi = Math.max(...all, 0) + 5;
    series(ctx, a, r, lo, hi, '#bbb', HIST);
    if (b !== a) series(ctx, b, r, lo, hi, '#c0392b', HIST);
    note(label);
  } else {
    const all = w.hist.tgt.concat(w.hist.disp), lo = Math.min(...all) - 5, hi = Math.max(...all) + 5;
    series(ctx, w.hist.tgt, r, lo, hi, '#bbb', HIST);
    series(ctx, w.hist.disp, r, lo, hi, '#c0392b', HIST);
    note(`${cfg.scope}: target / drawn (red)`);
  }
}

// the debug popup's oscilloscope: a couple of seconds of the shown fight, grey = P1 (or a bone's target), red = P2 (or drawn)
const SCOPE_SERIES = {
  angle: w => ({ a: w.hist.tgt, b: w.hist.disp, label: `${w.cfg.scope}: target (grey) vs drawn (red)` }),
  health: w => ({ a: w.hist.hpA, b: w.hist.hpB, label: 'health: P1 (grey) vs P2 (red)' }),
  stun: w => ({ a: w.hist.stunA, b: w.hist.stunB, label: 'stun meter: P1 (grey) vs P2 (red)' }),
  speed: w => ({ a: w.hist.vx, b: w.hist.vx, label: 'P1 horizontal speed, vx (grey)' }),
};
const scopeCv = h('canvas', { id: 'scope', tip: 'Oscilloscope: the scopeKind setting plotted over the last seconds of the focused fight.\n' +
  'angle: grey = the keyframe target, red = what is drawn after the pose filter (springs, damping, follow-through) — tune overshoot, wobble and lag.\n' +
  'health / stun: grey = P1, red = P2. speed: P1\'s vx.' }), sctx = scopeCv.getContext('2d'), stats = h('div', { cls: 'note' });
function drawScope() {
  const w = scopeCv.isConnected && dbgWorld();
  if (!w) return;
  const { a, b, label } = SCOPE_SERIES[CFG.scopeKind](w);
  scopeCv.width = scopeCv.clientWidth * dpr; scopeCv.height = scopeCv.clientHeight * dpr;
  const cw = scopeCv.width, ch = scopeCv.height;
  sctx.fillStyle = '#fff'; sctx.fillRect(0, 0, cw, ch);
  const all = a.concat(b), lo = Math.min(...all, 0) - 5, hi = Math.max(...all, 0) + 5, r = { x: 0, y: 4, w: cw, h: ch - 8 };
  series(sctx, a, r, lo, hi, '#bbb', HIST);
  if (b !== a) series(sctx, b, r, lo, hi, '#c0392b', HIST);
  stats.textContent = `${mode() === labMode ? lab.focus?.label || lab.scen : app.mode} — ${label}\n` +
    `frozen ${Math.round(100 * w.frozenT / (w.simT || 1))}% of ${w.simT.toFixed(1)}s · ${w.hits} hits` +
    (w.adv === null ? '' : ` · last hit ${w.adv >= 0 ? '+' : ''}${w.adv}f`);
}
