export const FPS = 60;
export const DT = 1 / FPS;

export const PHYS = {
  gravity: 0.55,
  fastFallGravity: 1.05,
  maxFall: 15,
  maxFallFast: 22,
  groundFriction: 0.82,
  airFriction: 0.96,
  groundAccel: 1.7,
  airAccel: 0.62,
  airDragY: 0.995,
  bounceDamp: 0.55,
  wallStopBounce: 0.3
};

export const FIGHTER_DEFAULTS = {
  width: 34,
  height: 78,
  weight: 1.0,
  maxDamageScale: 2.2
};

export const COMBAT = {
  hitStopBase: 3,
  hitStopPerDamage: 0.22,
  hitStopMax: 12,
  hitstunBase: 8,
  hitstunPerKB: 0.42,
  kbToVelocity: 0.085,
  tumbleThreshold: 340,
  dodgeIFrames: [3, 16],
  dodgeDuration: 26,
  dodgeCooldown: 42,
  airDodgeDuration: 30,
  dodgeSpeed: 9.5,
  respawnDelay: 55,
  respawnInvuln: 110,
  weaponSpawnInterval: 60 * 14,
  maxItemsOnStage: 3
};

export const INPUT_ACTIONS = ['left', 'right', 'up', 'down', 'light', 'sig', 'dodge', 'throw'];

export const DEFAULT_KEYMAPS = [
  {
    left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
    light: ['KeyJ'], sig: ['KeyK'], dodge: ['KeyL'], throw: ['KeyI']
  },
  {
    left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
    light: ['Comma'], sig: ['Period'], dodge: ['Slash'], throw: ['KeyM']
  }
];

export const GAMEPAD_MAP = {
  14: 'left', 15: 'right', 12: 'up', 13: 'down',
  0: 'light', 2: 'sig', 1: 'dodge', 3: 'throw'
};

export const COLORS = {
  p1: '#3fa7ff',
  p2: '#ff5470',
  p3: '#7bd88f',
  p4: '#ffb648'
};

export const TEAM_COLORS = {
  0: '#3fa7ff',
  1: '#ff5470'
};
