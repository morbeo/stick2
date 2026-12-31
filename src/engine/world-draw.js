// view effects (a player preference, never a fight setting): 1 full, 0.3 reduced, 0 off. Scales the screen shake,
// zoom punch and victim jitter; reduced or off also skips speed lines, impact frames and the KO vignette, off the
// white hit flash. Drawing only: the sim, replays and netplay never read it
const VIEW_FX = { scale: 1 };
const EFFECT_LEVELS = { full: 1, reduced: 0.3, off: 0 };
'use strict';
// World, part 3 of 4 (after world-items.js): drawing the scene: props, shots, beams, items, limbs, particles, speed lines, impact frames and the full render
class WorldDraw {
  // toXY: a prop's local (x, y) is pixels from its own ground anchor (p.x, groundY), y negative = up; vars.sway:
  // the live -1..1 lean (bendDir × how far into its 0.08s decay), a swaying primitive's own `sway` field is its
  // magnitude in px — the same quadratic-curve lean reed always had, now any shape can opt into it
  drawProps(ctx, layer) {
    for (const p of this.props) { const t = PROPS[p.type]; if ((t.layer || 'mid') !== layer) continue;
      const sway = p.bendDir * Math.min(1, p.bendT / 0.08);
      drawShapes(ctx, t.shapes, (x, y) => [p.x + x, this.groundY - p.lift + y], c => c || '#888', { sway });
    }
  }
  // ---------- projectiles (Fighter.shoot): fly straight until they hit, meet a foe's shot, leave the arena or run out of life ----------
  drawShots(ctx) {
    for (const s of this.shots) {
      ctx.save(); ctx.translate(s.x, s.y + s.z * ZS);
      if (isCorePart(s.parts)) drawShotLook(ctx, s.look, s.r, s.t, s.dir); // one centred ball: drawn as shots always were
      else for (const p of s.parts) drawShotPart(ctx, p, s.look, s.k ?? 1, s.t, s.dir); // its own parts, hitting and cosmetic
      if (this.cfg.boxes) { ctx.strokeStyle = 'rgba(192,57,43,.6)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (const [a, b, r] of shotHitShapes(s)) { ctx.beginPath(); if (a[0] === b[0] && a[1] === b[1]) ctx.arc(a[0] - s.x, a[1] - s.y, r, 0, 7); else { ctx.lineWidth = r * 2; ctx.strokeStyle = 'rgba(192,57,43,.3)'; ctx.moveTo(a[0] - s.x, a[1] - s.y); ctx.lineTo(b[0] - s.x, b[1] - s.y); } ctx.stroke(); } }
      ctx.restore();
    }
  }
  // looks: laser (a bright red-hot core in a wider glow)
  // looks: laser (a red-hot line in a glow), fire (a flickering stream of flame that widens toward its end)
  drawBeams(ctx) {
    const COL = { laser: '230,60,60', fire: '240,140,30' };
    for (const b of this.beams) {
      const rgb = COL[b.look] || COL.laser, at = f => beamPoint(b, f, 20, W - 20);
      const a = b.t < b.dur - 0.08 ? 1 : Math.max(0, (b.dur - b.t) / 0.08); // a quick fade as it ends
      ctx.save(); ctx.translate(0, b.z * ZS); ctx.lineCap = 'round';
      for (const p of b.parts || [{}]) { // each stretch: a wide glow, the beam, a white-hot core; a cosmetic one only glows
        const f0 = p.from || 0, f1 = p.to ?? 1, bw = b.w * (p.w ?? 1), cos = p.hits === false;
        if (b.look === 'fire') { drawFireStream(ctx, at, f0, f1, bw, a * (cos ? 0.5 : 1), b.t); continue; }
        const [x0, y0] = at(f0), [x1, y1] = at(f1);
        for (const [w, al] of cos ? [[bw * 2.2, 0.2 * a], [bw, 0.35 * a]] : [[bw * 2.2, 0.25 * a], [bw, 0.9 * a], [bw * 0.35, 0.85 * a]]) {
          ctx.strokeStyle = w === bw * 0.35 ? `rgba(255,255,255,${al})` : `rgba(${rgb},${al})`;
          ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
      }
      if (this.cfg.boxes) for (const [p0, p1, r] of beamHitShapes(b, 20, W - 20)) { ctx.strokeStyle = 'rgba(192,57,43,.6)'; ctx.lineWidth = r * 2 + 7; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
      ctx.restore();
    }
  }
  // food (food setting): a drumstick, procedural (a bone and a round of meat), bobbing a little until eaten
  drawFood(ctx) {
    for (const fd of this.food) {
      const y = fd.y + fd.z * ZS + (fd.vy ? 0 : Math.sin(fd.t * 5) * 1.5);
      ctx.save(); ctx.translate(fd.x, y);
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(10, -8); ctx.stroke();
      ctx.fillStyle = '#b5562a'; ctx.strokeStyle = '#6e2f12'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(-3, 0, 7, 5, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  drawItems(ctx) {
    for (const it of this.items) {
      const lie = it.rest ? -2 : 0; // lying: its thickness above the floor line
      ctx.save(); ctx.translate(0, it.z * ZS + lie);
      if (it.kind === 'prop') { // no grip-to-tip axis: just spin its own shapes around where it's lying/flying
        ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot);
        drawShapes(ctx, PROPS[it.type].shapes, (x, y) => [x, y], c => c || '#888', { sway: 0 });
        ctx.restore();
      } else {
        const w = WEAPONS[it.type], half = (w.len - (w.back || 0)) / 2, c = Math.cos(it.rot), s = Math.sin(it.rot);
        drawWeapon(ctx, { type: it.type, back: w.back || 0 }, [it.x - c * half, it.y - s * half], [it.x + c * (w.len - half), it.y + s * (w.len - half)], null);
      }
      if (this.cfg.boxes && it.live) { // a flying item's hitbox
        const [p, q] = itemSeg(it);
        ctx.strokeStyle = 'rgba(192,57,43,.6)'; ctx.lineWidth = this.cfg.hitR * 2 + 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawLimbs(ctx) {
    for (const limb of this.limbs) {
      ctx.save();
      ctx.translate(limb.x, limb.y + (limb.z || 0) * ZS); // segs are relative to the anchor now, so this is what actually moves it
      ctx.strokeStyle = limb.col || '#222';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const seg of limb.segs) {
        const [x1, y1, x2, y2, thick] = seg;
        ctx.lineWidth = thick; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawParticles(ctx) {
    for (const p of this.parts) {
      const k = p.life / p.max;
      ctx.save(); ctx.translate(0, (p.z || 0) * ZS);
      if (p.t === 'spark') {
        ctx.strokeStyle = p.col || '#e67e22'; ctx.lineWidth = 2.5 * k * (p.w || 1);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
      } else if (p.t === 'ring') {
        ctx.strokeStyle = p.col || '#222'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.arc(p.x, p.y, 6 + (1 - k) * (p.big ? 70 : 36), 0, 7); ctx.stroke();
      } else if (p.t === 'flash') {
        ctx.globalAlpha = 0.85 * k; ctx.fillStyle = p.col || 'rgb(255,236,170)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - 0.6 * k), 0, 7); ctx.fill();
      } else if (p.t === 'slash') { // a thin crescent across the point, widest in the middle
        const L = 46 * (1.3 - 0.3 * k), c = Math.cos(p.a), s = Math.sin(p.a), w = 7 * k;
        ctx.globalAlpha = k; ctx.fillStyle = '#fff'; ctx.strokeStyle = p.col || '#c0392b'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p.x - c * L, p.y - s * L); ctx.quadraticCurveTo(p.x - s * w, p.y + c * w, p.x + c * L, p.y + s * L);
        ctx.quadraticCurveTo(p.x + s * w, p.y - c * w, p.x - c * L, p.y - s * L); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(120,110,100,${0.35 * k})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (2 - k), 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ---------- Cinema effects: drawing only (no random numbers, no state), so they never change the fight ----------
  // speed lines: streaks trailing a body knocked flying fast, flickering by time and fighter
  drawSpeedLines(ctx) {
    for (const f of this.fighters) {
      const v = Math.hypot(f.vx, f.vy);
      if (f.kd !== 'fly' || v < 450 || f.hidden) continue;
      const ux = f.vx / v, uy = f.vy / v, cx = f.x, cy = f.groundY + f.y - 50 + f.z * ZS, L = Math.min(160, v * 0.15);
      ctx.strokeStyle = 'rgba(40,40,40,.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const o = wander(i * 3.1 + f.id * 7 + Math.floor(this.T * 30)) * 40, b = 25 + (i % 3) * 18; // sideways offset, gap behind the body
        const x = cx - ux * b - uy * o, y = cy - uy * b + ux * o;
        ctx.moveTo(x, y); ctx.lineTo(x - ux * L, y - uy * L);
      }
      ctx.stroke();
    }
  }
  // impact frames: for a few frames after a big hit the scene turns to silhouettes, black on white, then white on black
  drawImpact(ctx) {
    const dur = this.cfg.impactDur, half = dur / 2, d = this.T - this.impactAt;
    if (d < 0 || d >= dur) return;
    const [bg, ink] = d < half ? ['#fff', '#111'] : ['#111', '#fff'];
    ctx.fillStyle = bg; ctx.fillRect(-2000, -2000, W + 4000, 4000);
    for (const f of this.fighters.filter(f => !f.hidden)) {
      const zk = 1 + f.z * ZK;
      ctx.save(); ctx.translate(f.x, f.groundY + f.z * ZS); ctx.scale(zk, zk); ctx.translate(-f.x, -f.groundY);
      drawFigure(ctx, f.ch, f.body(), ink, ink, 2); ctx.restore();
    }
  }
  // draw into rect r (device px). full = whole arena, otherwise a closer camera following the fight. shot (the replay editor's
  // camera, drawing only): { zoom, x } looks at x with the arena zoomed, fill = cover the rect (cropping) instead of fitting inside it
  render(ctx, r, full, shot) {
    // the camera widens to keep every fighter in view (hidden ones aside: the impact tool's unseen attacker)
    const cfg = this.cfg, seen = this.fighters.filter(f => !f.hidden), xs = seen.map(f => f.x), lo = Math.min(...xs), hi = Math.max(...xs);
    const mid = (lo + hi) / 2 + (cfg.camLead && cfg.camLead * seen.reduce((s, f) => s + f.vx, 0) / seen.length); // look-ahead: where they are heading
    this.camW += (clamp(hi - lo + cfg.camMargin, 420, W) - this.camW) * cfg.camFollow;
    const vw = shot?.zoom ? W / shot.zoom : full ? W : this.camW, vh = vw * H / W;
    this.cam += (clamp(mid, vw / 2 - 20, W - vw / 2 + 20) - this.cam) * cfg.camFollow;
    const cx = shot?.zoom ? clamp(shot.x ?? mid, vw / 2 - 20, W - vw / 2 + 20) : full ? W / 2 : this.cam, cy = full && !shot?.zoom ? H / 2 : this.groundY - vh * cfg.camHeight;
    const s = (shot?.fill ? Math.max : Math.min)(r.w / vw, r.h / vh) * (1 + this.zoom * VIEW_FX.scale), tr = this.trauma ** 2 * cfg.shake * this.shakeK * VIEW_FX.scale;
    // shakeBias blends the shake from pure random jitter (0) to a kick away from the last hit's point (1), so a big
    // blow recoils the camera off the impact instead of just rattling it - hitPt is set once in onHit and left stale
    // after (trauma decaying to ~0 makes it moot, same as the rest of this formula already relies on trauma gating)
    const hp = this.hitPt, dx = hp ? Math.sign(hp[0] - cx) || 0 : 0, dy = hp ? Math.sign(hp[1] - cy) || 0 : 0;
    const T = this.T, sx = tr * ((Math.sin(T * 71) + Math.sin(T * 113 + 1)) * 0.5 * (1 - cfg.shakeBias) + dx * cfg.shakeBias);
    const sy = tr * ((Math.sin(T * 89 + 2) + Math.sin(T * 127 + 3)) * 0.5 * (1 - cfg.shakeBias) + dy * cfg.shakeBias);
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    this.view = { s, ox: r.x + r.w / 2 + (sx - cx) * s, oy: r.y + r.h / 2 + (sy - cy) * s }; // screen = world · s + o
    ctx.transform(s, 0, 0, s, this.view.ox, this.view.oy);
    (STAGES[this.scen.stage] || STAGES.plain).draw(ctx, this);
    this.drawProps(ctx, 'back');
    if (cfg.speedLines && VIEW_FX.scale >= 1) this.drawSpeedLines(ctx);
    this.drawProps(ctx, 'mid');
    for (const f of this.fighters.filter(f => !f.hidden).sort((a, b) => a.z - b.z)) // far ones first
      f.draw(ctx, f.freeze > 0 && f === this.victim ? Math.sin(T * 170) * cfg.hitShake * VIEW_FX.scale : 0);
    this.drawItems(ctx);
    this.drawFood(ctx);
    this.drawLimbs(ctx);
    this.drawShots(ctx);
    this.drawBeams(ctx);
    this.drawParticles(ctx);
    if (cfg.impactFrames && VIEW_FX.scale >= 1) this.drawImpact(ctx);
    this.drawProps(ctx, 'front');
    ctx.restore();
    if (cfg.letterbox) { const bh = Math.round(r.h * 0.09); ctx.fillStyle = '#111'; ctx.fillRect(r.x, r.y, r.w, bh); ctx.fillRect(r.x, r.y + r.h - bh, r.w, bh); }
    // koVignette: a dark ring closing in during the round-end pause (koT, already counting down from 2.5s on a KO) -
    // quick fade in, held, fades back out as koT runs out, so it never outlives the pause it belongs to
    if (cfg.koVignette > 0 && this.koT > 0 && VIEW_FX.scale >= 1) {
      const a = Math.min(1, (2.5 - this.koT) * 4) * Math.min(1, this.koT * 2) * cfg.koVignette;
      const cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2, ro = Math.hypot(r.w, r.h) / 2;
      const g = ctx.createRadialGradient(cx2, cy2, ro * 0.35, cx2, cy2, ro);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.75 * a})`);
      ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    if (this.scen.waves || this.scen.survival) { // wave counter, survival time
      const t = Math.floor(this.survT), head = this.scen.waves ? `WAVE ${this.wave} · ${this.downs + this.fighters.filter(f => f.ko && f !== this.a).length}` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · ${this.downs}`;
      ctx.save(); ctx.fillStyle = '#8a8580'; ctx.textAlign = 'center'; ctx.font = `bold ${Math.round(r.h / 28)}px ui-monospace, Menlo, monospace`;
      ctx.fillText(`${head} down`, r.x + r.w / 2, r.y + r.h / 14); ctx.restore();
    }
    if (cfg.timer) { // an elapsed match clock, counting up from the round's start (mm:ss), corner so it never collides with the wave/survival readout
      const t = Math.floor(this.simT);
      ctx.save(); ctx.fillStyle = '#8a8580'; ctx.textAlign = 'right'; ctx.font = `bold ${Math.round(r.h / 28)}px ui-monospace, Menlo, monospace`;
      ctx.fillText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, r.x + r.w - r.h / 28, r.y + r.h / 14); ctx.restore();
    }
    // hudPos 'top': health (and stun) bars together at the top, left-side fighters on the left growing inward, right-side
    // on the right growing inward, like a classic versus screen, instead of over each fighter's own head (Fighter.draw)
    if (cfg.hud && cfg.hudPos === 'top') {
      const bw = Math.min(220, r.w * 0.32), bh = Math.round(r.h / 32), pad = r.h / 32, gap = bh * 0.6;
      ctx.save();
      [0, 1].forEach(side => this.fighters.filter((f, i) => !f.hidden && i % 2 === side).forEach((f, row) => {
        const x = side === 0 ? r.x + pad : r.x + r.w - pad - bw, y = r.y + pad + row * (bh + gap * 2 + 4), hp = f.c('health'), da = f.c('dizzyAt');
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x, y, bw, bh);
        if (hp > 0) { const w = bw * clamp(f.hp / hp, 0, 1); ctx.fillStyle = f.col[0]; ctx.fillRect(side === 0 ? x + bw - w : x, y, w, bh);
          if (f.red > 0) { const rw = bw * clamp(f.red / hp, 0, 1); ctx.globalAlpha = 0.35; ctx.fillRect(side === 0 ? x + bw - w - rw : x + w, y, rw, bh); ctx.globalAlpha = 1; } }
        const ga = f.c('guardAt');
        if (ga && f.gm > 0) { const w = bw * Math.min(1, f.gm / ga); ctx.fillStyle = '#8a8580'; ctx.fillRect(side === 0 ? x + bw - w : x, y - gap * 0.6, w, gap * 0.4); }
        if (da && f.stunM > 0) { const w = bw * Math.min(1, f.stunM / da); ctx.fillStyle = '#e6b422'; ctx.fillRect(side === 0 ? x + bw - w : x, y + bh + gap * 0.4, w, gap * 0.5); }
        if (f.c('superMeter')) { const sa = f.c('superAt'), q = sa > 0 ? Math.min(1, f.power / sa) : 1, w = bw * q, py = y + bh + gap;
          ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x, py, bw, gap * 0.5);
          ctx.fillStyle = q >= 1 ? '#2d9cdb' : '#5a7a99'; ctx.fillRect(side === 0 ? x + bw - w : x, py, w, gap * 0.5); }
        if (cfg.hudNames) { ctx.fillStyle = '#8a8580'; ctx.textAlign = side === 0 ? 'left' : 'right'; ctx.font = `${Math.round(bh * 0.85)}px ui-monospace, Menlo, monospace`;
          ctx.fillText(f.ch.name, side === 0 ? x : x + bw, y + bh + gap * 1.5 + bh * 0.75); }
      }));
      ctx.restore();
    }
  }
}
addMethods(World, WorldDraw);
