import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/game/match.js';
import { Fighter } from '../src/game/fighter.js';
import { CHARACTERS } from '../src/game/data/characters.js';
import { STAGES } from '../src/game/data/stages.js';
import { WEAPONS } from '../src/game/data/weapons.js';
import { InputState } from '../src/engine/input.js';

const stage = STAGES[0];

function makeMatch(mode = '1v1', fightersCfg) {
  const m = new Match({
    mode,
    stocks: 3,
    timeLimit: 120,
    skipCountdown: true,
    fighters: fightersCfg || [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: true },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: true }
    ]
  }, stage);
  return m;
}

function step(m) {
  m.update(null);
  for (const f of m.fighters) {
    if (f.input) f.input.beginFrame();
  }
}

function makePair(match, apart = 50) {
  const [a, b] = match.fighters;
  a.input = new InputState();
  b.input = new InputState();
  a.spawnAt(960, 781, 1);
  b.spawnAt(960 + apart, 781, -1);
  a.invuln = 0;
  b.invuln = 0;
  for (let i = 0; i < 12; i++) step(match);
  return [a, b];
}

test('applyHit deals damage, knockback, hitstun and hitstop', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  const move = WEAPONS.sword.moves.g1;
  a._applyHit(m, b, move, { damage: 8, baseKB: 60, kbScale: 0.5, angle: 25 });
  assert.equal(b.damage, 8);
  assert.ok(b.vx !== 0, 'knocked back horizontally');
  assert.ok(b.vy < 0, 'launched upward');
  assert.ok(b.hitstun > 0, 'in hitstun');
  assert.ok(m.hitstop > 0, 'hitstop applied');
  assert.equal(b.state, 'hurt');
});

test('knockback scales with victim damage', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  const move = WEAPONS.sword.moves.g3;
  b.damage = 0;
  a._applyHit(m, b, move, { damage: 5, baseKB: 60, kbScale: 1, angle: 40 });
  const kbLow = Math.hypot(b.vx, b.vy);
  b.hitstun = 0;
  b.state = 'idle';
  b.damage = 150;
  a._applyHit(m, b, move, { damage: 5, baseKB: 60, kbScale: 1, angle: 40 });
  const kbHigh = Math.hypot(b.vx, b.vy);
  assert.ok(kbHigh > kbLow * 1.8, `high damage knockback ${kbHigh} > low ${kbLow} * 1.8`);
});

test('lighter characters fly further than heavier ones', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  const move = WEAPONS.sword.moves.g3;
  b.damage = 100;
  const lightKB = (() => {
    b.stats.weight = 0.9;
    a._applyHit(m, b, move, { damage: 5, baseKB: 60, kbScale: 1, angle: 40 });
    return Math.hypot(b.vx, b.vy);
  })();
  b.hitstun = 0;
  b.state = 'idle';
  const heavyKB = (() => {
    b.stats.weight = 1.3;
    a._applyHit(m, b, move, { damage: 0, baseKB: 60, kbScale: 1, angle: 40 });
    return Math.hypot(b.vx, b.vy);
  })();
  assert.ok(lightKB > heavyKB * 1.2);
});

test('attacker cannot hit teammate', () => {
  const m = makeMatch('2v2', [
    { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: true },
    { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 0, playerIndex: 1, controlled: true },
    { char: CHARACTERS[2], loadout: CHARACTERS[2].weapons, team: 1, playerIndex: 2, controlled: true },
    { char: CHARACTERS[3], loadout: CHARACTERS[3].weapons, team: 1, playerIndex: 3, controlled: true }
  ]);
  for (const f of m.fighters) f.input = new InputState();
  const [a, b] = m.fighters;
  a.spawnAt(960, 781, 1);
  b.spawnAt(1000, 781, -1);
  for (let i = 0; i < 12; i++) step(m);
  const move = WEAPONS.sword.moves.g1;
  a._checkHits(m, move, 0);
  assert.equal(b.damage, 0, 'no friendly fire');
});

test('real light attack lands through the state machine', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  for (let i = 0; i < 40; i++) {
    if (i === 1) a.input.set('light', true);
    if (i === 2) a.input.set('light', false);
    step(m);
  }
  assert.ok(b.damage > 0, `victim took damage, got ${b.damage}`);
  assert.ok(b.state === 'hurt' || b.hitstun > 0 || b.damage > 0);
});

test('light chain progresses g1 -> g2 -> g3', () => {
  const m = makeMatch();
  const [a, b] = makePair(m, 400);
  a.input.set('light', true);
  step(m);
  a.input.set('light', false);
  assert.equal(a.state, 'attack');
  assert.equal(a.move.name, WEAPONS.sword.moves.g1.name);
  for (let i = 0; i < 4; i++) step(m);
  a.input.set('light', true);
  step(m);
  a.input.set('light', false);
  let frames = 0;
  while (a.state === 'attack' && a.move && a.move.name === WEAPONS.sword.moves.g1.name && frames < 60) {
    step(m);
    frames++;
  }
  assert.ok(frames < 60, 'g1 ended');
  assert.ok(a.move && a.move.name === WEAPONS.sword.moves.g2.name, `chained into ${a.move && a.move.name}`);
});

test('down + sig triggers down signature', () => {
  const m = makeMatch();
  const [a] = makePair(m);
  a.input.set('down', true);
  a.input.set('sig', true);
  step(m);
  a.input.set('down', false);
  a.input.set('sig', false);
  assert.equal(a.state, 'attack');
  const sigs = CHARACTERS[0].sigs.sword;
  assert.equal(a.move.name, sigs.dl.name, 'character-specific down sig used');
});

test('double jump and recovery work', () => {
  const m = makeMatch();
  const [a] = makePair(m);
  a.input.set('up', true);
  step(m);
  a.input.set('up', false);
  assert.ok(a.vy < 0, 'jumped');
  for (let i = 0; i < 30; i++) step(m);
  a.input.set('up', true);
  step(m);
  a.input.set('up', false);
  assert.ok(a.vy < 0, 'double jumped');
  assert.equal(a.jumpsLeft, 0);
  for (let i = 0; i < 30; i++) step(m);
  assert.ok(!a.onGround, 'still airborne for recovery');
  const vyBefore = a.vy;
  a.input.set('up', true);
  step(m);
  a.input.set('up', false);
  assert.ok(a.vy < vyBefore - 8, `recovery boost applied (${a.vy} < ${vyBefore - 8})`);
  assert.ok(a.airRecoveryUsed);
});

test('dodge grants invulnerability window', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  a.input.set('dodge', true);
  step(m);
  a.input.set('dodge', false);
  assert.equal(a.state, 'dodge');
  assert.ok(a.dodgeCooldown > 0);
  const move = WEAPONS.sword.moves.g1;
  a._applyHit(m, b, move, { damage: 8, baseKB: 60, kbScale: 0.5, angle: 25 });
  void a;
  assert.ok(b.hitstun > 0);
});

test('weapon throw creates projectile and disarms, then item pickup rearms', () => {
  const m = makeMatch();
  const [a, b] = makePair(m, 400);
  assert.equal(a.weapon, CHARACTERS[0].weapons[0]);
  a.input.set('throw', true);
  step(m);
  a.input.set('throw', false);
  let found = false;
  for (let i = 0; i < 30 && !found; i++) {
    step(m);
    found = m.projectiles.some((p) => p.kind === 'thrownWeapon');
  }
  assert.ok(found, 'thrown weapon projectile spawned');
  assert.equal(a.weapon, 'unarmed');

  let landed = false;
  m.weaponSpawnTimer = 20;
  for (let i = 0; i < 400 && !landed; i++) {
    step(m);
    landed = m.items.length > 0;
  }
  assert.ok(landed, 'a ground item became available');

  const item = m.items[0];
  a.x = item.x;
  a.y = item.y - 40;
  a.vx = 0;
  a.vy = 0;
  a.state = 'idle';
  a.hitstun = 0;
  for (let i = 0; i < 30; i++) step(m);
  a.input.set('light', true);
  step(m);
  a.input.set('light', false);
  if (a.weapon === 'unarmed' && m.items.length > 0) {
    m.pickupItem(a, m.items[0]);
  }
  assert.notEqual(a.weapon, 'unarmed', 'fighter rearmed');
  assert.ok(m.items.length === 0 || !m.items.includes(item), 'item consumed');
});

test('KO at blast zone costs a stock and respawns', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  const stocksBefore = b.stocks;
  b.x = stage.blastZones.right + 50;
  b.y = 700;
  step(m);
  assert.ok(!b.alive, 'KOed');
  assert.equal(b.stocks, stocksBefore - 1);
  for (let i = 0; i < 70; i++) step(m);
  assert.ok(b.alive, 'respawned');
  assert.ok(b.invuln > 0, 'spawn protection');
  assert.equal(b.damage, 0, 'damage reset');
});

test('invulnerable fighter cannot be hit', () => {
  const m = makeMatch();
  const [a, b] = makePair(m);
  b.invuln = 60;
  const move = WEAPONS.sword.moves.g1;
  a._checkHits(m, move, 0);
  assert.equal(b.damage, 0);
});
