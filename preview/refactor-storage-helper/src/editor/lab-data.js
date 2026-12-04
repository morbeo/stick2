'use strict';
// ---------- the lab's tables (no DOM, no state): plot groups, presets and powers, combo fx, impacts and blows ----------
// loaded before lab.js; lab.js, lab-draw.js, lab-ctx.js and lab-input.js are the rest of the fight modes
// what the little plot under a grid cell shows, by the swept variable
const GROUP = {
  spring: ['filter', 'dampRate', 'freq', 'zeta', 'response', 'followThru'],
  ease: ['easing'],
  stop: ['hitstop', 'hitstopAtk', 'hitstopFin', 'hitstopDecay', 'hitstopBudget', 'hitShake'],
  move: ['maxSpeed', 'accel', 'decel', 'jumpVel', 'gravity', 'jumpSquat'],
};
const plotKind = k => SCOPE_SERIES[k] || GROUP[k] ? k : Object.keys(GROUP).find(g => GROUP[g].includes(k)) || 'scope';
const PRESET_TIPS = {
  raw: 'No tween, no spring, no juice: poses snap from key to key.',
  tweened: 'Keyframes eased, no spring, no juice.',
  spring: 'Tween + spring filter, no juice.',
  floaty: 'Slow, loose springs on top of the defaults.',
  juicy: 'Everything on: the defaults.',
};
const POWER_TIPS = {
  normal: 'Default hit power and bounces.',
  heavy: 'Harder blows (power × 1.6), longer hit stop, a second floor bounce.',
  smash: 'Blows send bodies across the screen (power × 2.3): bouncy floor and walls, and a ceiling.',
  pinball: 'Power × 3, everything bounces: floor, walls and ceiling nearly lossless, the floor slippery.',
};
const POWER_ICONS = { normal: 'sports_mma', heavy: 'gavel', smash: 'crisis_alert', pinball: 'cyclone' };

// combo fx test (X only): one cell per escalation, each on top of all escalations off
const FX_OFF = { comboStop: 0, comboShake: 0, comboZoom: 0, comboSpeed: 0, comboTime: 0 };
const COMBO_FX = { none: {}, 'longer pauses': { comboStop: 0.3 }, 'shorter pauses': { comboStop: -0.15 }, 'growing shake': { comboShake: 0.5 },
  'growing zoom': { comboZoom: 0.5 }, 'faster attacks': { comboSpeed: 0.2 }, 'faster game': { comboTime: 0.2 }, 'slower game': { comboTime: -0.12 },
  everything: { comboStop: 0.2, comboShake: 0.4, comboZoom: 0.4, comboSpeed: 0.12, comboTime: 0.1 } };
const AXIS_SCENS = ['J,J,K', 'sweep', 'ai vs ai'], CANCEL_SCENS = ['J,J,K', 'air combo', 'J,K→spin'],
  PLANE_SCENS = ['sidestep', 'ninja flip', 'dash & run', 'ai vs ai'], EDGE_SCENS = ['break inside', 'break edge', 'tech inside', 'tech edge'];

// impact: standard hits on the current character, struck by the stick fighter
const IMPACTS = {
  'jab (high)': ['A light high jab: a short hit reaction, no fall', { a: [0.1, '@jab'] }],
  'kick (mid)': ['A mid kick: a heavier hit reaction', { a: [0.1, '@kick'] }],
  'sweep (low)': ['Takes the legs: a fall from the feet', { a: [0.1, '@sweep'], bx: 380 }],
  roundhouse: ['A high knockdown: the body tips over its feet', { a: [0.1, '@roundhouse'], bx: 385 }],
  launcher: ['Launched up into the air, then the fall', { a: [0.1, '@launcher'] }],
  'wall splat': ['Kicked into the wall: it sticks for a moment, then drops', { a: [0.1, '@turnKick'], ax: 640, bx: 700 }],
  'ground bounce': ['An overhead that bounces it off the floor', { a: [0.1, '@hammer'] }],
  crumple: ['Folds where it stands', { a: [0.1, '@charge'], bx: 380 }],
  'K.O.': ['The fight\'s last hit: the body goes limp', { a: [0.1, '@roundhouse'], bx: 385, cfg: { health: 100 }, init: w => { w.b.hp = 1; } }],
};

// impact's ragdoll view: one body alone, struck by blows from nobody (buttons) or drags. A blow: a stick move's hit (no damage) on the bone
// at a share of the body's height ([move, height share, tip]); K.O. takes the last health first
const BLOWS = {
  high: ['jab', 0.9, 'A light high hit to the head: a short reaction'], mid: ['kick', 0.6, 'A mid kick to the body'],
  low: [{ power: 1, knock: 140, stun: 0.35, height: 'low' }, 0.15, 'A low kick to the shin: a stagger, no fall'],
  sweep: ['sweep', 0.1, 'Takes the legs: a fall from the feet'], launcher: ['launcher', 0.6, 'Launched up into the air, then the fall'],
  overhead: ['hammer', 0.9, 'An overhead that bounces it off the floor'], knockdown: ['roundhouse', 0.9, 'A high knockdown: the body tips over its feet'],
  crumple: ['charge', 0.6, 'Folds where it stands'], 'K.O.': ['roundhouse', 0.9, 'The last hit: the body goes limp (the fight restarts after it)'],
};
const BLOW_POWER = { light: 0.6, normal: 1, heavy: 1.7 };
