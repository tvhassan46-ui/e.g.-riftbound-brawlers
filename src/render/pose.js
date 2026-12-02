import { lerp, clamp } from '../engine/math.js';

const BASE = {
  lean: 0,
  crouch: 0,
  headA: 0,
  armL: [0.25, 0.3],
  armR: [-0.25, 0.3],
  legL: [0.08, 0.06],
  legR: [-0.08, 0.06],
  rot: 0,
  weaponA: 0,
  bob: 0
};

function P(o) {
  return { ...BASE, ...o };
}

export const POSES = {
  idle: (t) => {
    const bob = Math.sin(t * 0.08) * 1.6;
    return P({
      bob,
      lean: Math.sin(t * 0.08) * 0.02,
      armL: [0.3 + Math.sin(t * 0.08) * 0.04, 0.35],
      armR: [-0.3 - Math.sin(t * 0.08) * 0.04, 0.35],
      legL: [0.1, 0.08],
      legR: [-0.12, 0.1]
    });
  },
  run: (t) => {
    const c = t * 0.32;
    const s = Math.sin(c);
    return P({
      bob: Math.abs(Math.cos(c)) * -2.2,
      lean: 0.16,
      armL: [0.7 + s * 0.6, 0.9],
      armR: [-0.5 - s * 0.6, 0.9],
      legL: [s * 0.85, 0.25 + Math.max(0, -s) * 0.9],
      legR: [-s * 0.85, 0.25 + Math.max(0, s) * 0.9],
      headA: 0.08
    });
  },
  jump: (t) => P({
    lean: 0.08,
    armL: [1.9, 0.5],
    armR: [-2.2, 0.4],
    legL: [0.55, 1.5],
    legR: [-0.3, 0.9],
    bob: 0
  }),
  fall: (t) => P({
    lean: -0.06,
    armL: [2.4, 0.3],
    armR: [-2.6, 0.25],
    legL: [0.25, 0.5],
    legR: [-0.2, 0.35],
    bob: 0
  }),
  land: (t) => P({
    crouch: 6 * (1 - clamp(t / 4, 0, 1)),
    lean: 0.12,
    armL: [0.8, 0.9],
    armR: [-0.8, 0.9],
    legL: [0.35, 0.9],
    legR: [-0.35, 0.9]
  }),
  dodge: (t) => P({
    rot: t * 0.55,
    crouch: 7,
    lean: 0.35,
    armL: [1.4, 1.4],
    armR: [-1.4, 1.4],
    legL: [0.7, 1.6],
    legR: [-0.7, 1.6]
  }),
  hurt: (t, anim) => {
    const flail = Math.sin(t * 0.7) * 0.3;
    return P({
      rot: anim.spin ? anim.spin * Math.min(t, 30) : 0,
      lean: -0.4,
      headA: -0.4,
      armL: [2.2 + flail, 0.4],
      armR: [-2.4 - flail, 0.4],
      legL: [0.9 + flail, 0.7],
      legR: [-0.6, 1.1]
    });
  },
  victory: (t) => {
    const bounce = Math.abs(Math.sin(t * 0.1)) * 6;
    return P({
      bob: -bounce,
      armL: [2.9, 0.2],
      armR: [-3.1, 0.15],
      legL: [0.12, 0.1],
      legR: [-0.12, 0.1],
      headA: -0.1
    });
  },
  respawn: (t) => P({
    armL: [1.2, 0.3],
    armR: [-1.2, 0.3],
    legL: [0.2, 0.3],
    legR: [-0.2, 0.3]
  })
};

const ARCHETYPES = {
  slashH: {
    windup: P({ lean: -0.25, headA: -0.1, armR: [-2.4, 0.5], armL: [0.9, 0.7], legL: [0.3, 0.2], legR: [-0.35, 0.3], weaponA: -0.5 }),
    strike: P({ lean: 0.35, headA: 0.15, armR: [1.5, 0.1], armL: [-1.2, 0.6], legL: [0.5, 0.3], legR: [-0.5, 0.35], weaponA: 0.15 })
  },
  slashBack: {
    windup: P({ lean: 0.3, armR: [1.8, 0.4], armL: [-1.0, 0.7], legL: [0.4, 0.25], legR: [-0.4, 0.3], weaponA: 0.4 }),
    strike: P({ lean: -0.3, armR: [-2.0, 0.2], armL: [0.9, 0.6], legL: [0.25, 0.2], legR: [-0.3, 0.25], weaponA: -0.3 })
  },
  slashV: {
    windup: P({ lean: -0.2, crouch: 2, armR: [-3.0, 0.3], armL: [1.2, 0.6], legL: [0.2, 0.2], legR: [-0.25, 0.2], weaponA: -0.6 }),
    strike: P({ lean: 0.3, crouch: 5, armR: [0.7, 0.05], armL: [-0.8, 0.5], legL: [0.45, 0.5], legR: [-0.45, 0.5], weaponA: 0.5 })
  },
  thrust: {
    windup: P({ lean: -0.3, armR: [-1.9, 1.2], armL: [0.6, 0.9], legL: [0.2, 0.2], legR: [-0.3, 0.25], weaponA: 1.4 }),
    strike: P({ lean: 0.42, armR: [1.65, 0.05], armL: [-0.9, 0.8], legL: [0.6, 0.3], legR: [-0.6, 0.4], weaponA: 1.45 })
  },
  sweep: {
    windup: P({ lean: -0.15, crouch: 4, armR: [2.6, 0.6], armL: [-1.4, 0.5], legL: [0.3, 0.3], legR: [-0.3, 0.3], weaponA: 0.9 }),
    strike: P({ lean: 0.28, crouch: 7, armR: [-0.6, 0.2], armL: [0.6, 0.6], legL: [0.55, 0.45], legR: [-0.55, 0.5], weaponA: -0.6 })
  },
  smash: {
    windup: P({ lean: -0.3, crouch: 3, armR: [-3.1, 0.2], armL: [1.5, 0.5], legL: [0.25, 0.25], legR: [-0.3, 0.25], weaponA: -0.4 }),
    strike: P({ lean: 0.38, crouch: 8, armR: [0.9, 0.0], armL: [-1.0, 0.4], legL: [0.6, 0.6], legR: [-0.6, 0.6], weaponA: 0.6 })
  },
  slam: {
    windup: P({ lean: -0.15, armR: [-3.0, 0.25], armL: [1.4, 0.5], legL: [0.3, 0.3], legR: [-0.3, 0.3], weaponA: -0.5 }),
    strike: P({ lean: 0.5, crouch: 10, armR: [1.2, 0.0], armL: [-1.2, 0.4], legL: [0.8, 0.8], legR: [-0.8, 0.8], weaponA: 0.7 })
  },
  spin: {
    windup: P({ lean: 0.1, crouch: 4, armR: [-1.4, 0.6], armL: [1.4, 0.6], legL: [0.4, 0.4], legR: [-0.4, 0.4], weaponA: 0 }),
    strike: P({ lean: 0.1, crouch: 4, armR: [2.6, 0.3], armL: [-2.6, 0.3], legL: [0.5, 0.5], legR: [-0.5, 0.5], weaponA: 0 })
  },
  shoot: {
    windup: P({ lean: -0.12, armR: [1.35, 0.1], armL: [1.7, 0.15], legL: [0.25, 0.2], legR: [-0.3, 0.2], weaponA: 1.5, drawArrow: 1 }),
    strike: P({ lean: 0.1, armR: [1.45, 0.05], armL: [1.8, 0.1], legL: [0.3, 0.2], legR: [-0.35, 0.2], weaponA: 1.5, drawArrow: 0 })
  },
  upper: {
    windup: P({ lean: 0.15, crouch: 8, armR: [0.9, 1.3], armL: [-0.8, 0.8], legL: [0.5, 0.7], legR: [-0.5, 0.7], weaponA: 0.4 }),
    strike: P({ lean: -0.2, armR: [-2.9, 0.1], armL: [1.2, 0.4], legL: [0.2, 0.2], legR: [-0.25, 0.25], weaponA: -0.3 })
  },
  punch: {
    windup: P({ lean: -0.2, armR: [-1.6, 1.3], armL: [0.8, 0.9], legL: [0.3, 0.3], legR: [-0.35, 0.3] }),
    strike: P({ lean: 0.4, armR: [1.62, 0.02], armL: [-1.1, 0.8], legL: [0.55, 0.35], legR: [-0.55, 0.4] })
  },
  kick: {
    windup: P({ lean: -0.1, crouch: 3, armL: [1.0, 0.8], armR: [-0.9, 0.8], legL: [0.2, 0.3], legR: [-0.3, 0.3] }),
    strike: P({ lean: -0.3, armL: [1.6, 0.6], armR: [-2.2, 0.4], legL: [1.6, 0.15], legR: [-0.2, 0.2] })
  },
  divekick: {
    windup: P({ lean: 0.3, armL: [1.8, 0.6], armR: [-2.0, 0.5], legL: [0.9, 1.2], legR: [-0.5, 1.4] }),
    strike: P({ lean: 0.55, armL: [2.2, 0.4], armR: [-2.4, 0.4], legL: [1.25, 0.5], legR: [-0.7, 1.7] })
  },
  blast: {
    windup: P({ lean: -0.25, armR: [-1.8, 1.1], armL: [0.7, 1.0], legL: [0.25, 0.25], legR: [-0.3, 0.25], weaponA: 1.5 }),
    strike: P({ lean: 0.35, armR: [1.6, 0.05], armL: [-1.0, 0.7], legL: [0.55, 0.35], legR: [-0.55, 0.4], weaponA: 1.5 })
  },
  throwItem: {
    windup: P({ lean: -0.3, armR: [-2.6, 0.4], armL: [1.0, 0.6], legL: [0.3, 0.3], legR: [-0.35, 0.3], weaponA: -0.4 }),
    strike: P({ lean: 0.45, armR: [1.4, 0.05], armL: [-1.3, 0.5], legL: [0.6, 0.35], legR: [-0.6, 0.4], weaponA: 0.2 })
  }
};

export function blendPose(a, b, t) {
  const out = {};
  for (const k of Object.keys(BASE)) {
    const va = a[k], vb = b[k];
    if (typeof va === 'number') out[k] = lerp(va, vb, t);
    else if (Array.isArray(va)) out[k] = [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)];
    else out[k] = t < 0.5 ? va : vb;
  }
  return out;
}

export function getBodyPose(anim, t) {
  const key = anim.key;
  if (key === 'attack' && anim.move && POSE_TO_ARCH[anim.pose]) {
    const arch = POSE_TO_ARCH[anim.pose];
    if (!arch) return POSES.idle(t);
    const total = anim.attackTotal || 20;
    const at = anim.attackT || 0;
    const move = anim.move;
    const startup = move.startup, active = move.active;
    if (at < startup) {
      const p = clamp(at / Math.max(1, startup), 0, 1);
      return blendPose(POSES.idle(t), arch.windup, Math.min(1, p * 1.4));
    }
    if (at < startup + active) {
      const p = clamp((at - startup) / Math.max(1, active), 0, 1);
      const strike = { ...arch.strike };
      if (anim.pose === 'spin' || move.pose === 'spin') {
        strike.rot = p * Math.PI * 2;
        strike.weaponA = p * Math.PI * 2;
      }
      return strike;
    }
    const p = clamp((at - startup - active) / Math.max(1, move.recovery), 0, 1);
    return blendPose(arch.strike, POSES.idle(t), p * p);
  }
  const fn = POSES[key] || POSES.idle;
  return fn(t, anim);
}

const POSE_TO_ARCH = {};
for (const k of Object.keys(ARCHETYPES)) POSE_TO_ARCH[k] = ARCHETYPES[k];
POSE_TO_ARCH.throwItem = ARCHETYPES.throwItem;
