import { PHYS, FIGHTER_DEFAULTS, COMBAT, INPUT_ACTIONS } from './constants.js';
import { integrate, applyGravity, isOutOfBounds, circleVsRect } from './physics.js';
import { getMoveset, weaponStats, THROW_MOVE, WEAPONS } from './data/weapons.js';
import { clamp } from '../engine/math.js';
import { InputState } from '../engine/input.js';

let nextFighterId = 1;

export class Fighter {
  constructor(charData, loadout, config = {}) {
    this.id = nextFighterId++;
    this.char = charData;
    this.loadout = loadout.slice();
    this.team = config.team !== undefined ? config.team : this.id;
    this.playerIndex = config.playerIndex !== undefined ? config.playerIndex : 0;
    this.slotIndex = config.slotIndex !== undefined ? config.slotIndex : 0;
    this.stocks = config.stocks !== undefined ? config.stocks : 3;
    this.controlled = !!config.controlled;
    this.isRemote = !!config.isRemote;
    this.isAIDummy = !!config.aiDummy;

    this.w = FIGHTER_DEFAULTS.width * charData.build.height;
    this.h = FIGHTER_DEFAULTS.height * charData.build.height;
    this.stats = charData.stats;

    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.playerIndex % 2 === 0 ? 1 : -1;

    this.weapon = this.loadout[0];
    this.damage = 0;
    this.onGround = false;
    this.groundType = null;
    this.groundPlat = null;
    this.dropTimer = 0;
    this.fastFall = false;
    this.jumpsLeft = 1;
    this.maxJumps = 1;
    this.airRecoveryUsed = false;
    this.airDodgeUsed = false;
    this.dodgeCooldown = 0;
    this.invuln = 0;
    this.hitstun = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveT = 0;
    this.hitIds = new Set();
    this.queuedMove = null;
    this.alive = true;
    this.respawnTimer = 0;
    this.anim = { key: 'idle', t: 0, phase: null, move: null, attackT: 0, attackTotal: 0, spin: 0 };
    this.koCount = 0;
    this.fallCount = 0;
    this.lastHitBy = null;
    this.lastHitTime = -999;
    this.frozen = 0;
    this.landLag = 0;
    this.dodgeDir = 0;
    this.hurtAngle = 0;
    this.ghostT = 0;
    this.attackDrift = null;

    this.match = config.match || null;
    if (!this.controlled) this.input = new InputState();
    else this.input = null;
  }

  get isUnarmed() { return !this.weapon || this.weapon === 'unarmed'; }

  currentMoves() {
    const base = getMoveset(this.weapon);
    const sigs = this.char.sigs[this.weapon];
    if (!sigs) return base;
    return { ...base, sl: sigs.sl, dl: sigs.dl };
  }

  spawnAt(x, y, facing = 1) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.damage = 0;
    this.alive = true;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.hitstun = 0;
    this.jumpsLeft = this.maxJumps;
    this.airRecoveryUsed = false;
    this.airDodgeUsed = false;
    this.fastFall = false;
    this.invuln = COMBAT.respawnInvuln;
    this.anim = { key: 'respawn', t: 0, phase: null, move: null, attackT: 0, attackTotal: 0, spin: 0 };
  }

  canAct() {
    return this.alive && this.hitstun <= 0 && !['attack', 'dodge', 'land'].includes(this.state);
  }

  canDrift() {
    return this.alive && this.hitstun <= 0 && this.state !== 'dodge' &&
      (this.state !== 'attack' || !this.onGround);
  }

  update(match) {
    if (this.dropTimer > 0) this.dropTimer--;
    if (this.dodgeCooldown > 0) this.dodgeCooldown--;
    if (this.invuln > 0) this.invuln--;
    if (this.ghostT > 0) this.ghostT--;
    if (this.landLag > 0) this.landLag--;

    if (!this.alive) {
      this.respawnTimer--;
      if (this.respawnTimer <= 0) match.respawnFighter(this);
      return;
    }

    if (this.state === 'victory') {
      this.vx *= 0.8;
      applyGravity(this, false);
      integrate(this, match.stage, {});
      this.stateT++;
      this._updateAnim();
      return;
    }

    if (match.hitstop > 0) {
      this._updateAnimFrozen();
      return;
    }

    if (this.hitstun > 0) {
      this._updateHurt(match);
      return;
    }

    this._handleState(match, this.input);
    this._updateAnim();
  }

  _handleState(match, input) {
    if (this.state === 'attack' && this.move) {
      this._updateAttack(match, input);
      return;
    }
    if (this.state === 'dodge') {
      this._updateDodge(match);
      return;
    }
    if (this.state === 'land') {
      this.stateT++;
      this.vx *= 0.7;
      if (this.stateT >= 3) this._setState('idle');
      this._readActions(match, input, true);
      return;
    }

    this._readActions(match, input, false);
  }

  _readActions(match, input, inLag) {
    const axis = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
    const grounded = this.onGround;

    if (!inLag) {
      if (input.pressed.dodge && this.dodgeCooldown <= 0) {
        if (grounded || !this.airDodgeUsed) {
          this._startDodge(match, axis);
          return;
        }
      }
      if (input.pressed.throw && !this.isUnarmed) {
        this._startThrow(match);
        return;
      }
      if (input.pressed.light || input.pressed.sig) {
        const move = this._selectMove(match, input, axis, grounded);
        if (move) {
          this._startAttack(match, move);
          return;
        }
      }
      if (input.pressed.up) {
        if (grounded) {
          if (this.groundType === 'soft' && input.held.down) {
            this.dropTimer = 12;
            this.y += 4;
            this.onGround = false;
            return;
          }
          this._jump(match, false);
          return;
        }
        if (this.jumpsLeft > 0) {
          this._jump(match, true);
          return;
        }
        if (!this.airRecoveryUsed) {
          const moves = this.currentMoves();
          this.airRecoveryUsed = true;
          this._startAttack(match, moves.rec, true);
          return;
        }
      }
    }

    if (this.canDrift() || inLag) {
      const spd = 6.2 * this.stats.speed;
      if (axis !== 0) {
        if (grounded) {
          this.vx += axis * PHYS.groundAccel * this.stats.speed;
          this.vx = clamp(this.vx, -spd, spd);
          this.facing = axis;
        } else {
          this.vx += axis * PHYS.airAccel;
          const airSpd = spd * this.stats.airSpeed * 0.92;
          this.vx = clamp(this.vx, -airSpd, airSpd);
        }
      } else if (grounded) {
        this.vx *= PHYS.groundFriction;
        if (Math.abs(this.vx) < 0.05) this.vx = 0;
      } else {
        this.vx *= PHYS.airFriction;
      }
    }

    if (grounded) {
      this.fastFall = false;
      this.jumpsLeft = this.maxJumps;
      this.airRecoveryUsed = false;
      this.airDodgeUsed = false;
      if (Math.abs(this.vx) > 0.4 && axis !== 0) {
        if (this.state !== 'run') this._setState('run');
      } else if (this.state === 'run') {
        this._setState('idle');
      }
      if (input.held.down && this.groundType === 'soft' && input.pressed.down) {
        this.dropTimer = 12;
        this.y += 4;
        this.onGround = false;
      }
    } else {
      if (this.state !== 'jump' && this.state !== 'fall' && this.state !== 'attack' && this.state !== 'dodge') {
        this._setState(this.vy < 0 ? 'jump' : 'fall');
      }
      if (this.vy > 0 && input.held.down && !this.fastFall && this.state !== 'attack') {
        this.fastFall = true;
      }
      if (this.state === 'jump' && this.vy > 0) this._setState('fall');
    }

    applyGravity(this, !this.onGround && this.fastFall);

    const wasAir = !this.onGround;
    const prevVy = this.vy;
    integrate(this, match.stage, {});

    if (this.onGround && wasAir && prevVy > 7 && this.state !== 'attack') {
      this._setState('land');
      this.landLag = 3;
      match.onEvent({ type: 'land', fighter: this, hard: prevVy > 12 });
    }
    if (this.onGround && this.state === 'jump') this._setState('idle');

    if (isOutOfBounds(this, match.stage)) {
      match.koFighter(this);
    }
  }

  _jump(match, isDouble) {
    const power = (isDouble ? 12.2 : 13.2) * this.stats.jump;
    this.vy = -power;
    this.fastFall = false;
    this.onGround = false;
    if (isDouble) {
      this.jumpsLeft--;
      this.anim.key = 'jump';
      this.anim.t = 0;
      this._setState('jump');
      match.onEvent({ type: 'doubleJump', fighter: this });
    } else {
      this._setState('jump');
      match.onEvent({ type: 'jump', fighter: this });
    }
    this.stateT = 0;
  }

  _startDodge(match, axis) {
    this._setState('dodge');
    this.dodgeDir = axis || this.facing;
    this.stateT = 0;
    if (!this.onGround) this.airDodgeUsed = true;
    this.dodgeCooldown = COMBAT.dodgeCooldown;
    match.onEvent({ type: 'dodge', fighter: this, dir: this.dodgeDir });
  }

  _updateDodge(match) {
    this.stateT++;
    const t = this.stateT;
    const dur = this.onGround ? COMBAT.dodgeDuration : COMBAT.airDodgeDuration;
    if (this.onGround) {
      this.vx = this.dodgeDir * COMBAT.dodgeSpeed * Math.max(0, 1 - t / dur);
    } else {
      if (t === 1) {
        this.vx = this.dodgeDir * COMBAT.dodgeSpeed * 0.9;
        this.vy = -2;
      }
      this.vx *= 0.94;
    }
    applyGravity(this, false);
    integrate(this, match.stage, {});
    if (t >= dur) {
      this._setState(this.onGround ? 'idle' : 'fall');
    }
    if (isOutOfBounds(this, match.stage)) match.koFighter(this);
  }

  _startThrow(match) {
    this._startAttack(match, THROW_MOVE);
    return true;
  }

  _selectMove(match, input, axis, grounded) {
    const moves = this.currentMoves();
    const down = input.held.down;
    const sigPressed = input.pressed.sig;
    const lightPressed = input.pressed.light;

    if (grounded) {
      if (lightPressed) {
        if (this.state === 'idle' || this.state === 'run') {
          if (this._chainBuffer && this._chainBuffer.length) {
            return this._chainBuffer.shift();
          }
          return moves.g1;
        }
        if (down) return null;
        return moves.g1;
      }
      if (sigPressed) {
        return down ? moves.dl : moves.sl;
      }
    } else {
      if (lightPressed) {
        if (down) return moves.da;
        if (input.held.up) return moves.al;
        return moves.al;
      }
      if (sigPressed) {
        return down ? moves.dl : moves.sl;
      }
    }
    return null;
  }

  _startAttack(match, move, forceAir = false) {
    this._setState('attack');
    this.move = move;
    this.moveT = 0;
    this.hitIds.clear();
    this.queuedMove = null;
    this._chainBuffer = null;
    this.attackDrift = move.moveSelf ? { ...move.moveSelf } : null;
    if (move.vyBoost && !this.onGround) {
      this.vy = move.vyBoost * (0.9 + this.stats.jump * 0.1);
      this.fastFall = false;
    }
    match.onEvent({ type: 'attackStart', fighter: this, move });
  }

  _updateAttack(match, input) {
    const move = this.move;
    const speedScale = weaponStats(this.weapon).speed * (move.isThrow ? 1 : 1);
    this.moveT++;
    const t = this.moveT;

    const total = move.startup + move.active + move.recovery;
    const activeStart = move.startup;
    const activeEnd = move.startup + move.active;

    if (this.attackDrift) {
      if (t === activeStart) {
        this.vx += (this.attackDrift.vx || 0) * this.facing;
        if (this.attackDrift.vy && !this.onGround) this.vy += this.attackDrift.vy;
      }
      if (t > activeEnd) this.attackDrift = null;
    }

    if (!this.onGround) {
      this.vx *= 0.985;
    } else {
      this.vx *= 0.9;
    }

    if (t >= activeStart && t < activeEnd) {
      if (t === activeStart) {
        match.onEvent({ type: 'swing', fighter: this, move });
      }
      this._checkHits(match, move, t - activeStart);
      if (move.projectile && t === activeStart) {
        match.spawnProjectile(this, move);
      }
      if (move.isThrow && t === activeStart) {
        match.throwWeapon(this, move);
      }
    }

    if (move.next && !this.queuedMove) {
      const chainStart = activeStart;
      if (t >= chainStart && t < total - 2 && input.pressed.light) {
        this.queuedMove = move.next;
      }
    }

    if (t >= total) {
      if (this.queuedMove && !move.isThrow) {
        const moves = this.currentMoves();
        const nextMove = moves[this.queuedMove] || (this.queuedMove === 'throwWeapon' ? THROW_MOVE : null);
        this.queuedMove = null;
        if (nextMove) {
          this._startAttack(match, nextMove);
          return;
        }
      }
      this.move = null;
      this._setState(this.onGround ? 'idle' : 'fall');
    }

    if (!this.onGround || move.vyBoost) {
      applyGravity(this, this.fastFall);
    }
    integrate(this, match.stage, {});

    if (isOutOfBounds(this, match.stage)) {
      match.koFighter(this);
    }
  }

  hitboxFor(move) {
    const reachScale = weaponStats(this.weapon).reach * (this.char.build.height * 0.9 + 0.1);
    return {
      x: this.x + this.facing * move.reach * reachScale,
      y: this.y + move.hitY * (this.char.build.height * 0.9 + 0.1),
      r: move.hitR * reachScale
    };
  }

  _checkHits(match, move, activeFrame) {
    const hb = this.hitboxFor(move);
    const multiHit = move.multiHit;
    for (const target of match.fighters) {
      if (target === this || !target.alive || target.team === this.team) continue;
      if (target.invuln > 0) continue;
      const body = { x: target.x - target.w / 2, y: target.y - target.h / 2, w: target.w, h: target.h };
      if (!circleVsRect(hb.x, hb.y, hb.r, body)) continue;

      let canHit = true;
      let hitIndex = 0;
      if (multiHit) {
        const stored = this._multiHitState && this._multiHitState[target.id];
        hitIndex = stored ? stored.index : 0;
        if (stored && activeFrame - stored.frame < multiHit.interval) canHit = false;
        if (stored && hitIndex >= multiHit.damage.length) canHit = false;
      } else {
        if (this.hitIds.has(target.id)) canHit = false;
      }
      if (!canHit) continue;

      let dmg, baseKB, kbScale, angle;
      if (multiHit) {
        const last = hitIndex >= multiHit.damage.length - 1;
        dmg = multiHit.damage[hitIndex];
        if (last) {
          baseKB = move.baseKB;
          kbScale = move.kbScale;
          angle = move.angle;
        } else {
          baseKB = move.baseKB * 0.25;
          kbScale = move.kbScale * 0.15;
          angle = move.angle;
        }
        if (!this._multiHitState) this._multiHitState = {};
        this._multiHitState[target.id] = { frame: activeFrame, index: hitIndex + 1 };
      } else {
        dmg = move.damage;
        baseKB = move.baseKB;
        kbScale = move.kbScale;
        angle = move.angle;
        this.hitIds.add(target.id);
      }

      this._applyHit(match, target, move, {
        damage: dmg, baseKB, kbScale, angle
      });
    }
  }

  _applyHit(match, target, move, params) {
    const victim = target;
    victim.damage = Math.min(999, victim.damage + params.damage);
    victim.lastHitBy = this;
    victim.lastHitTime = match.frame;

    const strength = this.stats.strength;
    const weight = victim.stats.weight * FIGHTER_DEFAULTS.weight;
    const kb = (params.baseKB + victim.damage * params.kbScale) * strength / weight;

    const rad = params.angle * Math.PI / 180;
    const dir = this.facing >= 0 ? 1 : -1;
    const kbV = kb * 0.085;
    victim.vx = Math.cos(rad) * kbV * dir;
    victim.vy = -Math.sin(rad) * kbV;

    const hitstun = clamp(6 + kb * 0.075, 8, 48);
    victim.hitstun = Math.round(hitstun);
    victim.frozen = match.hitstop = clamp(
      COMBAT.hitStopBase + params.damage * COMBAT.hitStopPerDamage,
      COMBAT.hitStopBase, COMBAT.hitStopMax
    );
    victim._setState('hurt');
    victim.fastFall = false;
    victim.hurtAngle = params.angle;
    victim.anim.spin = kb > COMBAT.tumbleThreshold ? (Math.random() - 0.5) * 0.4 : 0;

    const contactX = (this.x + victim.x) / 2 + this.facing * 8;
    const contactY = (this.y + victim.y) / 2 - 20;

    match.onEvent({
      type: 'hit',
      attacker: this,
      victim,
      move,
      x: contactX,
      y: contactY,
      damage: params.damage,
      kb,
      dir,
      heavy: params.damage >= 10 || kb > COMBAT.tumbleThreshold
    });
  }

  _updateHurt(match) {
    this.hitstun--;
    this.stateT++;
    if (this.anim.spin) this.facing = this.vx >= 0 ? 1 : -1;
    integrate(this, match.stage, { hitstunWall: true, bouncy: true });
    if (this.hitstun <= 0) {
      this.anim.spin = 0;
      this._setState(this.onGround ? 'idle' : 'fall');
      this.jumpsLeft = this.onGround ? this.maxJumps : this.jumpsLeft;
    }
    if (isOutOfBounds(this, match.stage)) {
      match.koFighter(this);
    }
  }

  _setState(s) {
    if (this.state !== s) {
      this.state = s;
      this.stateT = 0;
    }
  }

  _updateAnimFrozen() {
    this.anim.frozen = true;
  }

  _updateAnim() {
    const a = this.anim;
    a.frozen = false;
    a.t++;
    a.facing = this.facing;
    a.grounded = this.onGround;
    a.vx = this.vx;
    a.vy = this.vy;
    if (this.state === 'attack' && this.move) {
      a.key = 'attack';
      a.move = this.move;
      a.attackT = this.moveT;
      a.attackTotal = this.move.startup + this.move.active + this.move.recovery;
      a.phase = this.moveT < this.move.startup ? 'startup' : this.moveT < this.move.startup + this.move.active ? 'active' : 'recovery';
      a.pose = this.move.pose;
    } else if (this.state === 'dodge') {
      a.key = 'dodge';
      a.phase = null;
      a.move = null;
      a.dodgeT = this.stateT;
      a.dodgeDir = this.dodgeDir;
    } else if (this.state === 'hurt') {
      a.key = 'hurt';
      a.phase = null;
      a.move = null;
      a.spin = this.anim.spin || 0;
      a.tumble = this.hitstun > 12;
    } else if (this.state === 'land') {
      a.key = 'land';
    } else if (this.state === 'run') {
      a.key = 'run';
    } else if (this.state === 'jump') {
      a.key = 'jump';
    } else if (this.state === 'fall') {
      a.key = 'fall';
    } else if (this.state === 'victory') {
      a.key = 'victory';
    } else if (this.state === 'ko') {
      a.key = 'ko';
    } else {
      a.key = 'idle';
      a.phase = null;
      a.move = null;
    }
  }

  serialize() {
    return {
      id: this.id,
      x: Math.round(this.x * 10) / 10,
      y: Math.round(this.y * 10) / 10,
      vx: Math.round(this.vx * 100) / 100,
      vy: Math.round(this.vy * 100) / 100,
      f: this.facing,
      d: Math.round(this.damage),
      st: this.stocks,
      s: this.state,
      stT: this.stateT,
      w: this.weapon,
      mv: this.move ? this.move.id || this.move.name : null,
      mvT: this.moveT,
      ph: this.anim.phase,
      pk: this.anim.key,
      hs: this.hitstun,
      inv: this.invuln > 0,
      alive: this.alive
    };
  }

  applyState(s, moveLookup) {
    this.x = s.x;
    this.y = s.y;
    this.vx = s.vx;
    this.vy = s.vy;
    this.facing = s.f;
    this.damage = s.d;
    this.stocks = s.st;
    this.state = s.s;
    this.stateT = s.stT;
    this.weapon = s.w;
    this.hitstun = s.hs;
    this.alive = s.alive;
    this.invuln = s.inv ? 1 : 0;
    const anim = this.anim;
    anim.key = s.pk;
    anim.phase = s.ph;
    anim.facing = s.f;
    if (s.mv && moveLookup) {
      anim.move = moveLookup[s.mv] || null;
      anim.attackT = s.mvT;
      anim.pose = anim.move ? anim.move.pose : null;
      anim.attackTotal = anim.move ? anim.move.startup + anim.move.active + anim.move.recovery : 0;
    }
  }
}

export function buildMoveLookup() {
  const lookup = {};
  for (const w of Object.values(WEAPONS)) {
    for (const [k, m] of Object.entries(w.moves)) lookup[m.id] = m;
  }
  return lookup;
}
