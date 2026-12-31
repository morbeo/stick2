'use strict';
// ---------- controllers: who presses the buttons for a fighter ----------
// 'human' = keyboard, null = dummy, Brain = engine AI, Script = scripted test.

// press 'punch', 'down+kick', 'fwd+punch' ... (fwd/back are relative to the opponent)
function press(inp, s, f, o) {
  const fwd = o.x > f.x ? 'right' : 'left', back = fwd === 'right' ? 'left' : 'right';
  for (const b of s.split('+')) inp[b === 'fwd' ? fwd : b === 'back' ? back : b] = true;
}
const idle = f => !f.action && f.free && f.grounded && f.squatT <= 0;

// items: 'punch' / 'down+kick' = press now · 0.2 = wait · { hold: 'fwd' | 'back', t } = hold a direction
// '!punch' = walk in and press once idle · '@uppercut' = force a move (for the gallery)
// macro text: comma-separated steps. Numpad digits are directions relative to the opponent (2 down, 3 down-forward,
// 6 forward, 4 back, 8 up …), P / K / S / G the buttons, a number with a dot waits that many seconds: '2, 3, 6P' · 'P, 0.13, P, 0.13, K'
const NUMPAD = { 1: 'down+back', 2: 'down', 3: 'down+fwd', 4: 'back', 5: '', 6: 'fwd', 7: 'back+up', 8: 'up', 9: 'fwd+up' };
const BUTTONS = { P: 'punch', K: 'kick', S: 'special', G: 'guard' };
function parseMacro(seq) {
  return seq.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const hold = s.match(/^hold (\S+) ([\d.]+)$/); // 'hold up 0.2': a direction held that long
    if (hold) return { hold: hold[1], t: +hold[2] };
    if (s.includes('.')) return +s || 0;
    const m = s.match(/^([1-9]?)([PKSG]*)$/i);
    if (!m) return s; // word form: 'down+fwd+punch'
    return [NUMPAD[m[1] || 5], ...[...m[2].toUpperCase()].map(b => BUTTONS[b])].filter(Boolean).join('+') || 0;
  });
}
class Script {
  constructor(items) { Object.assign(this, { items, i: 0, wait: 0, hold: null }); }
  get done() { return this.i >= this.items.length && !this.hold && this.wait <= 0; }
  input(f, o, h) {
    const inp = { ...NOIN };
    if (f.freeze > 0) return inp; // the script's clock stops during hit stop, so timings hold at any hitstop
    if (this.hold) { press(inp, this.hold.k, f, o); if ((this.hold.t -= h) <= 0) this.hold = null; return inp; }
    if ((this.wait -= h) > 0) return inp;
    let it = this.items[this.i];
    if (it === undefined) return inp;
    if (typeof it === 'number') this.wait = it;
    else if (it.hold) this.hold = { k: it.hold, t: it.t };
    else if (it[0] === '@') f.force(it.slice(1));
    else {
      if (it[0] === '!') {
        if (Math.abs(o.x - f.x) > 62) { press(inp, 'fwd', f, o); return inp; }
        if (!idle(f)) return inp;
        it = it.slice(1);
      }
      press(inp, it, f, o);
    }
    this.i++;
    return inp;
  }
}

// replays a recorded tape (see World.step), one entry per substep, looping; like scripts, it waits out hit stop
class Replay {
  constructor(tape) { Object.assign(this, { tape, i: 0 }); }
  input(f) {
    if (f.freeze > 0 || !this.tape.length) return { ...NOIN };
    const e = this.tape[this.i], d = f.dir > 0;
    this.i = (this.i + 1) % this.tape.length;
    return { left: d ? e.back : e.fwd, right: d ? e.fwd : e.back, up: !!e.up, down: e.down, hop: !!e.hop, punch: e.punch, kick: e.kick, special: !!e.special, guard: !!e.guard,
      punchHeld: !!e.punchHeld, kickHeld: !!e.kickHeld, specialHeld: !!e.specialHeld };
  }
}

// engine AI: re-thinks every reaction-time interval, walks to range and throws random chains
const CHAINS = [['punch'], ['punch', 'punch'], ['punch', 'punch', 'punch'], ['kick'], ['kick', 'kick'],
  ['punch', 'kick'], ['punch', 'punch', 'kick'], ['down+kick'], ['fwd+punch', 'kick'], ['fwd+kick'], ['down+fwd+kick'], ['down+punch'], ['up+kick'],
  ['punch', 'down', 'down+fwd', 'fwd+punch'], ['punch', 'kick', 'down', 'down+back', 'back+kick'], ['punch', 'punch', 'fwd+special'], ['kick', 'special'],
  ['down+back+punch', 'down+fwd+punch'], ['back+kick'], ['down+back+kick']]; // specials cancel the chain
// difficulty (aiLevel setting): think = seconds between decisions, react = seconds before reacting to a throw, then the chance to
// guard a startup, break a throw, tech a landing, anti-air a jump and juggle a launched foe; break and tech are rolled once per event
const AI_LEVELS = {
  easy: { think: [0.3, 0.5], react: 0.18, guard: 0.15, brk: 0.1, tech: 0.1, antiAir: 0.2, juggle: 0.25 },
  normal: { think: [0.12, 0.3], react: 0.12, guard: 0.4, brk: 0.35, tech: 0.35, antiAir: 0.5, juggle: 0.6 },
  hard: { think: [0.08, 0.2], react: 0.08, guard: 0.6, brk: 0.6, tech: 0.6, antiAir: 0.7, juggle: 0.75 },
  expert: { think: [0.05, 0.12], react: 0.05, guard: 0.8, brk: 0.85, tech: 0.85, antiAir: 0.85, juggle: 0.9 },
};
// a skill level can be fine-tuned per fighter (over.aiSkill, a scenario override): only what differs from the level above
// behaviour (aiStyle setting): how it prefers to fight, separate from how well — press: biases approach vs. retreat at
// range and at close quarters, special: biases chains toward or away from ones that end in a special, grab: a dedicated
// throw attempt up close, on top of the mixups every style already has
const AI_STYLES = {
  balanced: { press: 0, special: 0, grab: 0 },
  rushdown: { press: 0.3, special: 0, grab: 0.1 },
  zoner: { press: -0.3, special: 0.3, grab: -0.08 },
  grappler: { press: 0.15, special: -0.15, grab: 0.35 },
  turtle: { press: -0.4, special: -0.1, grab: -0.08 },
};
// a fighter's own skill (over.aiSkill overrides the level) and style (over.aiStyle overrides the aiStyle setting)
const skillOf = f => ({ ...(AI_LEVELS[f.c('aiLevel')] || AI_LEVELS.normal), ...f.over.aiSkill });
const styleOf = f => AI_STYLES[f.over.aiStyle || f.c('aiStyle')] || AI_STYLES.balanced;
// the presses that make each scheme input (SPECIAL_SCHEMES), queued one after another
const SCHEME_INPUTS = { G6: ['guard+fwd'], G4: ['guard+back'], dd: ['down', 'down+special'], qcf: ['down', 'down+fwd', 'fwd+special'],
  qcb: ['down', 'down+back', 'back+special'], dp: ['fwd', 'down', 'down+fwd+special'], bP: ['punch'], bK: ['kick'], b6S: ['fwd+special'], b4S: ['back+special'],
  '7S': ['up+back+special'], '1S': ['down+back+special'] };
class Brain {
  constructor(rand, level = null) { Object.assign(this, { rand, level, t: 0, plan: null, q: [], qt: 0, held: null, brk: false, flying: false, tech: false, lying: false, wake: null, blocking: false, out: null, outT: 0 }); }
  // level (easy, normal, hard): its own, over the aiLevel setting (a server's bot, server/bots.js)
  skill(f) { return this.level && AI_LEVELS[this.level] ? { ...AI_LEVELS[this.level], ...f.over.aiSkill } : skillOf(f); }
  input(f, o, h) {
    const inp = { ...NOIN }, dist = Math.abs(o.x - f.x) - (f.ch.extent[1] + o.ch.extent[1] - 38); // the gap as between two sticks (a centaur's body is long)
    const L = this.skill(f);
    if (!f.free) this.q = [];
    // a throw: decide once whether to break it, then press P+G after the reaction time
    if (f.heldBy !== this.held) { this.held = f.heldBy; this.brk = !!f.heldBy && this.rand() < L.brk; }
    if (f.heldBy) { if (this.brk && f.c('techWindow') - f.heldT >= L.react) inp.punch = inp.guard = true; return inp; }
    // a knockdown flight: decide once whether to tech the landing (G just before touching down)
    if ((f.kd === 'fly') !== this.flying) { this.flying = f.kd === 'fly'; this.tech = this.flying && this.rand() < L.tech; }
    if (f.kd === 'fly') { inp.guard = this.tech && f.vy > 0 && f.y > -30; return inp; }
    // lying (wakeUp setting): decide once how to get up, as often as it techs: attack a foe close by, roll, or stay down a while
    if ((f.kd === 'down') !== this.lying) {
      this.lying = f.kd === 'down'; this.wake = null;
      if (this.lying && f.c('wakeUp') && this.rand() < L.tech) { const r = this.rand(); this.wake = dist < 120 && r < 0.4 ? 'kick' : r < 0.7 ? 'back' : r < 0.85 ? 'fwd' : 'guard'; }
    }
    if (f.kd === 'down') { if (this.wake) press(inp, this.wake, f, o); return inp; }
    // blockstun: decide once whether to get out (guard cancel or push block), then press after the reaction time
    if ((f.blockT > 0) !== this.blocking) {
      this.blocking = f.blockT > 0; this.out = null; this.outT = 0;
      if (this.blocking && this.rand() < L.brk * 0.3) { const s = SPECIAL_SCHEMES[f.c('specialScheme')] || {}, n = this.rand() < 0.5 ? 'guardCancel' : 'pushBlock'; if (f.special(s[n]) === n) this.out = s[n]; }
    }
    if (this.out && (this.outT += h) >= L.react) { press(inp, SCHEME_INPUTS[this.out][0], f, o); this.out = null; return inp; }
    if (this.q.length) {
      if ((this.qt -= h) <= 0) { press(inp, this.q.shift(), f, o); this.qt = this.rand(0.1, 0.16); }
      return inp;
    }
    if ((this.t -= h) <= 0) this.think(f, o, dist);
    if (this.plan === 'in') press(inp, 'fwd', f, o);
    else if (this.plan === 'out') press(inp, 'back', f, o);
    else if (this.plan === 'zin' || this.plan === 'zout') press(inp, (this.plan === 'zin' ? 'up' : 'down') + (dist > 70 ? '+fwd' : ''), f, o);
    else if (this.plan === 'guard' || this.plan === 'guardLow') press(inp, this.plan === 'guard' ? 'guard' : 'down+guard', f, o);
    else if (this.plan === 'item') inp[this.item.x > f.x ? 'right' : 'left'] = true;
    else if (this.plan === 'charge') inp.guard = inp.punchHeld = true;
    else if (this.plan === 'dash') { press(inp, 'fwd', f, o); if (dist < 120) { inp.punch = true; this.plan = null; } }
    return inp;
  }
  // queue a special of the scheme in use, if it is switched on and the fighter has its move
  special(f, n) {
    const t = SPECIAL_SCHEMES[f.c('specialScheme')]?.[n];
    if (!t || f.special(t) !== n) return false;
    this.q = SCHEME_INPUTS[t].slice(); this.qt = 0; return true;
  }
  // waiting for an attack slot: keep about waitRange off the target, and on the belt fan out in depth by rank
  hold(f, o, dist, rank) {
    const R = f.c('waitRange');
    if (dist < R - 30) { this.plan = 'out'; return; }
    if (dist > R + 50) { this.plan = 'in'; return; }
    if (f.c('plane') === 'belt') {
      const want = o.z + (rank % 2 ? 1 : -1) * f.c('zReach') * 2.5, dz = want - f.z;
      if (Math.abs(dz) > f.c('zReach')) this.plan = dz < 0 ? 'zin' : 'zout';
    }
    this.t = Math.min(this.t, 0.15); // re-check soon: a slot may free up
  }
  think(f, o, dist) {
    const r = this.rand(), L = this.skill(f), S = styleOf(f);
    this.t = this.rand(...L.think); // reaction time
    this.plan = null;
    if (!f.free) return;
    // attack slots (attackSlots setting): only the nearest few AI fighters on a target close in; the rest hang back at
    // waitRange, spread out in front of and behind it on the belt, and step in as a slot frees up
    const slots = f.c('attackSlots');
    if (slots > 0 && !o.kd) {
      const w = f.w, pack = w.fighters.filter((g, i) => g.team === f.team && !g.ko && w.ctl[i] instanceof Brain && w.nearestFoe(g) === o)
        .sort((g, k) => Math.abs(g.x - o.x) - Math.abs(k.x - o.x) || g.id - k.id);
      const rank = pack.indexOf(f);
      if (rank >= slots) { this.hold(f, o, dist, rank); return; }
    }
    // 2.5D: line up in depth first (belt: walk, lanes: sidestep), and sometimes sidestep an attack coming in
    const plane = f.c('plane'), dz = o.z - f.z;
    if (plane !== '2d' && !o.kd && idle(f) && Math.abs(dz) > f.c('zReach') * 0.7) {
      if (plane === 'belt') this.plan = dz < 0 ? 'zin' : 'zout';
      else { this.q = dz < 0 ? ['up', 'up'] : ['down', 'down']; this.qt = 0; }
      return;
    }
    if (plane === 'lanes' && idle(f) && dist < 110 && r < (o.action?.m.power ? 0.5 : 0.12)) { this.q = r < 0.2 || f.z > 0 ? ['up', 'up'] : ['down', 'down']; this.qt = 0; return; }
    // an attack starting up in front: guard it (low against lows); a fresh guard press that lands just in time parries
    if (frameState(o) === 'startup' && dist < 130 && (o.x - f.x) * f.dir > 0 && r < L.guard) {
      if (this.rand() < 0.25 && this.special(f, 'rollFwd')) return; // or roll through it
      const ht = o.action.m.height || 'mid'; // or catch it with the counter for its height
      if (this.rand() < L.brk * 0.2 && this.special(f, ht === 'low' ? 'catchLow' : ht.endsWith('high') ? 'catchHigh' : '')) return;
      this.plan = o.action.m.height === 'low' ? 'guardLow' : 'guard'; this.t = 0.3; return; }
    if (plane === 'belt' && dist > 150 && r < 0.2) { this.plan = f.z > 0 ? 'zin' : 'zout'; return; } // circle around on the belt
    if (o.kd === 'down' && dist < 140 && r < 0.15 && f.c('pounce') && f.ch.moves.pounce) { this.q = ['fwd+hop', 'down+special']; this.qt = 0; return; } // pounce
    if (o.kd === 'down' && dist < 110 && r < 0.4) { this.q = ['down', 'down+fwd', 'fwd+kick']; this.qt = 0; return; } // stomp
    if (o.kd === 'down' && dist > 150 && r < 0.3 && f.c('taunt')) { this.q = ['up+guard+special']; this.qt = 0; return; } // taunt a foe lying far off
    if (o.kd === 'down' || o.action?.m.inv) { if (dist < 90) this.plan = 'out'; return; }
    // weapons: go and pick up one lying near (P+G over it); armed, sometimes throw it from range
    const it = !f.ch.weapon && f.w.items.length ? f.w.items.filter(i => i.rest && !i.taker && Math.abs(i.x - f.x) < 260).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0] : null;
    if (it && dist > 60 && r < 0.8) { if (f.w.itemNear(f) === it) { this.q = ['punch+guard']; this.qt = 0; } else { this.plan = 'item'; this.item = it; } return; }
    if (f.ch.weapon && dist > 200 && dist < 450 && r < 0.06) { this.q = ['punch+guard']; this.qt = 0; this.plan = 'charge'; this.t = this.rand(0, 0.8); return; } // held a while: a harder throw
    if (!o.grounded && !o.kd && dist < 110 && r < L.antiAir) { this.q = ['fwd', 'down', 'down+fwd+punch']; this.qt = 0; return; } // anti-air rising
    if (o.kd === 'fly' && dist < 130 && r < L.juggle) { this.q = ['hop', 'kick']; this.qt = 0; return; }
    if (dist > 200 && r < 0.05 && this.special(f, 'teleport')) return; // appear behind
    if (dist > 220 && f.c('dash') && r < 0.3) { this.q = ['fwd', 'fwd']; this.qt = 0; this.plan = 'in'; return; } // dash, then run in
    if (dist > 150) { this.plan = r < clamp(0.25 + S.press * 0.5, 0.05, 0.6) ? 'dash' : 'in'; return; }
    if (dist > 70) { this.plan = r < clamp(0.85 + S.press, 0.15, 0.98) ? 'in' : 'out'; return; } // style: rushdown presses in more, turtle holds back
    if (r < 0.03 && this.special(f, 'rollBack')) return;
    if (S.grab && dist < 65 && r < Math.max(0, 0.08 + S.grab) && f.pick('throw', null)) { this.q = ['punch+guard']; this.qt = 0; return; } // a grappler reaches for the throw more often; balanced (0) matches today exactly
    if (r < clamp(0.12 - S.press * 0.3, 0.02, 0.4)) { this.plan = 'out'; return; }
    if (r < 0.2) return; // hesitate
    if (o.guarding && r < 0.5) { this.q = [o.crouching ? 'up+punch' : dist < 60 && r < 0.3 ? 'punch+guard' : 'down+fwd+kick']; this.qt = 0; return; } // overhead vs a low guard; throw or low vs a standing one
    // a chain to throw out: a zoner reaches for one ending in a special more often, a turtle less
    const special = c => c.some(x => x.includes('special')), pool = S.special > 0.1 ? [...CHAINS, ...CHAINS.filter(special)] : S.special < -0.1 ? CHAINS.filter(c => !special(c)) : CHAINS;
    this.q = (pool.length ? pool : CHAINS)[Math.floor(this.rand() * (pool.length || CHAINS.length))].slice(); this.qt = 0;
  }
}

function makeCtl(spec, world) {
  if (spec === 'human') return 'human';
  if (spec === 'human2') return 'human2'; // a second keyboard stream (replay branches)
  if (spec === 'ai') return new Brain(world.rand);
  if (Array.isArray(spec)) return new Script(spec);
  if (spec?.tape) return new Replay(spec.tape);
  return null;
}

// a/b = controller specs, ax/bx = start x, period = seconds before the scenario restarts, chars = character names per slot (else the current one)
const BASE_SCENARIOS = {
  'you vs dummy': { a: 'human', b: 'dummy' },
  'you vs ai': { a: 'human', b: 'ai' },
  'ai vs ai': { a: 'ai', b: 'ai' },
  'ai vs dummy': { a: 'ai', b: 'dummy' },
  // solo: just the one character, standing still - no opponent at all (b: null, the world has one fighter)
  solo: { a: 'dummy', b: null },
  'random AI vs random AI': { a: 'ai', b: 'ai', chars: ['random', 'random'] },
  // 'random player' is stubbed with the engine AI for now: a placeholder until there's a second local keyboard stream to control it
  'random player vs random player': { a: 'human', b: 'ai', chars: ['random', 'random'] },
  'random player vs random AI': { a: 'human', b: 'ai', chars: ['random', 'random'] },
  'jab spam': { a: Array(12).fill('!punch'), b: 'dummy', period: 4.5 },
  'J,J,J': { a: ['punch', 0.13, 'punch', 0.13, 'punch'], b: 'dummy', period: 2.6 },
  'K,K': { a: ['kick', 0.2, 'kick'], b: 'dummy', period: 2.6 },
  'J,J,K': { a: ['punch', 0.13, 'punch', 0.13, 'kick'], b: 'dummy', period: 2.6 },
  'J,K,K': { a: ['punch', 0.13, 'kick', 0.2, 'kick'], b: 'dummy', period: 2.6 },
  'juggle': { a: ['punch', 0.13, 'punch', 0.13, 'punch', 0.35, 'fwd+hop', { hold: 'fwd', t: 0.1 }, 'kick'], b: 'dummy', period: 3.2 },
  'sweep': { a: ['down+kick'], b: 'dummy', period: 2.4 },
  'dash punch': { a: [{ hold: 'fwd', t: 0.35 }, 'fwd+punch'], b: 'dummy', ax: 250, bx: 450, period: 2.4 },
  'air kick': { a: ['hop', 0.12, 'kick'], b: 'dummy', period: 1.6 },
  // cancels and specials (motions: 2 = down, 3 = down-forward, 6 = forward …)
  'J→rush': { a: ['punch', 0.1, 'down', 'down+fwd', 'fwd+punch'], b: 'dummy', period: 2.6 },
  'J,K→spin': { a: ['punch', 0.13, 'kick', 0.1, 'down', 'down+back', 'back+kick'], b: 'dummy', period: 2.8 },
  'rising': { a: ['fwd', 'down', 'down+fwd+punch'], b: 'dummy', period: 2.4 },
  // 2P launcher, ↑ held as it hits: the chase jump follows the victim up (chaseJump), air P, K
  'chase jump': { a: [0.2, 'down+punch', { hold: 'up', t: 0.2 }, 'punch', 0.12, 'kick'], b: 'dummy', ax: 330, bx: 372, period: 2.4 },
  'air combo': { a: ['punch', 0.13, 'punch', 0.13, 'punch', 0.3, 'fwd+hop', { hold: 'fwd', t: 0.1 }, 'punch', 0.14, 'kick'], b: 'dummy', period: 3.2 },
  // 2.5D (the plane comes with the scenario; a grid's plane axis overrides it)
  'sidestep': { a: [0.3, 'punch', 0.5, 'punch'], b: ['up', 0.05, 'up'], cfg: { plane: 'lanes' }, period: 2 },
  'ninja flip': { a: ['fwd+hop', { hold: 'fwd', t: 0.6 }, 0.3, 'back+hop', { hold: 'back', t: 0.6 }], ax: 220, b: 'dummy', cfg: { plane: 'belt' }, period: 2.6 },
  'dash & run': { a: ['fwd', 0.05, 'fwd', { hold: 'fwd', t: 0.45 }, 'fwd+punch'], ax: 120, b: 'dummy', bx: 440, period: 2.4 },
  'belt ai': { a: 'ai', b: 'ai', cfg: { plane: 'belt' } },
  'lanes ai': { a: 'ai', b: 'ai', cfg: { plane: 'lanes' } },
  // guard (G) and parry: the dummy guards standing, crouching, or taps guard just before the kick lands
  'vs guard': { a: [0.3, '!punch', 0.5, '!kick', 0.6, '!down+kick'], b: [{ hold: 'guard', t: 3 }], period: 2.6 },
  'vs low guard': { a: ['!punch', 0.5, '!kick', 0.6, '!down+kick'], b: [{ hold: 'down+guard', t: 3 }], period: 2.6 },
  'parry': { a: [0.2, 'kick', 0.4, 'punch'], b: [0.25, 'guard'], period: 2 },
  'specials (S)': { a: ['!special', 1, '!fwd+special', 1, '!up+special'], b: 'dummy', period: 4.4 },
  // the super meter: aover.superAt 0 means the meter (power, starts at 0) is always "full", so neutral S always plays
  // the super instead of the usual special — whichever character is loaded, every one has a super (src/engine/roster.js addSuper)
  'super showcase': { a: [0.3, '!special', 1.4, '!special'], b: 'dummy', aover: { superAt: 0 }, ax: 300, bx: 480, period: 3.2 },
  // throws (P+G), breaking one, the catch counters (↖ S high, ← S mid, ↙ S low), techs and air recovery (G while falling)
  'throw': { a: [0.2, 'punch+guard'], b: [{ hold: 'guard', t: 2 }], ax: 330, bx: 372, period: 2.4 },
  'back throw': { a: [0.1, { hold: 'back', t: 0.1 }, 'back+punch+guard'], b: [{ hold: 'guard', t: 2 }], ax: 330, bx: 372, period: 2.4 },
  // ↗ S turns the back: G held does not guard it (the foe's jab lands from behind), then K faces the foe again for the kick
  'fireball': { a: [0.2, '@fireball'], b: 'dummy', ax: 220, bx: 560, period: 2 },
  'laser beam': { a: [0.2, '@laserBeam'], b: 'dummy', ax: 250, bx: 560, period: 2 },
  // roster specials: a scenario's chars names the fighters (the last fills the rest)
  'flash kick': { a: [0.2, 'up+special'], b: 'dummy', chars: ['sarj', 'stick'], ax: 330, bx: 380, period: 2 },
  'lightning legs': { a: [0.2, 'special'], b: 'dummy', chars: ['zippa', 'stick'], ax: 330, bx: 372, period: 2 },
  'fireball clash': { a: [0.2, '@fireball', 0.9, '@fireball'], b: [0.2, '@fireball', 0.7, { hold: 'guard', t: 0.8 }], ax: 220, bx: 580, period: 2.6 },
  'grenade': { a: [0.2, '@grenade'], b: 'dummy', ax: 220, bx: 460, period: 2.6 },
  'multi shot': { a: [0.2, '@multiShot'], b: [{ hold: 'guard', t: 2 }], ax: 220, bx: 560, period: 2 },
  // a parried fireball reverses direction and owner (reflectShots setting) and flies back at whoever threw it
  'fireball reflect': { a: [0.2, '@fireball'], b: [1.05, 'guard'], ax: 220, bx: 560, period: 2.2 },
  'turnaround': { a: [0.2, 'up+fwd+special', 0.6, { hold: 'guard', t: 0.6 }, 'kick'], b: [0.7, '!punch'], ax: 330, bx: 400, period: 3 },
  'throw break': { a: [0.2, 'punch+guard'], b: [0.38, 'punch+guard'], ax: 330, bx: 372, period: 2.4 },
  'catch': { a: [0.3, 'kick'], b: [0.15, 'back+special'], period: 2.4 },
  // sneeko's own counter: a stationary decoy, warped away behind the foe, no retaliation
  'substitution': { a: [0.3, 'kick'], b: [0.15, 'back+special'], chars: ['stick', 'sneeko'], period: 2.4 },
  'high counter': { a: [0.3, 'punch'], b: [0.15, 'up+back+special'], period: 2.4 },
  'low counter': { a: [0.3, 'down+kick'], b: [0.15, 'down+back+special'], period: 2.4 },
  'tech': { a: ['down+kick'], b: [0.3, 'guard'], period: 2.4 },
  'air recover': { a: [0.1, '@roundhouse'], b: [0.58, 'guard'], period: 2.4 },
  // the tech window's edge (window edge test in the grid): techWindow 0.25 = 15 frames; the grab lands on frame 16, the landing on frame 28
  // P+G / G pressed on the window's 15th frame (edge) or its 14th (inside): lastFrame decides whether the edge counts
  'break edge': { a: [0.2, 'punch+guard'], b: [0.5125, 'punch+guard'], ax: 330, bx: 372, period: 2.4, chars: ['stick'], cfg: { techWindow: 0.25, hitstop: 0, slowmo: false } },
  'break inside': { a: [0.2, 'punch+guard'], b: [0.4958, 'punch+guard'], ax: 330, bx: 372, period: 2.4, chars: ['stick'], cfg: { techWindow: 0.25, hitstop: 0, slowmo: false } },
  'tech edge': { a: ['down+kick'], b: [0.2125, 'guard'], period: 2.4, chars: ['stick'], cfg: { techWindow: 0.25, hitstop: 0, slowmo: false, bounces: 0, airRecover: 0 } },
  'tech inside': { a: ['down+kick'], b: [0.2292, 'guard'], period: 2.4, chars: ['stick'], cfg: { techWindow: 0.25, hitstop: 0, slowmo: false, bounces: 0, airRecover: 0 } },
  // specials (Specials settings): rolls through a kick or away, teleport behind
  'roll through': { a: [0.1, { hold: 'guard+fwd', t: 0.1 }], b: [0.12, 'kick'], ax: 300, bx: 380, period: 2 },
  'roll back': { a: [0.2, { hold: 'guard+back', t: 0.1 }], b: 'dummy', ax: 330, bx: 400, period: 2 },
  'teleport': { a: [0.2, 'down', 0.05, 'down+special'], b: 'dummy', period: 2 },
  'wall jump': { a: [0.1, 'hop', 0.2, 'hop'], b: 'dummy', ax: 20, bx: 640, period: 1.2 },
  'ninja run': { a: ['fwd', 0.05, { hold: 'fwd', t: 1.2 }], b: 'dummy', ax: 120, bx: 900, period: 1.4 },
  'guard cancel': { a: [0.2, 'kick'], b: [{ hold: 'guard', t: 0.4 }, 'punch'], period: 2 },
  'push block': { a: [0.2, 'kick'], b: [{ hold: 'guard', t: 0.4 }, 'kick'], period: 2 },
  'just guard': { a: [0.2, 'kick'], b: [0.19, { hold: 'guard', t: 0.6 }], period: 2 },
  'wake-up attack': { a: ['down+kick'], b: [1, 'kick'], period: 2.6 },
  'wake-up roll': { a: ['down+kick'], b: [1, 'back'], period: 2.6 },
  'taunt': { a: [0.2, 'up+guard+special'], b: 'dummy', period: 1.6 },
  // S+G cycles main -> boxing -> powered: the first press just reaches boxing, the second reaches powered and charges up
  'power up': { a: [0.2, 'guard+special', 0.15, 'guard+special'], b: 'dummy', period: 2.4 },
  // houndo's S+G cycles main -> prowl -> feral: feral's body carries a built-in weapon (WEAPONS.claws, fixed: true), so
  // P / fwd+P / down+P become slash / chop / lowSlash instead of its own clawSwipe/bite/tackle - no pickup, no disarm.
  // @slash (not punch: '!' walks in on the dummy, which is only 80px off) forces it right where it lands
  'claws stance': { a: [0.2, 'guard+special', 0.1, 'guard+special', 0.4, '@slash'], b: 'dummy', chars: ['houndo'], ax: 300, bx: 380, period: 3.4 },
  'win pose': { a: [0.2, 'kick'], b: 'dummy', cfg: { health: 5 } },
  'pounce': { a: ['down+kick', 0.6, { hold: 'fwd', t: 0.35 }, 'hop', 0.1, 'down+special'], b: 'dummy', period: 3 },
  'wall bounce': { a: [0.2, '@spin', 0.5, 'hop', 0.05, 'kick'], b: 'dummy', ax: 560, bx: 640, period: 2.4 },
  'OTG stomp': { a: ['down+kick', 0.6, { hold: 'fwd', t: 0.25 }, '@stomp'], b: 'dummy', period: 3 },
  // several opponents: extra fighters are { c: controller, x, team }; same team = allies
  'you vs 2 ai': { a: 'human', b: 'ai', bx: 520, more: [{ c: 'ai', x: 640, team: 1 }] },
  'you vs 3 dummies': { a: 'human', b: 'dummy', bx: 420, more: [{ c: 'dummy', x: 520, team: 1 }, { c: 'dummy', x: 160, team: 1 }] },
  'ai 2v2': { a: 'ai', b: 'ai', more: [{ c: 'ai', x: 200, team: 0 }, { c: 'ai', x: 600, team: 1 }] },
  'ai 1v3': { a: 'ai', b: 'ai', bx: 520, more: [{ c: 'ai', x: 640, team: 1 }, { c: 'ai', x: 680, team: 1 }] },
  'ai 3-way': { a: 'ai', b: 'ai', more: [{ c: 'ai', x: 150, team: 2 }] },
  'ai free-for-all': { a: 'ai', b: 'ai', more: [{ c: 'ai', x: 150, team: 2 }, { c: 'ai', x: 650, team: 3 }] },
  // endless waves (Waves settings): enemies keep coming, wave after wave
  'endless waves': { a: 'human', b: 'ai', waves: true },
  'ai vs waves': { a: 'ai', b: 'ai', waves: true },
  // beat 'em up (Beat 'em up settings): waves on the depth belt with attack slots, back attack, food, weapon ammo and a crowd you can throw bodies into
  'street brawl': { a: 'human', b: 'ai', waves: true, props: [{ type: 'crate', x: 180 }, { type: 'crate', x: 620, z: 30 }, { type: 'chair', x: 420, z: -30 }],
    cfg: { plane: 'belt', attackSlots: 2, backAttack: true, food: 0.35, weaponUses: 8, flyHits: true, flyZ: 2, weapon: 'random' } },
  'ai street brawl': { a: 'ai', b: 'ai', waves: true, props: [{ type: 'crate', x: 180 }, { type: 'crate', x: 620, z: 30 }],
    cfg: { plane: 'belt', attackSlots: 2, backAttack: true, food: 0.35, weaponUses: 8, flyHits: true, flyZ: 2 } },
  // one-vs-many power fantasy: survival's own spawn-every-survEvery-seconds-while-under-survMax (and almost at once if
  // it ever hits zero) with survHp 0 (an enemy's own tip: "every enemy falls to one hit, all along") and no growth
  // over time or kills - mixed, passive (turtle) mooks against a player who shrugs off every hit (inv nodamage:
  // still staggers, never loses health)
  'one vs many': { a: 'human', b: 'ai', survival: true, aover: { inv: 'nodamage' }, bover: { aiStyle: 'turtle' },
    cfg: { waveMix: true, survHp: 0, survHpTime: 0, survHpKill: 0, survEvery: 3, survMax: 8 } },
  // survival (Survival settings): one enemy after another without end, tougher over time and with every one down
  'survival': { a: 'human', b: 'ai', survival: true },
  'ai survival': { a: 'ai', b: 'ai', survival: true },
  // royal rumble (Rumble settings): starts with rumbleStart fighters, each its own foe; a fresh one (never repeating)
  // runs in whenever fewer than rumbleThreshold stand, until the pool runs out — then it's last one standing
  'rumble': { a: 'human', b: 'ai', rumble: true },
  'ai rumble': { a: 'ai', b: 'ai', rumble: true },
  'sandwich': { a: ['punch', 0.13, 'punch', 0.13, 'kick', 0.7, 'punch', 0.13, 'punch', 0.13, 'kick'], b: 'dummy', bx: 372, more: [{ c: 'dummy', x: 285, team: 1 }], period: 3.4 },
  // the dummy up front (b) gets pushKicked into a dozen more packed shoulder to shoulder behind it; flyHits/flyChain
  // (set in cfg below) make the flying body clip and bowl through the whole pack instead of passing through untouched
  'crowd': { a: [0.2, '@pushKick'], ax: 140, b: 'dummy', bx: 200,
    more: Array.from({ length: 11 }, (_, i) => ({ c: 'dummy', x: 220 + i * 18, team: 1 })),
    cfg: { flyHits: true, flyChain: true, flyKnock: 0.9, flyDrag: 0.75, shakeBias: 0.6 }, period: 3.6 },
  // punches, a kick, a sweep, an air kick, a dash into a grab and throw, a special, then backs off
  'showcase': { a: ['!punch', 0.13, 'punch', 0.13, 'kick', 0.9, '!down+kick', 1.1, 'hop', 0.12, 'kick', 0.5, 'fwd', 0.05, 'fwd', 0.25, '!punch+guard', 0.8, 'special', 0.6, { hold: 'back', t: 0.6 }], b: 'dummy', ax: 250, bx: 420, period: 8 },
  // weapons (see WEAPONS): P+G picks one up and throws it; aw / bw = starts held, items = lying on the floor
  'pick up & slash': { a: [{ hold: 'fwd', t: 0.25 }, 0.1, 'punch+guard', 0.4, '!punch', 0.6, '!fwd+punch', 0.9, '!down+punch'], b: 'dummy', ax: 290, bx: 420, items: [{ type: 'sword', x: 335 }], period: 5 },
  'weapon throw': { a: [0.3, 'punch+guard'], aw: 'dagger', b: 'dummy', ax: 250, bx: 480, period: 2.4 },
  'disarm': { a: [0.2, '@launcher'], b: 'dummy', bw: 'sword', period: 2.6 },
  'weapon clash': { a: [0.3, 'punch'], b: [0.3, 'punch'], aw: 'sword', bw: 'sword', ax: 300, bx: 400, period: 2 },
  'deflect': { a: [0.3, 'punch+guard'], aw: 'dagger', b: [0.45, 'punch'], bw: 'sword', ax: 250, bx: 450, period: 2.4 },
  'sword vs staff ai': { a: 'ai', b: 'ai', aw: 'sword', bw: 'staff' },
  'weapons ai': { a: 'ai', b: 'ai', items: [{ type: 'axe', x: 330 }, { type: 'nunchucks', x: 470 }] },
  'weapons room': { a: 'human', b: 'dummy', ax: 50, bx: 750, items: [{ type: 'dagger', x: 80 }, { type: 'sword', x: 170 }, { type: 'axe', x: 260 }, { type: 'bat', x: 350 }, { type: 'nunchucks', x: 440 }, { type: 'whip', x: 530 }, { type: 'hammer', x: 620 }, { type: 'staff', x: 710 }] },
  // props (PROPS, src/engine/stage.js): breakable ones to smash for debris, moveable ones to grab and throw (P+G, same as a weapon)
  'breakable props': { a: 'human', b: 'dummy', ax: 50, bx: 760, props: [{ type: 'crate', x: 150 }, { type: 'chair', x: 280 }, { type: 'table', x: 410 }, { type: 'door', x: 540 }, { type: 'window', x: 670 }] },
  // every breakable prop at once, low hp, close together - quick to smash through them all and watch the debris pile up
  'break room': { a: 'human', b: 'dummy', ax: 60, bx: 780, cfg: { health: 0 }, props: [{ type: 'crate', x: 140 }, { type: 'crate', x: 210 }, { type: 'chair', x: 280 }, { type: 'chair', x: 340 }, { type: 'table', x: 420 }, { type: 'door', x: 540 }, { type: 'window', x: 620 }, { type: 'window', x: 690 }] },
  'prop throw': { a: 'human', b: 'dummy', ax: 50, bx: 750, props: [{ type: 'reed', x: 200 }, { type: 'spring', x: 400 }] },
  // the ball (PROPS.ball, bounce: true): a free physics body, not fixed scenery - a kick sends it flying, it bounces
  // off the floor and the walls and rolls to a stop; a thrown weapon can also bat it around. @pushKick (not fwd+kick:
  // '!' walks in on the dummy, not the ball) forces the kick right where it reaches the ball
  'ball': { a: [0.2, '@pushKick'], b: 'dummy', ax: 300, bx: 700, props: [{ type: 'ball', x: 335 }], period: 3 },
  'walk': { a: [{ hold: 'fwd', t: 0.8 }, 0.3, { hold: 'back', t: 0.8 }], b: 'dummy', ax: 250, bx: 550, period: 2.4 },
  'jump': { a: ['hop', 0.7, 'fwd+hop', 0.1, { hold: 'fwd', t: 0.5 }], b: 'dummy', ax: 250, bx: 550, period: 2 },
};
// a "<name> showcase" scenario per roster character: a few of its own signature moves, forced with '@' (gallery.js's
// trick) one after another against a dummy. An air move gets a hop first; CHARS, not CHAR_DEFS, since .air is only
// resolved on the compiled move (src/engine/roster.js runs before this file)
const SIGNATURE_MOVES = {
  hadoo: ['kiBlast', 'shoryu', 'tatsu', 'airTatsu'], grumbo: ['spinGrab', 'hugGrab', 'spinLariat'],
  jabbo: ['dashStraight', 'dashUpper', 'rushFlurry'], sneeko: ['shuriken', 'airShuriken', 'vanishKick', 'substitute'],
  zippa: ['lightningLegs', 'birdKick', 'headStomp', 'craneKick'], hicco: ['tipsyRoll', 'swayStrike', 'stumbleFist', 'fallingKick'],
  lumpo: ['hundredSlap', 'torpedo', 'beltGrab', 'sumoSplash'], sarj: ['sonicBoom', 'flashKick', 'spinKnuckle', 'kneeBazooka'],
  noodo: ['yogaFire', 'drillKick', 'yogaWarp', 'longJab'], gogili: ['rollingBall', 'verticalBall', 'electricity', 'biteGrab'],
  honky: ['swingGrab', 'waistLock', 'dropkick', 'plancha'], gloomo: ['darkOrb', 'psychoDash', 'warpClaw', 'skullDive'],
  centaur: ['trample', 'donkeyKick', 'rearButt', 'rearStrike'], houndo: ['tackle', 'clawSwipe', 'bite', 'hindKick'],
  otkopod: ['tentacleFlurry', 'eightArmSlam', 'inkBurst', 'wrapSqueeze'], clampo: ['bearHug', 'legLock', 'tackle', 'splash'],
  bonko: ['boneThrow', 'rattleRush', 'skullBash', 'boneSlam'],
};
// every character's showcase also ends on its super (src/engine/roster.js addSuper), forced the same '@' way as the rest
for (const moves of Object.values(SIGNATURE_MOVES)) moves.push('super');
for (const [name, moves] of Object.entries(SIGNATURE_MOVES)) BASE_SCENARIOS[`${name} showcase`] = {
  a: moves.flatMap(m => [...CHARS[name].moves[m].air ? ['hop', 0.15] : [], '@' + m, 1]),
  b: 'dummy', chars: [name], ax: 320, bx: 400, period: moves.length + 1.5,
};
// the stick's own showcase: the flagship/base character gets the full tour, not just a few signature moves - a walk
// and a jump first, then every move bound to its main stance in both planes (gallery.js's own GALLERY order first,
// since that's the order the rest of the app already treats as "the important ones"), then its specials, counters,
// rolls and reversals
const STICK_SHOWCASE_MOVES = [
  // the gallery's own order (GALLERY below), spelled out here since it isn't declared until after this runs
  'jab', 'cross', 'uppercut', 'kick', 'roundhouse', 'sweep', 'dashPunch', 'airKick', 'airPunch', 'rush', 'rising', 'spin', 'stomp',
  'elbow', 'pushKick', 'palms', 'fadeKick', 'hammer', 'turnKick', 'headbutt', 'flyingKnee', 'backfist', 'crescent',
  'launcher', 'bodyBlow', 'lowKick', 'crouchJab', 'backSweep', 'airUpper', 'airFlipKick', 'airHammer', 'diveKick',
  'grab', 'clinch', 'backGrab', 'airGrab', 'charge', 'risingKick', 'palmShot', 'shoulderCharge', 'jumpKick', 'groundPunch', 'airSpin',
  'catch', 'teleport', 'taunt', 'pounce', 'rollFwd', 'rollBack', 'highCounter', 'lowCounter', 'guardCancel', 'pushBlock', 'getupAttack', 'super',
];
BASE_SCENARIOS['stick showcase'] = {
  a: [{ hold: 'fwd', t: 0.5 }, 0.1, 'hop', 0.3, { hold: 'fwd', t: 0.3 }, 0.3,
    ...STICK_SHOWCASE_MOVES.flatMap(m => [...CHARS.stick.moves[m].air ? ['hop', 0.15] : [], '@' + m, 0.9])],
  b: 'dummy', chars: ['stick'], ax: 320, bx: 400, period: STICK_SHOWCASE_MOVES.length + 6,
};
// SCENARIOS: the live table (built-ins, each overridable from the builder, plus any custom ones); src/engine/scenarios.js
// applies myStore's overrides onto it (the headless engine and tests never do, so they always see the shipped values)
const SCENARIOS = { ...BASE_SCENARIOS };

// gallery: one looping cell per attack, forced with '@' so no input logic gets in the way, the target at the move's range (mv: the move)
const GALLERY = ['jab', 'cross', 'uppercut', 'kick', 'roundhouse', 'sweep', 'dashPunch', 'airKick', 'airPunch', 'rush', 'rising', 'spin', 'stomp'];
const galleryScen = (m, air = m.startsWith('air'), mv) => ({
  a: air ? ['hop', m === 'airPunch' ? 0.4 : 0.15, '@' + m] : [0.1, '@' + m], b: 'dummy',
  ax: 330, bx: 330 + (mv?.range ?? (m === 'dashPunch' ? 100 : 45)), period: 2.4,
});
// every move: the attacks above in order, then the rest (specials, rolls, weapon moves, taunts…)
const galleryMoves = (ms = currentChar().moves) => [...GALLERY.filter(m => ms[m]), ...Object.keys(ms).filter(m => !GALLERY.includes(m))];
// the gallery's movement cells: the states the body moves through between moves, each played by a short script (a = the character)
const MOVEMENTS = {
  idle: ['Standing free: the idle loop (or the procedural stance)', { a: [], b: 'dummy', bx: 560 }],
  walk: ['Walking forward, then stopping', { a: [{ hold: 'fwd', t: 0.9 }], b: 'dummy', ax: 220, bx: 640 }],
  'back walk': ['Walking backward, away from the foe', { a: [{ hold: 'back', t: 0.9 }], b: 'dummy', ax: 400, bx: 640 }],
  run: ['Dash and keep holding forward: the run', { a: ['fwd', 0.05, { hold: 'fwd', t: 0.8 }], b: 'dummy', ax: 120, bx: 700 }],
  dash: ['Double tap forward: a dash', { a: [0.2, 'fwd', 0.05, 'fwd'], b: 'dummy', ax: 220, bx: 640 }],
  'back dash': ['Double tap back: a back dash', { a: [0.2, 'back', 0.05, 'back'], b: 'dummy', ax: 400, bx: 640 }],
  crouch: ['Holding ↓: the crouch', { a: [0.2, { hold: 'down', t: 1 }], b: 'dummy', bx: 560 }],
  jump: ['A jump straight up: rise and fall', { a: [0.2, 'hop'], b: 'dummy', bx: 560 }],
  'jump forward': ['A jump with → held', { a: [0.2, 'fwd+hop', { hold: 'fwd', t: 0.6 }], b: 'dummy', ax: 220, bx: 640 }],
  flip: ['A ninja flip (flips always)', { a: [0.2, 'fwd+hop', { hold: 'fwd', t: 0.6 }], b: 'dummy', ax: 220, bx: 640, cfg: { flips: 'always' } }],
  'air dash': ['A double tap → in the air: the air dash', { a: [0.2, 'hop', 0.15, 'fwd', 0.05, 'fwd'], b: 'dummy', ax: 220, bx: 640 }],
  'wall jump': ['Jumps by a wall, then hops again: the wall jump', { a: [0.1, 'hop', 0.2, 'hop'], b: 'dummy', ax: 20, bx: 640 }],
  'air dodge': ['G in the air: the air dodge', { a: [0.2, 'hop', 0.2, 'guard'], b: 'dummy', bx: 560 }],
  guard: ['Holding G: the guard', { a: [0.2, { hold: 'guard', t: 1 }], b: 'dummy', bx: 560 }],
  'low guard': ['Holding ↓ G: the low guard', { a: [0.2, { hold: 'down+guard', t: 1 }], b: 'dummy', bx: 560 }],
  turn: ['Jumps over the foe and turns to face it', { a: [0.2, 'fwd+hop', { hold: 'fwd', t: 0.7 }], b: 'dummy', ax: 300, bx: 370, cfg: { flips: 'off' } }],
  'hit reaction': ['Struck by a kick: the hit reaction', { a: [], b: [0.3, '@kick'], ax: 375, bx: 330 }],
  blockstun: ['Blocks a kick: the blockstun', { a: [{ hold: 'guard', t: 1.2 }], b: [0.3, '@kick'], ax: 375, bx: 330 }],
  'knockdown & getup': ['Swept: the fall, lying on the floor, getting up', { a: [], b: [0.2, '@sweep'], ax: 375, bx: 330, period: 3 }],
  launched: ['Launched: the tumble through the air and the landing', { a: [], b: [0.2, '@launcher'], ax: 375, bx: 330, period: 3 }],
  dizzy: ['Dizzy: helpless, swaying, until it wears off', { a: [], b: 'dummy', bx: 560, init: w => Object.assign(w.a, { dizzyT: 2, hurtT: 2 }) }],
};
