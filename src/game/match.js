import { COMBAT, FPS } from './constants.js';
import { Fighter, buildMoveLookup } from './fighter.js';
import { WEAPONS } from './data/weapons.js';
import { isOutOfBounds, outDirection, groundAt } from './physics.js';
import { Emitter } from '../engine/events.js';
import { clamp } from '../engine/math.js';

let nextItemId = 1;

export class Match {
  constructor(cfg, stage, emitter = new Emitter()) {
    this.cfg = cfg;
    this.stage = stage;
    this.events = emitter;
    this.mode = cfg.mode || '1v1';
    this.stocksPerPlayer = cfg.stocks !== undefined ? cfg.stocks : 3;
    this.timeLimitFrames = cfg.timeLimit ? cfg.timeLimit * FPS : Infinity;
    this.frame = 0;
    this.hitstop = 0;
    this.over = false;
    this.paused = false;
    this.result = null;
    this.winnerTeam = null;
    this.fighters = [];
    this.projectiles = [];
    this.items = [];
    this.moveLookup = buildMoveLookup();
    this.weaponSpawnTimer = COMBAT.weaponSpawnInterval;
    this.damageNumbers = [];
    this.combos = new Map();
    this.score = new Map();
    this.startDelay = cfg.skipCountdown ? 0 : 150;
    this.endTimer = 0;
    this.training = this.mode === 'training';

    let slot = 0;
    for (const fcfg of cfg.fighters) {
      const f = new Fighter(fcfg.char, fcfg.loadout, {
        team: fcfg.team !== undefined ? fcfg.team : slot,
        playerIndex: fcfg.playerIndex !== undefined ? fcfg.playerIndex : slot,
        slotIndex: slot,
        stocks: this.stocksPerPlayer,
        controlled: !!fcfg.controlled,
        isRemote: !!fcfg.isRemote,
        aiDummy: !!fcfg.aiDummy,
        match: this
      });
      const spawn = stage.spawns[slot % stage.spawns.length];
      f.spawnAt(spawn.x, spawn.y, fcfg.playerIndex % 2 === 0 ? 1 : -1);
      f.invuln = 0;
      if (fcfg.ai) f.ai = fcfg.ai;
      this.fighters.push(f);
      this.score.set(f.id, { kos: 0, falls: 0, damage: 0 });
      slot++;
    }

    this.teams = new Map();
    for (const f of this.fighters) {
      if (!this.teams.has(f.team)) this.teams.set(f.team, []);
      this.teams.get(f.team).push(f);
    }
  }

  onEvent(payload) { this.events.emit('game', payload); }

  update(inputSets) {
    if (this.over) {
      this.endTimer++;
      for (const f of this.fighters) f.update(this);
      return;
    }
    if (this.paused) return;

    if (this.startDelay > 0) {
      this.startDelay--;
      for (const f of this.fighters) {
        if (inputSets && inputSets.get) {
          const input = inputSets.get(f.id);
          if (input) input.beginFrame();
        }
      }
      return;
    }

    if (inputSets) {
      for (const f of this.fighters) {
        const input = inputSets.get(f.id);
        if (input && f.controlled) f.input = input;
      }
    }

    if (this.hitstop > 0) {
      this.hitstop--;
    } else {
      this.frame++;
      if (this.timeLimitFrames !== Infinity) {
        this.timeLimitFrames--;
        if (this.timeLimitFrames <= 0) {
          this._timeUp();
          return;
        }
      }
    }

    this._updatePickups();
    for (const f of this.fighters) f.update(this);
    this._updateProjectiles();
    this._updateItems();
    this._updateWeaponSpawns();
    this._updateCombos();
    this._checkElimination();
  }

  livingFighters() {
    return this.fighters.filter((f) => f.alive);
  }

  cameraPoints() {
    return this.livingFighters().map((f) => ({ x: f.x, y: f.y - 40 }));
  }

  koFighter(f) {
    if (!f.alive) return;
    f.alive = false;
    f.state = 'ko';
    f.respawnTimer = COMBAT.respawnDelay;
    const dir = outDirection(f, this.stage);
    f.fallCount++;
    this.score.get(f.id).falls++;

    if (this.training) {
      f.stocks = Math.max(1, f.stocks);
    } else {
      f.stocks--;
    }

    const killer = f.lastHitBy && f.lastHitBy !== f && this.frame - f.lastHitTime < 60 * 5 ? f.lastHitBy : null;
    if (killer && !this.training) {
      this.score.get(killer.id).kos++;
    } else if (!killer && !this.training && this.frame - f.lastHitTime > 60 * 5) {
      const credit = this._findRecentAttacker(f);
      if (credit) this.score.get(credit.id).kos++;
    }

    this.onEvent({ type: 'ko', fighter: f, dir, x: f.x, y: f.y, killer });
    if (!this.training && f.stocks <= 0) {
      this.onEvent({ type: 'eliminated', fighter: f });
    } else {
      this.onEvent({ type: 'stock', fighter: f, stocksLeft: f.stocks });
    }
  }

  _findRecentAttacker(f) {
    let best = null;
    for (const o of this.fighters) {
      if (o === f) continue;
      if (o.team === f.team) continue;
      if (this.frame - o.lastHitTime < 60 * 5 && o.lastHitBy === null) continue;
    }
    return best;
  }

  respawnFighter(f) {
    if (this.training) {
      f.spawnAt(...this._pickSpawn(f));
      this.onEvent({ type: 'respawn', fighter: f });
      return;
    }
    if (f.stocks <= 0) {
      this.onEvent({ type: 'out', fighter: f });
      return;
    }
    f.spawnAt(...this._pickSpawn(f));
    this.onEvent({ type: 'respawn', fighter: f });
  }

  _pickSpawn(f) {
    const spawns = this.stage.spawns;
    let best = spawns[0];
    let bestDist = -1;
    for (const s of spawns) {
      let minDist = Infinity;
      for (const o of this.livingFighters()) {
        if (o === f) continue;
        const d = Math.hypot(o.x - s.x, o.y - s.y);
        minDist = Math.min(minDist, d);
      }
      if (minDist === Infinity) { best = s; break; }
      if (minDist > bestDist) {
        bestDist = minDist;
        best = s;
      }
    }
    const facing = best.x < 1000 ? 1 : -1;
    return [best.x, best.y, facing];
  }

  spawnProjectile(attacker, move) {
    const p = move.projectile;
    if (!p) return;
    const rad = (p.angle || 0) * Math.PI / 180;
    this.projectiles.push({
      kind: p.type,
      weaponId: attacker.weapon,
      owner: attacker,
      ownerTeam: attacker.team,
      x: attacker.x + attacker.facing * 26,
      y: attacker.y - 30 * attacker.char.build.height,
      vx: Math.cos(rad) * p.speed * attacker.facing,
      vy: -Math.sin(rad) * p.speed,
      rot: 0,
      vrot: p.type === 'cannonball' ? 0.3 * attacker.facing : 0.05 * attacker.facing,
      damage: p.damage,
      baseKB: p.baseKB,
      kbScale: p.kbScale,
      angle: p.angle,
      life: p.life,
      grav: p.type === 'cannonball' ? 0.22 : p.type === 'rocketArrow' ? 0.12 : 0.06,
      glow: p.glow || null,
      move
    });
  }

  throwWeapon(fighter, move) {
    this.projectiles.push({
      kind: 'thrownWeapon',
      weaponId: fighter.weapon,
      owner: fighter,
      ownerTeam: fighter.team,
      x: fighter.x + fighter.facing * 20,
      y: fighter.y - 30,
      vx: fighter.facing * 10 + fighter.vx * 0.3,
      vy: -3 + fighter.vy * 0.4,
      rot: 0,
      vrot: 0.5 * fighter.facing,
      damage: 9,
      baseKB: 70,
      kbScale: 0.5,
      angle: 15,
      life: 300,
      grav: 0.4,
      glow: null,
      move,
      thrown: true
    });
    fighter.weapon = 'unarmed';
    this.onEvent({ type: 'weaponThrow', fighter });
  }

  dropItem(weaponId, x, y, vy = 0) {
    this.items.push({
      id: nextItemId++,
      weaponId,
      x, y,
      vy,
      grounded: false,
      bobT: Math.random() * 100
    });
  }

  nearestItem(f) {
    let best = null;
    let bestD = 44 * 44;
    for (const item of this.items) {
      if (!item.grounded) continue;
      const dx = item.x - f.x;
      const dy = item.y - (f.y - 20);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  pickupItem(f, item) {
    const idx = this.items.indexOf(item);
    if (idx < 0) return false;
    this.items.splice(idx, 1);
    f.weapon = item.weaponId;
    f.hitIds.clear();
    this.onEvent({ type: 'pickup', fighter: f, weaponId: item.weaponId });
    return true;
  }

  _updatePickups() {
    for (const f of this.fighters) {
      if (!f.alive || !f.isUnarmed || f.hitstun > 0 || f.state === 'attack' || f.state === 'dodge') continue;
      if (!(f.input && f.input.pressed.light)) continue;
      const item = this.nearestItem(f);
      if (item) {
        f.input.pressed.light = false;
        this.pickupItem(f, item);
      }
    }
  }

  _updateItems() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.bobT++;
      if (!item.grounded) {
        item.vy += 0.35;
        item.y += item.vy;
        const plat = groundAt(this.stage, item.x, item.y);
        if (plat && item.y >= plat.y - 12) {
          item.y = plat.y - 16;
          item.vy = 0;
          item.grounded = true;
        }
        if (item.y > this.stage.blastZones.bottom) {
          this.items.splice(i, 1);
        }
      }
    }
  }

  _updateWeaponSpawns() {
    if (this.items.length >= COMBAT.maxItemsOnStage) return;
    this.weaponSpawnTimer--;
    if (this.weaponSpawnTimer <= 0) {
      this.weaponSpawnTimer = COMBAT.weaponSpawnInterval;
      const spawn = this.stage.weaponSpawns[this.frame % this.stage.weaponSpawns.length];
      const weaponIds = Object.keys(WEAPONS);
      const wid = weaponIds[Math.floor(Math.random() * weaponIds.length)];
      this.dropItem(wid, spawn.x, spawn.y - 40, -2);
      this.onEvent({ type: 'weaponSpawn', x: spawn.x, y: spawn.y - 40, weaponId: wid });
    }
  }

  _updateProjectiles() {
    const stage = this.stage;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.vy += p.grav;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life--;

      let dead = p.life <= 0 || isOutOfBounds(p, stage) === true;

      if (!dead) {
        for (const f of this.fighters) {
          if (!f.alive || f.team === p.ownerTeam || f.invuln > 0) continue;
          const body = { x: f.x - f.w / 2, y: f.y - f.h / 2, w: f.w, h: f.h };
          const r = p.kind === 'cannonball' ? 16 : p.kind === 'thrownWeapon' ? 18 : 8;
          if (this._circleRect(p.x, p.y, r, body)) {
            if (p.owner && p.owner.alive !== undefined) {
              this._applyProjectileHit(p, f);
            }
            if (p.kind === 'cannonball') {
              this._explode(p);
            }
            dead = true;
            break;
          }
        }
      }

      if (!dead) {
        for (const plat of stage.platforms) {
          if (plat.type !== 'solid') continue;
          if (p.x > plat.x && p.x < plat.x + plat.w && p.y > plat.y && p.y < plat.y + plat.h) {
            if (p.kind === 'cannonball') {
              this._explode(p);
            }
            if (p.thrown) {
              this.dropItem(p.weaponId, p.x, Math.min(p.y, plat.y - 8));
              this.onEvent({ type: 'weaponLand', x: p.x, y: plat.y - 16, weaponId: p.weaponId });
            } else if (p.kind !== 'cannonball') {
              this.onEvent({ type: 'arrowStick', x: p.x, y: p.y });
            }
            dead = true;
            break;
          }
        }
      }

      if (dead) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _circleRect(cx, cy, r, rect) {
    const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= r * r;
  }

  _applyProjectileHit(p, victim) {
    const attacker = p.owner;
    victim.damage = Math.min(999, victim.damage + p.damage);
    victim.lastHitBy = attacker;
    victim.lastHitTime = this.frame;
    const weight = victim.stats.weight;
    const strength = attacker.stats ? attacker.stats.strength : 1;
    const kb = (p.baseKB + victim.damage * p.kbScale) * strength / weight;
    const rad = p.angle * Math.PI / 180;
    const dir = p.vx >= 0 ? 1 : -1;
    victim.vx = Math.cos(rad) * kb * 0.085 * dir;
    victim.vy = -Math.sin(rad) * kb * 0.085;
    victim.hitstun = Math.round(clamp(6 + kb * 0.075, 8, 48));
    victim.frozen = this.hitstop = Math.min(COMBAT.hitStopMax, COMBAT.hitStopBase + p.damage * 0.2);
    victim._setState('hurt');
    this.onEvent({
      type: 'hit',
      attacker,
      victim,
      move: p.move,
      x: p.x, y: p.y,
      damage: p.damage,
      kb,
      dir,
      heavy: p.damage >= 10,
      projectile: p.kind
    });
  }

  _explode(p) {
    this.onEvent({ type: 'explosion', x: p.x, y: p.y, power: 1.4 });
    for (const f of this.fighters) {
      if (!f.alive || f.team === p.ownerTeam || f.invuln > 0) continue;
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < 90) {
        const falloff = 1 - d / 90;
        const kb = (p.baseKB * 0.6 + p.kbScale * f.damage) * falloff;
        const dir = Math.sign(f.x - p.x) || 1;
        f.vx = dir * kb * 0.09;
        f.vy = -kb * 0.05 - 2;
        f.hitstun = Math.round(8 + kb * 0.06);
        f.damage = Math.min(999, f.damage + Math.round(p.damage * 0.5 * falloff));
        f._setState('hurt');
        this.onEvent({ type: 'hit', attacker: p.owner, victim: f, move: p.move, x: f.x, y: f.y - 20, damage: Math.round(p.damage * 0.5 * falloff), kb, dir, heavy: true });
      }
    }
  }

  _updateCombos() {
    for (const f of this.fighters) {
      if (!f.lastHitBy || f.lastHitBy === f) continue;
      const key = f.lastHitBy.id + '-' + f.id;
      if (this.frame - f.lastHitTime > 70) {
        this.combos.delete(key);
      }
    }
  }

  registerComboHit(attacker, victim) {
    const key = attacker.id + '-' + victim.id;
    const c = this.combos.get(key) || { count: 0, last: 0, damage: 0 };
    if (this.frame - c.last <= 70) {
      c.count++;
      c.damage += 0;
    } else {
      c.count = 1;
    }
    c.last = this.frame;
    this.combos.set(key, c);
    return c.count;
  }

  _checkElimination() {
    if (this.over || this.training) return;
    const aliveTeams = new Set();
    for (const f of this.fighters) {
      if (f.alive || f.stocks > 0) aliveTeams.add(f.team);
    }
    if (aliveTeams.size <= 1) {
      this._endMatch(aliveTeams.values().next().value);
    }
  }

  _timeUp() {
    let bestTeam = null;
    let bestKey = null;
    for (const [team, members] of this.teams) {
      const stocks = members.reduce((s, f) => s + Math.max(0, f.stocks), 0);
      const dmg = members.reduce((s, f) => s + f.damage, 0);
      const key = [stocks, -dmg];
      if (!bestKey || stocks > bestKey[0] || (stocks === bestKey[0] && -dmg > bestKey[1])) {
        bestKey = key;
        bestTeam = team;
      }
    }
    this._endMatch(bestTeam);
  }

  _endMatch(winnerTeam) {
    if (this.over) return;
    this.over = true;
    this.winnerTeam = winnerTeam;
    const winners = [];
    for (const f of this.fighters) {
      if (f.team === winnerTeam) {
        winners.push(f);
        f.alive = true;
        f.hitstun = 0;
        f._setState('victory');
      } else {
        f.hitstun = 0;
      }
    }
    this.result = {
      winnerTeam,
      winners,
      score: [...this.score.entries()].map(([id, s]) => {
        const f = this.fighters.find((ff) => ff.id === id);
        return { fighter: f, ...s };
      })
    };
    this.onEvent({ type: 'matchEnd', result: this.result });
  }

  timeLeftSeconds() {
    if (this.timeLimitFrames === Infinity) return null;
    return Math.ceil(this.timeLimitFrames / FPS);
  }

  serialize() {
    return {
      frame: this.frame,
      hitstop: this.hitstop,
      over: this.over,
      winnerTeam: this.winnerTeam,
      fighters: this.fighters.map((f) => f.serialize()),
      projectiles: this.projectiles.map((p) => ({
        k: p.kind, x: Math.round(p.x), y: Math.round(p.y), vx: p.vx, vy: p.vy, rot: p.rot, t: p.teamId, o: p.owner ? p.owner.id : 0
      })),
      items: this.items.map((it) => ({ id: it.id, w: it.weaponId, x: Math.round(it.x), y: Math.round(it.y), g: it.grounded })),
      timer: this.timeLimitFrames === Infinity ? -1 : this.timeLimitFrames
    };
  }

  applySnapshot(snap) {
    this.frame = snap.frame;
    this.hitstop = snap.hitstop;
    if (snap.over !== undefined) this.over = snap.over;
    if (snap.winnerTeam !== undefined) this.winnerTeam = snap.winnerTeam;
    if (snap.timer === -1) this.timeLimitFrames = Infinity;
    else if (this.timeLimitFrames !== Infinity) this.timeLimitFrames = snap.timer;
    snap.fighters.forEach((fs, i) => {
      const f = this.fighters[i];
      if (f) f.applyState(fs, this.moveLookup);
    });
    this.projectiles = (snap.projectiles || []).map((p) => ({
      kind: p.k, x: p.x, y: p.y, vx: p.vx, vy: p.vy, rot: p.rot, ownerTeam: p.t, owner: this.fighters.find((f) => f.id === p.o) || null,
      grav: 0.1, life: 999, weaponId: null, damage: 0, baseKB: 0, kbScale: 0, angle: 0, glow: null, move: null
    }));
    this.items = (snap.items || []).map((it) => ({ id: it.id, weaponId: it.w, x: it.x, y: it.y, grounded: it.g, bobT: 0, vy: 0 }));
  }
}
