import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/game/match.js';
import { AIController } from '../src/game/ai.js';
import { CHARACTERS } from '../src/game/data/characters.js';
import { STAGES } from '../src/game/data/stages.js';
import { RNG } from '../src/engine/rng.js';

function runHeadless(seconds, stage, mode = '1v1', levels = ['medium', 'hard']) {
  const cfgs = [];
  const teams = mode === '2v2' ? [0, 0, 1, 1] : mode === 'ffa' ? [0, 1, 2, 3] : [0, 1];
  const count = mode === 'ffa' ? 4 : mode === '2v2' ? 4 : 2;
  for (let i = 0; i < count; i++) {
    cfgs.push({
      char: CHARACTERS[i % CHARACTERS.length],
      loadout: CHARACTERS[i % CHARACTERS.length].weapons,
      team: teams[i],
      playerIndex: i,
      controlled: false
    });
  }
  const match = new Match({ mode, stocks: 99, timeLimit: 0, skipCountdown: true, fighters: cfgs }, stage);
  const controllers = match.fighters.map((f, i) => new AIController(f, levels[i % levels.length], new RNG(1000 + i).next));

  const totalFrames = Math.round(seconds * 60);
  let maxDamage = 0;
  let koCount = 0;
  for (let i = 0; i < totalFrames && !match.over; i++) {
    for (const c of controllers) c.update(match);
    match.update(null);
    if (i % 300 === 0) {
      for (const f of match.fighters) {
        assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y), `fighter position finite at frame ${i}`);
        assert.ok(Number.isFinite(f.vx) && Number.isFinite(f.vy), `fighter velocity finite at frame ${i}`);
        assert.ok(f.damage >= 0 && f.damage <= 999);
      }
      assert.ok(match.projectiles.length < 100, 'projectiles bounded');
      assert.ok(match.items.length <= 3, 'items bounded');
    }
    maxDamage = Math.max(maxDamage, ...match.fighters.map((f) => f.damage));
    koCount += match.fighters.filter((f) => !f.alive).length;
  }
  return { match, maxDamage, koCount };
}

test('headless 1v1 AI vs AI: combat happens, no crashes, sane state', () => {
  const { match, maxDamage } = runHeadless(60, STAGES[0], '1v1', ['hard', 'hard']);
  assert.ok(maxDamage > 0, `damage was dealt over 60s (max ${maxDamage})`);
  assert.ok(match.frame > 3000, 'simulated full duration');
});

test('headless matches run on every stage without errors', () => {
  for (const stage of STAGES) {
    const { match } = runHeadless(12, stage, '1v1', ['medium', 'medium']);
    assert.ok(match.frame > 500, `${stage.id}: simulated`);
    for (const f of match.fighters) {
      assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y), `${stage.id} finite`);
    }
  }
});

test('headless 2v2 and FFA run', () => {
  for (const mode of ['2v2', 'ffa']) {
    const { match } = runHeadless(15, STAGES[3], mode, ['medium', 'medium', 'easy', 'easy']);
    assert.ok(match.frame > 500, `${mode} simulated`);
    assert.equal(match.fighters.length, 4);
  }
});

test('time limit ends the match with a winner', () => {
  const match = new Match({
    mode: '1v1', stocks: 3, timeLimit: 1, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'dummy' }
    ]
  }, STAGES[1]);
  for (let i = 0; i < 80; i++) match.update(null);
  assert.ok(match.over, 'match over after timer');
  assert.ok(match.result, 'result exists');
  assert.ok(match.result.winners.length >= 1, 'winner declared');
  assert.ok(match.result.winners.every((f) => f.state === 'victory'), 'winners in victory pose');
});

test('elimination ends the match', () => {
  const match = new Match({
    mode: '1v1', stocks: 1, timeLimit: 0, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'dummy' }
    ]
  }, STAGES[0]);
  const loser = match.fighters[1];
  for (let i = 0; i < 3; i++) {
    loser.x = match.stage.blastZones.right + 100;
    loser.y = 700;
    loser.alive = true;
    for (let k = 0; k < 80; k++) match.update(null);
    if (match.over) break;
  }
  assert.ok(match.over, 'match over after all stocks lost');
  assert.equal(match.winnerTeam, 0);
});

test('training mode never ends and dummy respawns forever', () => {
  const match = new Match({
    mode: 'training', stocks: 3, timeLimit: 0, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'dummy' }
    ]
  }, STAGES[5]);
  for (let i = 0; i < 60 * 30; i++) {
    if (i % 1200 === 0) {
      match.fighters[1].x = match.stage.blastZones.bottom + 10;
      match.fighters[1].y = 1400;
    }
    match.update(null);
  }
  assert.ok(!match.over, 'training never ends');
  assert.ok(match.fighters[1].stocks >= 1, 'stocks never run out in training');
});

test('weapon spawn items appear over time', () => {
  const match = new Match({
    mode: '1v1', stocks: 3, timeLimit: 0, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'dummy' }
    ]
  }, STAGES[0]);
  match.weaponSpawnTimer = 10;
  for (let i = 0; i < 30; i++) match.update(null);
  void match;
  assert.ok(match.items.length > 0, 'weapon spawned as item');
});

test('serialize/applySnapshot roundtrip preserves state', () => {
  const match = new Match({
    mode: '1v1', stocks: 3, timeLimit: 90, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'medium' }
    ]
  }, STAGES[2]);
  for (let i = 0; i < 240; i++) match.update(null);
  const snap = match.serialize();

  const match2 = new Match({
    mode: '1v1', stocks: 3, timeLimit: 90, skipCountdown: true,
    fighters: [
      { char: CHARACTERS[0], loadout: CHARACTERS[0].weapons, team: 0, playerIndex: 0, controlled: false, ai: 'dummy' },
      { char: CHARACTERS[1], loadout: CHARACTERS[1].weapons, team: 1, playerIndex: 1, controlled: false, ai: 'dummy' }
    ]
  }, STAGES[2]);
  match2.applySnapshot(snap);
  for (let i = 0; i < match.fighters.length; i++) {
    const a = match.fighters[i];
    const b = match2.fighters[i];
    assert.equal(Math.round(a.x), Math.round(b.x), `fighter ${i} x matches`);
    assert.equal(Math.round(a.y), Math.round(b.y), `fighter ${i} y matches`);
    assert.equal(a.weapon, b.weapon);
    assert.equal(a.state, b.state);
    assert.equal(a.stocks, b.stocks);
  }
  assert.equal(match.timeLeftSeconds(), match2.timeLeftSeconds());
});
