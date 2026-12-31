// beat 'em up rules (Beat 'em up settings): each is off by default and does its job when on
const test = require('node:test'), assert = require('node:assert/strict'), load = require('./load');
const { run } = load();

test('back attack: P+K turns to the foe behind, spins and costs health; off by default', () => {
  const go = cfg => run(`(() => { const w = new World({ a: [0.1, 'punch+kick'], b: 'dummy', ax: 400, bx: 445, more: [{ c: 'dummy', x: 350, team: 1 }], cfg: ${JSON.stringify(cfg)} }, {}, 7, [CHARS.stick, CHARS.stick]); w.loop = false;
    let said = '', minX = w.a.x; for (let i = 0; i < 24; i++) { w.advance(1/60, NOIN); if (w.a.label === 'BACK ATTACK') said = w.a.label; minX = Math.min(minX, w.a.x); }
    return { said, minX, hp: w.a.hp, move: w.a.action?.name || '' }; })()`);
  const on = go({ backAttack: true, backAttackCost: 4 });
  assert.equal(on.said, 'BACK ATTACK'); assert.ok(on.minX < 398, 'turned and lunged at the foe behind: ' + on.minX); assert.equal(on.hp, 96);
  const off = go({});
  assert.equal(off.said, ''); assert.equal(off.hp, 100);
});

test('food: dropped food heals a hurt fighter walking over it; food 0 never drops any', () => {
  const go = k => run(`(() => { const w = new World({ a: 'dummy', b: 'dummy', ax: 300, bx: 600, cfg: { food: ${k}, foodHeal: 25 } }, {}, 7, [CHARS.stick, CHARS.stick]); w.loop = false;
    w.a.hp = 50; w.maybeFood(w.a.x, w.a.z); const dropped = w.food.length;
    for (let i = 0; i < 60; i++) w.advance(1/60, NOIN); return [dropped, w.a.hp, w.food.length].join(' '); })()`);
  assert.equal(go(1), '1 75 0');
  assert.equal(go(0), '0 50 0');
});

test('food pickup by button: walking over it does nothing, P+G over it eats it', () => {
  const go = a => run(`(() => { const w = new World({ a: ${a}, b: 'dummy', ax: 300, bx: 600, cfg: { food: 1, foodHeal: 25, foodPickup: 'button' } }, {}, 7, [CHARS.stick, CHARS.stick]); w.loop = false;
    w.a.hp = 50; w.maybeFood(w.a.x, w.a.z);
    for (let i = 0; i < 60; i++) w.advance(1/60, NOIN); return [w.a.hp, w.food.length].join(' '); })()`);
  assert.equal(go("'dummy'"), '50 1', 'standing on it: not eaten');
  assert.equal(go("[0.5, 'punch+guard']"), '75 0', 'P+G: eaten');
});

test('weapon uses: a weapon snaps after weaponUses swings; unlimited by default', () => {
  const go = cfg => run(`(() => { const w = new World({ a: ['punch', 0.6, 'punch', 0.6, 'punch'], aw: 'bat', b: 'dummy', ax: 300, bx: 600, cfg: ${JSON.stringify(cfg)} }, {}, 7, [CHARS.stick, CHARS.stick]); w.loop = false;
    for (let i = 0; i < 150; i++) w.advance(1/60, NOIN); return w.a.ch.weapon || 'none'; })()`);
  assert.equal(go({ weaponUses: 2 }), 'none');
  assert.equal(go({}), 'bat');
});

test('attack slots: with one slot, fewer AI fighters crowd the target at once', () => {
  const go = cfg => run(`(() => { const w = new World({ a: 'dummy', b: 'ai', ax: 400, bx: 650, more: [{ c: 'ai', x: 150, team: 1 }, { c: 'ai', x: 700, team: 1 }, { c: 'ai', x: 100, team: 1 }],
    cfg: ${JSON.stringify({ plane: 'belt', ...cfg })} }, {}, 7, [CHARS.stick, CHARS.stick]); w.loop = false;
    let close = 0; for (let i = 0; i < 300; i++) { w.advance(1/60, NOIN); w.a.hp = 100; if (i > 120) close += w.fighters.slice(1).filter(f => Math.abs(f.x - w.a.x) < 110).length; }
    return close; })()`);
  const one = go({ attackSlots: 1 }), all = go({});
  assert.ok(one < all, `one slot: ${one} close-frames vs ${all} with everyone rushing in`);
});

test('street brawl scenario: runs with every beat em up rule on', () => {
  const out = run(`(() => { const w = new World(SCENARIOS['ai street brawl'], {}, 7); w.loop = false;
    for (let i = 0; i < 600 && !w.done; i++) w.advance(1/60, NOIN); return [w.cfg.plane, w.cfg.attackSlots, w.cfg.backAttack, w.wave >= 1].join(' '); })()`);
  assert.equal(out, 'belt 2 true true');
});
