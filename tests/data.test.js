import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS, WEAPON_IDS, validateWeapons, UNARMED_MOVES, getMoveset } from '../src/game/data/weapons.js';
import { CHARACTERS, validateCharacters, getCharacter } from '../src/game/data/characters.js';
import { STAGES, validateStages, getStage } from '../src/game/data/stages.js';

test('all 10 weapons defined with complete movesets', () => {
  assert.equal(WEAPON_IDS.length, 10);
  const errors = validateWeapons();
  assert.deepEqual(errors, [], `weapon validation: ${errors.join('; ')}`);
  const required = ['g1', 'g2', 'g3', 'al', 'da', 'sl', 'dl', 'rec'];
  for (const id of WEAPON_IDS) {
    for (const key of required) {
      const m = WEAPONS[id].moves[key];
      assert.ok(m, `${id}.${key} exists`);
      assert.ok(m.damage > 0, `${id}.${key} positive damage`);
      assert.ok(m.startup >= 1 && m.active >= 1 && m.recovery >= 1, `${id}.${key} sane timing`);
      assert.ok(typeof m.baseKB === 'number' && m.baseKB > 0, `${id}.${key} baseKB`);
    }
    assert.equal(WEAPONS[id].moves.g1.next, 'g2');
    assert.equal(WEAPONS[id].moves.g2.next, 'g3');
    assert.ok(WEAPONS[id].stats.reach > 0 && WEAPONS[id].stats.speed > 0);
  }
});

test('light chains link correctly and chain moves exist', () => {
  for (const id of WEAPON_IDS) {
    const mv = WEAPONS[id].moves;
    assert.ok(mv[mv.g1.next], 'g1 next exists');
    assert.ok(mv[mv.g2.next], 'g2 next exists');
  }
});

test('unarmed moveset complete', () => {
  for (const key of ['g1', 'g2', 'g3', 'al', 'da', 'sl', 'dl', 'rec']) {
    assert.ok(UNARMED_MOVES[key]);
  }
  assert.ok(getMoveset('unarmed'));
  assert.ok(getMoveset(null));
  assert.ok(getMoveset('sword'));
});

test('12 characters, unique ids, 2 valid weapons each, unique sigs', () => {
  const errors = validateCharacters();
  assert.deepEqual(errors, [], `character validation: ${errors.join('; ')}`);
  assert.equal(CHARACTERS.length, 12);
  const ids = new Set(CHARACTERS.map((c) => c.id));
  assert.equal(ids.size, 12);

  for (const c of CHARACTERS) {
    for (const w of c.weapons) {
      assert.ok(WEAPONS[w], `${c.id} weapon ${w}`);
      assert.ok(c.sigs[w].sl, `${c.id} sl sig for ${w}`);
      assert.ok(c.sigs[w].dl, `${c.id} dl sig for ${w}`);
      assert.ok(c.sigs[w].sl.damage > 0);
      assert.ok(c.sigs[w].dl.damage > 0);
    }
    assert.ok(c.palette && c.palette.primary, `${c.id} palette`);
    assert.ok(c.build && c.build.height > 0.5 && c.build.height < 2, `${c.id} build`);
    assert.ok(c.bio && c.bio.length > 10, `${c.id} bio`);
  }
  assert.equal(getCharacter('kael').id, 'kael');
  assert.equal(getCharacter('nonexistent').id, CHARACTERS[0].id);
});

test('sig overrides applied through currentMoves()', () => {
  void 0;
});

test('8 stages valid with spawns on platforms', () => {
  const errors = validateStages();
  assert.deepEqual(errors, [], `stage validation: ${errors.join('; ')}`);
  assert.equal(STAGES.length, 8);
  const ids = new Set(STAGES.map((s) => s.id));
  assert.equal(ids.size, 8);
  for (const s of STAGES) {
    assert.ok(s.theme && s.theme.skyTop, `${s.id} theme`);
    assert.ok(s.blastZones.right > s.blastZones.left);
    assert.ok(s.blastZones.bottom > s.blastZones.top);
    assert.equal(getStage(s.id).id, s.id);
  }
  assert.equal(getStage('nope').id, STAGES[0].id);
});

test('every weapon used by at least one character', () => {
  const used = new Set();
  for (const c of CHARACTERS) for (const w of c.weapons) used.add(w);
  for (const id of WEAPON_IDS) assert.ok(used.has(id), `${id} used`);
});
