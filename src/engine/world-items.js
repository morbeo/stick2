'use strict';
// World, part 2 of 4 (after world.js): weapons on the ground and in flight, flying limbs, props, projectiles and beams
class WorldItems {
  // ---------- food (food setting): dropped by a K.O.'d foe or a destroyed prop, eaten by walking over it ----------
  // only rolls the world's random when food > 0, so a fight with it off plays exactly as before
  maybeFood(x, z) {
    const k = this.cfg.food;
    if (k > 0 && this.rand() < k) this.food.push({ x: clamp(x, 30, W - 30), y: this.groundY - 40, z, vy: -220, t: 0 });
  }
  // the food a fighter stands over, eaten if it is hurt and free: true when it ate
  eatFood(f) {
    const cfg = this.cfg, i = this.food.findIndex(fd => fd.t >= 0.3 && Math.abs(f.x - fd.x) < 28 && Math.abs(f.z - fd.z) <= cfg.zReach * 1.5); // 0.3 s: let it land first
    if (i < 0 || f.ko || !f.free || !f.grounded || f.hp >= cfg.health) return false;
    this.food.splice(i, 1);
    f.hp = Math.min(cfg.health, f.hp + cfg.foodHeal); f.say(`+${cfg.foodHeal}`); this.ev(f, 'food', cfg.foodHeal);
    return true;
  }
  updateFood(h) {
    if (!this.food.length) return;
    const cfg = this.cfg;
    for (const fd of this.food) {
      fd.t += h;
      if (fd.vy || fd.y < this.groundY - 4) { fd.vy += cfg.gravity * h; fd.y += fd.vy * h; if (fd.y >= this.groundY - 4) { fd.y = this.groundY - 4; fd.vy = 0; } }
    }
    // walk mode: eaten by the first fighter standing on it who is hurt and free (at full health it stays for later);
    // button mode (foodPickup: 'button'): only P+G over it eats it (Fighter.update, via eatFood)
    if (cfg.foodPickup === 'button') return;
    for (const f of this.fighters) if (this.eatFood(f)) break;
  }
  updateItems(h) {
    const cfg = this.cfg;
    for (const it of this.items) if (!it.rest) {
      it.vy += (it.live ? 600 : cfg.gravity) * h; it.x += it.vx * h; it.y += it.vy * h; it.rot += it.spin * h;
      if (it.x < 20 || it.x > W - 20) { it.x = clamp(it.x, 20, W - 20); it.vx *= -0.4; it.live = false; }
      if (it.y >= this.groundY - 2) { // bounce, then lie flat
        it.y = this.groundY - 2; it.live = false;
        if (it.vy < 150) { it.rest = true; it.vx = it.vy = it.spin = 0; it.rot = Math.cos(it.rot) >= 0 ? 0 : Math.PI; }
        else { it.vy *= -0.3; it.vx *= 0.5; it.spin *= 0.5; this.dust(it.x, this.groundY, 0.3, it.z); }
      }
      if (!it.live) continue;
      // a thrown weapon hits its thrower's foes along its length, once
      const seg = itemSeg(it, cfg.hitR);
      // an active strike in its path bats it away (clash setting on)
      const bat = cfg.clash !== 'off' && this.foes(it.owner).find(o => Math.abs(o.z - it.z) <= cfg.zReach && o.action?.m.keys[o.action.i]?.active && !o.action.m.throw
        && o.strikeShapes(o.action.m).some(t => distSegSeg(seg[0], seg[1], t[0], t[1]) < seg[2] + t[2] + 2 + (o.ch.by[t.id]?.thick ?? BONE.thick) / 2));
      if (bat) {
        it.live = false; it.vx = bat.dir * Math.abs(it.vx) * 0.4; it.vy = -300; it.spin = -it.spin; this.clashes++; bat.say('DEFLECT');
        this.parts.push({ t: 'ring', x: it.x, y: it.y, z: it.z, life: 0.16, max: 0.16, col: '#d68c14' });
        continue;
      }
      for (const o of this.foes(it.owner)) if (Math.abs(o.z - it.z) <= cfg.zReach) {
        const hit = o.hurtAt(seg, false, false);
        if (!hit) continue;
        const m = it.kind === 'prop' ? thrownPropMove(it.type, it.power) : thrownMove(it.type, it.power);
        this.onHit(it.owner, o, hit, m, o.defend(it, m, null));
        it.live = false; it.vx *= -0.2; it.vy = -250; it.spin = 10;
        break;
      }
    }
  }
  updateLimbs(h) {
    const cfg = this.cfg;
    for (const limb of this.limbs) {
      limb.vy += cfg.gravity * h;
      limb.x += limb.vx * h;
      limb.y += limb.vy * h;
      limb.t += h;
      if (limb.x < 20 || limb.x > W - 20) { limb.x = clamp(limb.x, 20, W - 20); limb.vx *= -0.4; }
      if (limb.y >= this.groundY - 2) {
        limb.y = this.groundY - 2;
        if (limb.vy < 150) { limb.vx = limb.vy = 0; } // settle
        else { limb.vy *= -0.3; limb.vx *= 0.5; this.dust(limb.x, this.groundY, 0.3, limb.z || 0); }
      }
    }
  }
  // ---------- props (PROPS, src/engine/stage.js): scenery, hit by active strikes and thrown weapons ----------
  // breakable loses hp and is destroyed; moveable sways (bendDir/bendT, decaying here) on a strike and bounces a
  // thrown weapon back — a prop can be either, neither (an inert fixture, strikes just register and stop there)
  // or both (a cracking sign that wobbles and eventually breaks)
  // a bounce prop (ball) is a free body instead of fixed scenery: gravity, a floor bounce (settling once it's slow),
  // wall bounces at the arena edge, and rolling friction once it's down - the same shape of physics items/shots use,
  // just kept on its own fields (lift/vlift, not y/vy) so an ordinary fixed prop is untouched
  updatePropPhysics(h) {
    for (const p of this.props) { const t = PROPS[p.type];
      if (!t.bounce) continue;
      p.vlift -= this.cfg.gravity * h; p.lift += p.vlift * h; p.x += p.vx * h;
      if (p.x < 20 || p.x > W - 20) { p.x = clamp(p.x, 20, W - 20); p.vx *= -0.5; }
      if (p.lift <= 0) { p.lift = 0; if (p.vlift < -60) { p.vlift *= -0.55; this.dust(p.x, this.groundY, 0.3, p.z); } else p.vlift = 0; p.vx *= Math.max(0, 1 - 3 * h); }
    }
  }
  updateProps(h) {
    if (!this.props.length) return;
    const cfg = this.cfg;
    this.updatePropPhysics(h);
    for (const p of this.props) p.bendT = Math.max(0, p.bendT - h);
    for (const p of this.props) {
      const t = PROPS[p.type], gy = this.groundY - p.lift, top = [p.x, gy - t.h], bot = [p.x, gy], mid = [p.x, gy - t.h / 2];
      for (const f of this.fighters) {
        const a = f.action;
        if (!a?.m.keys[a.i]?.active || a.m.throw || a.hits.includes(p) || Math.abs(f.z - p.z) > cfg.zReach) continue;
        const hit = f.strikeShapes(a.m).some(sh => distSegSeg(sh[0], sh[1], top, bot) < sh[2] + t.size);
        if (!hit) continue;
        a.hits.push(p);
        let sparked = false;
        if (t.breakable) { p.hp -= a.m.damage ?? 0; this.spark('blunt', mid, p.z, f.dir); sparked = true; }
        if (t.moveable) { p.bendDir = f.dir; p.bendT = 0.08; if (!sparked) this.spark('blunt', mid, p.z, f.dir); }
        if (t.bounce) { p.vx = f.dir * (120 + a.m.knock * 0.6); p.vlift = Math.max(p.vlift, 260); if (!sparked) this.spark('blunt', mid, p.z, f.dir); }
      }
      for (const it of this.items) {
        if (!it.live || it.hitProps?.has(p) || Math.abs(it.z - p.z) > cfg.zReach) continue;
        const seg = itemSeg(it, cfg.hitR);
        if (distSegSeg(seg[0], seg[1], top, bot) >= seg[2] + t.size) continue;
        (it.hitProps ??= new Set()).add(p);
        const dir = Math.sign(it.vx) || 1;
        let sparked = false;
        if (t.breakable) { p.hp -= (it.kind === 'prop' ? thrownPropMove(it.type, it.power) : thrownMove(it.type, it.power)).damage; this.spark('blunt', mid, p.z, dir); sparked = true; }
        if (t.moveable) { it.vx *= -0.6; it.vy = Math.min(it.vy, -200); if (!sparked) this.spark('blunt', mid, p.z, dir); }
        if (t.bounce) { p.vx += dir * 180; p.vlift = Math.max(p.vlift, 150); it.vx *= -0.3; if (!sparked) this.spark('blunt', mid, p.z, dir); }
      }
    }
    // destroyed: dust, and debris left lying where it stood — pickable and throwable like any other floor item
    // (Fighter.weaponGrab/letGoProp), a weapon of opportunity from the wreckage
    const gone = this.props.filter(p => PROPS[p.type].breakable && p.hp <= 0);
    if (gone.length) {
      for (const p of gone) {
        this.dust(p.x, this.groundY, 1.5, p.z);
        this.maybeFood(p.x, p.z);
        this.items.push({ type: p.type, kind: 'prop', x: p.x, y: this.groundY - 2, z: p.z, rot: 0, vx: 0, vy: 0, spin: 0, live: false, rest: true });
      }
      this.props = this.props.filter(p => !gone.includes(p));
    }
  }
  updateShots(h) {
    const cfg = this.cfg, gone = new Set(), born = [], pop = (s, col) => { gone.add(s); this.parts.push({ t: 'ring', x: s.x, y: s.y, z: s.z, life: 0.2, max: 0.2, col, big: true }); };
    for (const s of this.shots) {
      if (s.homing) { // shot.homing: the velocity turns toward the nearest foe's chest, at most homing degrees a second
        const foe = this.foes(s.owner).reduce((b, o) => !b || Math.abs(o.x - s.x) < Math.abs(b.x - s.x) ? o : b, null);
        if (foe) { const sp = Math.hypot(s.vx, s.vy || 0), a = Math.atan2(s.vy || 0, s.vx), want = Math.atan2(foe.groundY + foe.y - 60 - s.y, foe.x - s.x);
          let d = want - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const na = a + clamp(d, -s.homing * R * h, s.homing * R * h);
          s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; s.dir = s.vx < 0 ? -1 : 1; }
      }
      if (s.grow && s.grow !== 1) { const g = 1 + (s.grow - 1) * Math.min(1, s.t / s.life); s.k = s.k0 * g; s.r = s.r0 * g; } // shot.grow: swells (or shrinks) over its life
      if (s.gravity) s.vy += s.gravity * h;
      s.x += s.vx * h; s.y += (s.vy || 0) * h; s.t += h;
      if (s.vy > 0 && s.y >= this.groundY - s.r) { // an arcing shot (move field shot.gravity) falls back to earth
        s.y = this.groundY - s.r;
        if (s.bounce > 0 && s.vy > 60) { s.vy *= -s.bounce; this.dust(s.x, this.groundY, 0.2, s.z); } else pop(s, '#aaa');
      }
      if (s.t > s.life && !gone.has(s)) { pop(s, '#aaa'); // its life ran out: shot.endSpark, and shot.split bursts it into smaller shots
        if (s.endSpark) this.spark(s.endSpark, [s.x, s.y], s.z, s.dir);
        const n = s.split || 0, sp = Math.hypot(s.vx, s.vy || 0), a0 = Math.atan2(s.vy || 0, s.vx);
        for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) : 0) * (s.splitSpread ?? 90) * R;
          born.push({ ...s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dir: Math.cos(a) < 0 ? -1 : 1, t: 0, life: s.life * 0.5, split: 0, endSpark: null,
            k: (s.k ?? 1) * 0.6, k0: (s.k0 ?? 1) * 0.6, r: s.r * 0.6, r0: (s.r0 ?? s.r) * 0.6, pierce: 1, dur: 1, hits: [], passed: [] }); }
      }
      if (s.x < 20 || s.x > W - 20) pop(s, '#aaa');
    }
    // clashing shots wear each other's durability down (move field shot.durability); each pair only ever clashes
    // once (s.passed), so two shots overlapping for several frames don't grind each other down frame by frame
    for (const s of this.shots) for (const o of this.shots) if (s !== o && !gone.has(s) && !gone.has(o) && !s.passed.includes(o) && s.owner.team !== o.owner.team
      && !s.noClash && !o.noClash && Math.abs(s.z - o.z) <= cfg.zReach && shotsTouch(s, o)) { // only hitting parts clash (effects.js)
      this.clashes++; s.passed.push(o); o.passed.push(s);
      if (--s.dur <= 0) pop(s, '#d68c14');
      if (--o.dur <= 0) pop(o, '#d68c14');
    }
    for (const s of this.shots) if (!gone.has(s)) for (const o of this.foes(s.owner)) if (!s.hits.includes(o) && Math.abs(o.z - s.z) <= cfg.zReach && !(s.m.height === 'high' && o.crouching)) { // a high shot flies over a crouch
      let hit = null; // the nearest overlap of any hitting part, swept over this frame's move
      for (const sh of shotHitShapes(s, s.vx * h, (s.vy || 0) * h)) { const c = o.hurtAt(sh, false, false); if (c && (!hit || c.d < hit.d)) hit = c; }
      if (!hit) continue;
      const def = o.defend(s, s.m, s.unblock ? { unblock: true } : null), fr = s.owner.freeze; // blocked from the side it comes from (unless shot.unblockable); a counter can't catch it
      if (def === 'parry' && cfg.reflectShots && s.reflect !== false) { // reflected: flies back at its old owner instead of despawning (shot.reflect: false, a parry only stops it)
        this.onHit(s.owner, o, hit, s.m, def); s.owner.freeze = fr;
        s.vx = -s.vx; s.vy = -(s.vy || 0); s.dir = -s.dir; s.owner = o; s.t = 0; s.hits = []; break;
      }
      this.onHit(s.owner, o, hit, s.m, def === 'catch' ? 'block' : def);
      s.owner.freeze = fr; // the shooter is far away: no hit stop for it
      if (s.hitSpark && !def) this.spark(s.hitSpark, hit.pt, s.z, s.dir); // shot.hitSpark: an extra spark where it lands
      s.hits.push(o); // pierce (move field shot.pierce): keeps flying until it has hit this many foes
      if (def || s.hits.length >= s.pierce) gone.add(s);
      break;
    }
    if (gone.size) this.shots = this.shots.filter(s => !gone.has(s));
    if (born.length) this.shots.push(...born); // split shots fly from next frame
  }
  // ---------- beams (Fighter.fireBeam): a straight line held out from the muzzle for its duration, hitting once wherever it touches a foe ----------
  updateBeams(h) {
    const cfg = this.cfg, gone = new Set();
    for (const b of this.beams) { b.t += h; if (b.t > b.dur) gone.add(b);
      if (b.follow) { const P = b.owner.body(), ps = b.hitIds.map(id => P[id]).filter(Boolean); // beam.follow: the muzzle stays on the striking limbs
        if (ps.length) { b.x = ps.reduce((s, p) => s + p[0], 0) / ps.length; b.y = ps.reduce((s, p) => s + p[1], 0) / ps.length; } b.dir = b.owner.dir; } }
    for (const b of this.beams) if (!b.hit || b.rehit && b.t - b.hitAt >= b.rehit) for (const o of this.foes(b.owner)) if (Math.abs(o.z - b.z) <= cfg.zReach && !(b.m.height === 'high' && o.crouching)) {
      let hit = null; // the nearest overlap of any hitting stretch (beam.parts, effects.js)
      for (const sh of beamHitShapes(b, 20, W - 20)) { const c = o.hurtAt(sh, false, false); if (c && (!hit || c.d < hit.d)) hit = c; }
      if (!hit) continue;
      const def = o.defend(b, b.m, null), fr = b.owner.freeze; // blocked from the side it comes from; a counter can't catch it
      this.onHit(b.owner, o, hit, b.m, def === 'catch' ? 'block' : def);
      b.owner.freeze = fr; b.hit = true; b.hitAt = b.t; break; // hits once (or again after beam.rehit seconds); keeps showing until its duration ends
    }
    if (gone.size) this.beams = this.beams.filter(b => !gone.has(b));
  }
  // looks: ki (a blue ball), fire (flickering orange), dark (purple), wave (a crescent, sonic boom), star (a spinning shuriken)
}
addMethods(World, WorldItems);
