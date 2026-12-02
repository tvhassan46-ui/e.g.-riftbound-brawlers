import { test } from 'node:test';
import assert from 'node:assert/strict';
import { integrate, applyGravity, isOutOfBounds, outDirection, circleVsRect, circleVsCircle } from '../src/game/physics.js';

const SOLID = { x: 800, y: 820, w: 480, h: 130, type: 'solid', style: 'stone' };
const SOFT = { x: 480, y: 600, w: 220, h: 26, type: 'soft', style: 'wood' };
const stage = {
  platforms: [SOLID, SOFT],
  blastZones: { left: -260, right: 2260, top: -420, bottom: 1500 }
};

function makeEntity(x, y, w = 34, h = 78) {
  return { x, y, vx: 0, vy: 0, w, h, dropTimer: 0, onGround: false, groundType: null, groundPlat: null };
}

test('fighter falls and lands on solid platform', () => {
  const e = makeEntity(1000, 700);
  for (let i = 0; i < 120; i++) {
    applyGravity(e, false);
    integrate(e, stage, {});
    if (e.onGround) break;
  }
  assert.ok(e.onGround, 'landed');
  assert.equal(e.vy, 0);
  assert.equal(e.y, SOLID.y - 39, 'rests on top of platform');
});

test('fighter cannot fall through solid when walking', () => {
  const e = makeEntity(1000, 819);
  e.vy = 0;
  integrate(e, stage, {});
  assert.ok(e.onGround);
});

test('soft platform only catches from above while falling', () => {
  const e = makeEntity(590, 560);
  e.vy = 8;
  integrate(e, stage, {});
  assert.ok(e.onGround, 'lands on soft platform from above');
  assert.equal(e.groundType, 'soft');

  const e2 = makeEntity(590, 640);
  e2.vy = -8;
  for (let i = 0; i < 20; i++) {
    applyGravity(e2, false);
    e2.vy = -8;
    integrate(e2, stage, {});
  }
  assert.ok(!e2.onGround, 'passes through soft platform while rising');
  assert.ok(e2.y < 560, `moved up through it (y=${e2.y})`);
});

test('drop-through lets fighter pass soft platform', () => {
  const e = makeEntity(590, 560);
  e.vy = 8;
  integrate(e, stage, {});
  assert.ok(e.onGround);
  e.dropTimer = 10;
  e.vy = 2;
  integrate(e, stage, {});
  assert.ok(!e.onGround, 'dropped through');
});

test('walls block horizontal movement', () => {
  const e = makeEntity(770, 700);
  e.vx = 10;
  integrate(e, stage, {});
  assert.ok(e.x <= SOLID.x - e.w / 2 + 1, 'blocked by left wall');
});

test('gravity caps at max fall speed', () => {
  const e = makeEntity(1000, 0);
  for (let i = 0; i < 200; i++) applyGravity(e, false);
  assert.ok(e.vy <= 15.001, `capped at 15, got ${e.vy}`);
  const e2 = makeEntity(1000, 0);
  for (let i = 0; i < 200; i++) applyGravity(e2, true);
  assert.ok(e2.vy <= 22.001, `fast fall capped at 22, got ${e2.vy}`);
});

test('blast zone detection and direction', () => {
  const e = makeEntity(-300, 700);
  assert.ok(isOutOfBounds(e, stage));
  assert.equal(outDirection(e, stage), 'left');
  const e2 = makeEntity(2300, 700);
  assert.equal(outDirection(e2, stage), 'right');
  const e3 = makeEntity(1000, 1600);
  assert.equal(outDirection(e3, stage), 'bottom');
  const e4 = makeEntity(1000, 700);
  assert.ok(!isOutOfBounds(e4, stage));
});

test('collision shape helpers', () => {
  assert.ok(circleVsRect(0, 0, 10, { x: -5, y: -5, w: 10, h: 10 }));
  assert.ok(!circleVsRect(100, 100, 10, { x: -5, y: -5, w: 10, h: 10 }));
  assert.ok(circleVsCircle(0, 0, 5, 8, 0, 5));
  assert.ok(!circleVsCircle(0, 0, 5, 20, 0, 5));
});
