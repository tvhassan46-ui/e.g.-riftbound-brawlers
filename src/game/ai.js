import { InputState } from '../engine/input.js';
import { INPUT_ACTIONS } from './constants.js';
import { groundAt } from './physics.js';

export const AI_LEVELS = {
  easy: { reaction: 10, aggression: 0.45, dodgeChance: 0.15, sigChance: 0.2, recoverIQ: 0.6, jumpiness: 0.02, error: 0.35 },
  medium: { reaction: 6, aggression: 0.65, dodgeChance: 0.35, sigChance: 0.3, recoverIQ: 0.8, jumpiness: 0.035, error: 0.18 },
  hard: { reaction: 4, aggression: 0.8, dodgeChance: 0.55, sigChance: 0.4, recoverIQ: 0.95, jumpiness: 0.045, error: 0.08 },
  insane: { reaction: 2, aggression: 0.95, dodgeChance: 0.75, sigChance: 0.5, recoverIQ: 1, jumpiness: 0.055, error: 0.03 },
  dummy: { reaction: 999, aggression: 0, dodgeChance: 0, sigChance: 0, recoverIQ: 1, jumpiness: 0, error: 1 }
};

export class AIController {
  constructor(fighter, level = 'medium', rng = Math.random) {
    this.fighter = fighter;
    this.level = level;
    this.cfg = AI_LEVELS[level] || AI_LEVELS.medium;
    this.input = fighter.input;
    this.rng = rng;
    this.timer = 0;
    this.plan = { moveX: 0, wantJump: false, wantAttack: null, wantDodge: false };
    this.sigCooldown = 0;
    this.throwCooldown = 300;
    this.recovering = false;
    this.attackHold = 0;
  }

  update(match) {
    const f = this.fighter;
    const input = this.input;
    input.beginFrame();
    for (const a of INPUT_ACTIONS) input.set(a, false);

    if (!f.alive || match.over) return;
    if (match.hitstop > 0) return;
    if (this.sigCooldown > 0) this.sigCooldown--;
    if (this.throwCooldown > 0) this.throwCooldown--;

    const stage = match.stage;
    const main = stage.platforms.find((p) => p.type === 'solid');
    const enemies = match.fighters.filter((o) => o.alive && o.team !== f.team);
    if (!enemies.length) return;

    let target = enemies[0];
    let bestD = Infinity;
    for (const e of enemies) {
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d < bestD) { bestD = d; target = e; }
    }

    const offstage = !this._overPlatform(stage, f) || f.y > main.y + 140;
    const danger = f.x < stage.blastZones.left + 120 || f.x > stage.blastZones.right - 120 || f.y > stage.blastZones.bottom - 160;

    if (offstage || danger) {
      this._recover(match, input, stage, main);
      return;
    }

    this.timer--;
    const dx = target.x - f.x;
    const dy = target.y - f.y;
    const adx = Math.abs(dx);

    if (this.timer <= 0) {
      this.timer = this.cfg.reaction;
      this._decide(match, f, target, dx, dy, adx, input);
    }

    this._execute(match, input, f, target, dx, dy);
  }

  _overPlatform(stage, f) {
    for (const p of stage.platforms) {
      if (f.x > p.x - 30 && f.x < p.x + p.w + 30 && f.y <= p.y + 30) return true;
    }
    return false;
  }

  _recover(match, input, stage, main) {
    const cx = main.x + main.w / 2;
    const self = this.fighter;
    const toCenter = cx - self.x;
    input.set(toCenter > 0 ? 'right' : 'left', true);

    if (self.vy > 1) {
      if (self.jumpsLeft > 0 && this.rng() < this.cfg.recoverIQ) {
        input.set('up', true);
      } else if (self.jumpsLeft <= 0 && !self.airRecoveryUsed) {
        input.set('up', true);
      }
    }
    if (self.y < main.y - 260 && self.vy < 0) {
      input.set('down', true);
    }
  }

  _decide(match, f, target, dx, dy, adx, input) {
    this.plan.moveX = 0;
    this.plan.wantAttack = null;
    this.plan.wantDodge = false;

    const inRange = adx < 62 * (f.isUnarmed ? 0.7 : 1) && Math.abs(dy) < 70;

    if (target.state === 'attack' && adx < 110 && this.rng() < this.cfg.dodgeChance) {
      this.plan.wantDodge = true;
      return;
    }

    if (f.isUnarmed) {
      const item = match.nearestItem(f);
      if (item) {
        this.plan.moveX = Math.sign(item.x - f.x) || 1;
        return;
      }
    }

    if (inRange && this.rng() < this.cfg.aggression) {
      const enemyHigh = target.damage > 80;
      if (!f.isUnarmed && this.sigCooldown <= 0 && this.rng() < this.cfg.sigChance * (enemyHigh ? 1.6 : 1)) {
        this.plan.wantAttack = dy > 60 || this.rng() < 0.35 ? 'dl' : 'sl';
        this.sigCooldown = 90 + this.rng() * 120;
      } else {
        this.plan.wantAttack = 'light';
      }
      return;
    }

    if (!inRange) {
      this.plan.moveX = Math.sign(dx) || 1;
      if (dy < -70 && this.rng() < 0.5 && f.onGround) {
        input.set('up', true);
      }
      if (this.rng() < this.cfg.jumpiness && f.onGround) {
        input.set('up', true);
      }
    }

    if (!f.isUnarmed && this.throwCooldown <= 0 && adx > 260 && adx < 520 && Math.abs(dy) < 60 && this.rng() < 0.3) {
      this.plan.wantAttack = 'throw';
      this.throwCooldown = 420;
    }
  }

  _execute(match, input, f, target, dx, dy) {
    if (this.plan.wantDodge) {
      input.set('dodge', true);
      this.plan.wantDodge = false;
      return;
    }

    if (this.plan.moveX !== 0) {
      input.set(this.plan.moveX > 0 ? 'right' : 'left', true);
    }

    if (this.plan.wantAttack) {
      if (this.plan.wantAttack === 'light') {
        if (f.onGround || Math.abs(dy) < 90) {
          input.set('light', true);
        }
      } else if (this.plan.wantAttack === 'throw') {
        input.set('throw', true);
        this.plan.wantAttack = null;
      } else {
        if (this.plan.wantAttack === 'dl') input.set('down', true);
        input.set('sig', true);
        this.plan.wantAttack = null;
      }
    }
  }
}

export function makeAI(fighter, level, rng) {
  const ctrl = new AIController(fighter, level, rng);
  fighter.input = new InputState();
  fighter.ai = level;
  return ctrl;
}
