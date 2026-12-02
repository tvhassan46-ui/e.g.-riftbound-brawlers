let _uid = 0;

function M(name, o = {}) {
  return {
    id: 'm' + (++_uid),
    name,
    startup: 5,
    active: 4,
    recovery: 10,
    damage: 7,
    baseKB: 55,
    kbScale: 0.55,
    angle: 22,
    reach: 42,
    hitY: -26,
    hitR: 24,
    pose: 'slashH',
    fx: 'slashArc',
    sfx: 'swing',
    moveSelf: null,
    vyBoost: 0,
    chainWindow: null,
    next: null,
    chainFrom: null,
    projectile: null,
    trail: true,
    glow: null,
    ...o
  };
}

export const UNARMED_MOVES = {
  g1: M('Jab', { damage: 4, baseKB: 28, kbScale: 0.2, startup: 3, active: 3, recovery: 7, reach: 30, hitR: 18, pose: 'punch', angle: 15, next: 'g2' }),
  g2: M('Cross', { damage: 5, baseKB: 32, kbScale: 0.25, startup: 3, active: 3, recovery: 8, reach: 32, hitR: 18, pose: 'punch', angle: 18, next: 'g3', chainFrom: 'g1' }),
  g3: M('Spin Kick', { damage: 7, baseKB: 58, kbScale: 0.5, startup: 5, active: 4, recovery: 12, reach: 38, hitR: 22, pose: 'kick', angle: 10 }),
  al: M('Air Kick', { damage: 6, baseKB: 40, kbScale: 0.35, startup: 4, active: 4, recovery: 9, reach: 34, hitY: -18, hitR: 20, pose: 'kick', angle: 30 }),
  da: M('Down Stomp', { damage: 8, baseKB: 44, kbScale: 0.4, angle: -60, startup: 6, active: 5, recovery: 12, reach: 18, hitY: 24, hitR: 22, pose: 'divekick' }),
  sl: M('Rush Punch', { damage: 12, baseKB: 90, kbScale: 0.72, startup: 9, active: 5, recovery: 16, reach: 40, hitR: 26, pose: 'punch', angle: 20, moveSelf: { vx: 9 }, sfx: 'swingHeavy' }),
  dl: M('Ground Pound', { damage: 13, baseKB: 95, kbScale: 0.8, startup: 12, active: 5, recovery: 18, reach: 34, hitY: 10, hitR: 30, pose: 'slam', angle: 5, sfx: 'swingHeavy', moveSelf: { vx: 0, vy: 6 }, groundOnly: false }),
  rec: M('Rising Kick', { damage: 8, baseKB: 65, kbScale: 0.5, angle: 80, startup: 4, active: 8, recovery: 14, reach: 30, hitY: -34, hitR: 26, pose: 'upper', vyBoost: -13.5, sfx: 'jump' })
};

export const WEAPONS = {
  sword: {
    id: 'sword',
    name: 'Sword',
    blurb: 'Balanced arcs and swift thrusts.',
    tier: 'mid',
    style: 'blade',
    stats: { reach: 1.0, speed: 1.0 },
    moves: {
      g1: M('Cleave', { damage: 6, baseKB: 30, kbScale: 0.25, startup: 4, active: 4, recovery: 8, reach: 46, hitR: 22, pose: 'slashH', next: 'g2', chainFrom: null }),
      g2: M('Riposte', { damage: 6, baseKB: 34, kbScale: 0.3, startup: 3, active: 4, recovery: 8, reach: 48, hitY: -30, hitR: 22, pose: 'slashBack', next: 'g3', chainFrom: 'g1' }),
      g3: M('Skyward Arc', { damage: 9, baseKB: 68, kbScale: 0.6, startup: 5, active: 5, recovery: 13, reach: 50, hitY: -34, hitR: 26, pose: 'slashV', angle: 48, sfx: 'swingHeavy' }),
      al: M('Aerial Slash', { damage: 7, baseKB: 40, kbScale: 0.38, startup: 4, active: 5, recovery: 9, reach: 46, hitY: -22, hitR: 24, pose: 'slashH', angle: 30 }),
      da: M('Falling Edge', { damage: 8, baseKB: 42, kbScale: 0.45, angle: -65, startup: 5, active: 6, recovery: 12, reach: 22, hitY: 26, hitR: 24, pose: 'slashV', fx: 'slashDown' }),
      sl: M('Crescent Wave', { damage: 15, baseKB: 105, kbScale: 0.85, startup: 11, active: 6, recovery: 18, reach: 58, hitR: 30, pose: 'slashH', angle: 18, sfx: 'swingHeavy', glow: '#9ad9ff', moveSelf: { vx: 5 } }),
      dl: M('Grave Splitter', { damage: 17, baseKB: 115, kbScale: 0.95, startup: 15, active: 6, recovery: 20, reach: 40, hitY: 6, hitR: 34, pose: 'slam', angle: 12, sfx: 'swingHeavy', glow: '#9ad9ff' }),
      rec: M('Ascension Cut', { damage: 8, baseKB: 62, kbScale: 0.5, angle: 82, startup: 4, active: 8, recovery: 14, reach: 44, hitY: -40, hitR: 26, pose: 'slashV', vyBoost: -13.8, glow: '#9ad9ff' })
    }
  },
  dual: {
    id: 'dual',
    name: 'Dual Blades',
    blurb: 'Blistering flurry of twin edges.',
    tier: 'speed',
    style: 'blade',
    stats: { reach: 0.85, speed: 1.22 },
    moves: {
      g1: M('Cross Cut', { damage: 4, baseKB: 22, kbScale: 0.16, startup: 3, active: 3, recovery: 5, reach: 38, hitR: 20, pose: 'slashH', next: 'g2' }),
      g2: M('Twin Fang', { damage: 4, baseKB: 24, kbScale: 0.18, startup: 3, active: 3, recovery: 5, reach: 40, hitR: 20, pose: 'slashBack', next: 'g3', chainFrom: 'g1' }),
      g3: M('Whirlwind Waltz', { damage: 8, baseKB: 60, kbScale: 0.52, startup: 4, active: 6, recovery: 11, reach: 42, hitR: 26, pose: 'spin', angle: 30, sfx: 'swingHeavy' }),
      al: M('Talon Rake', { damage: 6, baseKB: 34, kbScale: 0.3, startup: 3, active: 4, recovery: 7, reach: 38, hitY: -20, hitR: 22, pose: 'spin', angle: 24 }),
      da: M('Descend Fangs', { damage: 7, baseKB: 38, kbScale: 0.4, angle: -70, startup: 4, active: 6, recovery: 10, reach: 18, hitY: 28, hitR: 22, pose: 'divekick', fx: 'slashDown' }),
      sl: M('Thousand Cuts', { damage: 13, baseKB: 88, kbScale: 0.8, startup: 8, active: 10, recovery: 16, reach: 44, hitR: 26, pose: 'spin', angle: 24, sfx: 'swingHeavy', glow: '#c7a6ff', moveSelf: { vx: 8 }, multiHit: { interval: 2, damage: [3, 3, 3, 4], finalKB: true } }),
      dl: M('X Culler', { damage: 16, baseKB: 100, kbScale: 0.9, startup: 13, active: 6, recovery: 18, reach: 46, hitY: -10, hitR: 30, pose: 'slam', angle: -8, sfx: 'swingHeavy', glow: '#c7a6ff' }),
      rec: M('Blade Cyclone', { damage: 7, baseKB: 58, kbScale: 0.48, angle: 80, startup: 3, active: 10, recovery: 13, reach: 38, hitY: -36, hitR: 28, pose: 'spin', vyBoost: -13.2, glow: '#c7a6ff' })
    }
  },
  spear: {
    id: 'spear',
    name: 'Spear',
    blurb: 'Dominates space with long reaches.',
    tier: 'reach',
    style: 'polearm',
    stats: { reach: 1.35, speed: 0.9 },
    moves: {
      g1: M('Piercing Jab', { damage: 6, baseKB: 28, kbScale: 0.24, startup: 4, active: 3, recovery: 9, reach: 62, hitR: 18, pose: 'thrust', fx: 'thrust', next: 'g2' }),
      g2: M('Sweeping Point', { damage: 6, baseKB: 32, kbScale: 0.28, startup: 4, active: 4, recovery: 9, reach: 60, hitY: -20, hitR: 20, pose: 'sweep', next: 'g3', chainFrom: 'g1' }),
      g3: M('Dragon Rise', { damage: 9, baseKB: 72, kbScale: 0.62, startup: 6, active: 5, recovery: 14, reach: 58, hitY: -38, hitR: 24, pose: 'upper', angle: 55, sfx: 'swingHeavy' }),
      al: M('Skyward Skewer', { damage: 7, baseKB: 42, kbScale: 0.4, startup: 4, active: 4, recovery: 10, reach: 56, hitY: -26, hitR: 20, pose: 'thrust', angle: 35 }),
      da: M('Plummet Lance', { damage: 8, baseKB: 44, kbScale: 0.46, angle: -72, startup: 6, active: 6, recovery: 12, reach: 26, hitY: 30, hitR: 22, pose: 'divekick', fx: 'thrustDown' }),
      sl: M('Charging Lance', { damage: 16, baseKB: 110, kbScale: 0.9, startup: 13, active: 6, recovery: 20, reach: 76, hitR: 24, pose: 'thrust', angle: 14, sfx: 'swingHeavy', glow: '#ffd76a', moveSelf: { vx: 12 } }),
      dl: M('Fault Splitter', { damage: 17, baseKB: 112, kbScale: 0.95, startup: 16, active: 6, recovery: 21, reach: 66, hitY: 2, hitR: 30, pose: 'slam', angle: 8, sfx: 'swingHeavy', glow: '#ffd76a' }),
      rec: M('Pole Vault', { damage: 8, baseKB: 60, kbScale: 0.5, angle: 85, startup: 4, active: 8, recovery: 15, reach: 52, hitY: -42, hitR: 24, pose: 'upper', vyBoost: -14.2, glow: '#ffd76a' })
    }
  },
  hammer: {
    id: 'hammer',
    name: 'Hammer',
    blurb: 'Slow, crushing, devastating swings.',
    tier: 'power',
    style: 'heavy',
    stats: { reach: 1.05, speed: 0.74 },
    moves: {
      g1: M('Hammer Blow', { damage: 10, baseKB: 44, kbScale: 0.4, startup: 8, active: 4, recovery: 12, reach: 48, hitR: 26, pose: 'smash', sfx: 'swingHeavy', next: 'g2' }),
      g2: M('Backswing', { damage: 10, baseKB: 48, kbScale: 0.42, startup: 7, active: 4, recovery: 12, reach: 46, hitY: -30, hitR: 26, pose: 'sweep', sfx: 'swingHeavy', next: 'g3', chainFrom: 'g1' }),
      g3: M('Comet Crash', { damage: 14, baseKB: 88, kbScale: 0.8, startup: 10, active: 5, recovery: 17, reach: 50, hitY: 0, hitR: 32, pose: 'slam', angle: 8, sfx: 'hitHeavy', fx: 'impact' }),
      al: M('Arc Swing', { damage: 9, baseKB: 48, kbScale: 0.44, startup: 7, active: 5, recovery: 11, reach: 48, hitY: -24, hitR: 26, pose: 'smash', angle: 35, sfx: 'swingHeavy' }),
      da: M('Meteor Drop', { damage: 11, baseKB: 50, kbScale: 0.5, angle: -68, startup: 8, active: 6, recovery: 14, reach: 24, hitY: 30, hitR: 26, pose: 'slam', moveSelf: { vx: 0, vy: 3 }, sfx: 'swingHeavy', fx: 'impact' }),
      sl: M('Aftershock', { damage: 20, baseKB: 122, kbScale: 1.0, startup: 16, active: 6, recovery: 24, reach: 54, hitR: 34, pose: 'smash', angle: 20, sfx: 'hitHeavy', glow: '#ff9d45', moveSelf: { vx: 6 }, fx: 'impact' }),
      dl: M('Seismic Fissure', { damage: 21, baseKB: 128, kbScale: 1.05, startup: 19, active: 6, recovery: 26, reach: 46, hitY: 8, hitR: 38, pose: 'slam', angle: 6, sfx: 'hitHeavy', glow: '#ff9d45', fx: 'impact' }),
      rec: M('Uppercut Ruin', { damage: 10, baseKB: 70, kbScale: 0.55, angle: 84, startup: 5, active: 8, recovery: 16, reach: 46, hitY: -44, hitR: 28, pose: 'upper', vyBoost: -12.8, sfx: 'swingHeavy', glow: '#ff9d45' })
    }
  },
  axe: {
    id: 'axe',
    name: 'Axe',
    blurb: 'Wild heavy chops with brutal arcs.',
    tier: 'power',
    style: 'heavy',
    stats: { reach: 1.1, speed: 0.82 },
    moves: {
      g1: M('Hack', { damage: 9, baseKB: 40, kbScale: 0.36, startup: 7, active: 4, recovery: 10, reach: 50, hitR: 26, pose: 'slashV', sfx: 'swingHeavy', next: 'g2' }),
      g2: M('Reaping Hook', { damage: 9, baseKB: 44, kbScale: 0.38, startup: 6, active: 4, recovery: 11, reach: 48, hitY: -28, hitR: 26, pose: 'sweep', sfx: 'swingHeavy', next: 'g3', chainFrom: 'g1' }),
      g3: M('Executioner', { damage: 13, baseKB: 84, kbScale: 0.76, startup: 9, active: 5, recovery: 15, reach: 52, hitY: -6, hitR: 30, pose: 'slam', angle: 10, sfx: 'hitHeavy', fx: 'impact' }),
      al: M('Timber Spin', { damage: 8, baseKB: 44, kbScale: 0.4, startup: 6, active: 5, recovery: 10, reach: 46, hitY: -22, hitR: 26, pose: 'spin', angle: 32, sfx: 'swingHeavy' }),
      da: M('Fall Chop', { damage: 10, baseKB: 46, kbScale: 0.48, angle: -70, startup: 7, active: 6, recovery: 13, reach: 24, hitY: 28, hitR: 26, pose: 'slashV', fx: 'slashDown' }),
      sl: M('Warcry Cleave', { damage: 18, baseKB: 112, kbScale: 0.95, startup: 14, active: 6, recovery: 21, reach: 56, hitR: 32, pose: 'smash', angle: 22, sfx: 'hitHeavy', glow: '#ff7a45', moveSelf: { vx: 7 } }),
      dl: M('Rootsplitter', { damage: 19, baseKB: 118, kbScale: 1.0, startup: 17, active: 6, recovery: 23, reach: 48, hitY: 4, hitR: 36, pose: 'slam', angle: 7, sfx: 'hitHeavy', glow: '#ff7a45', fx: 'impact' }),
      rec: M('Sky Reaver', { damage: 9, baseKB: 64, kbScale: 0.52, angle: 82, startup: 4, active: 8, recovery: 15, reach: 46, hitY: -42, hitR: 28, pose: 'upper', vyBoost: -13.0, sfx: 'swingHeavy' })
    }
  },
  bow: {
    id: 'bow',
    name: 'Bow',
    blurb: 'Arrows, volleys and darting kicks.',
    tier: 'zoner',
    style: 'ranged',
    stats: { reach: 0.95, speed: 1.05 },
    moves: {
      g1: M('Quick Shot', { damage: 5, baseKB: 26, kbScale: 0.2, startup: 5, active: 2, recovery: 9, reach: 20, hitY: -30, hitR: 14, pose: 'shoot', sfx: 'shot', projectile: { type: 'arrow', speed: 11, damage: 5, baseKB: 30, kbScale: 0.22, angle: 10, life: 46 }, next: 'g2' }),
      g2: M('Double Nock', { damage: 5, baseKB: 28, kbScale: 0.22, startup: 5, active: 2, recovery: 9, reach: 20, hitY: -30, hitR: 14, pose: 'shoot', sfx: 'shot', projectile: { type: 'arrow', speed: 12, damage: 5, baseKB: 32, kbScale: 0.24, angle: 6, life: 46 }, next: 'g3', chainFrom: 'g1' }),
      g3: M('Rising Volley', { damage: 8, baseKB: 60, kbScale: 0.5, startup: 6, active: 4, recovery: 13, reach: 44, hitY: -26, hitR: 24, pose: 'kick', angle: 45, sfx: 'swing' }),
      al: M('Aerial Aim', { damage: 6, baseKB: 36, kbScale: 0.32, startup: 5, active: 2, recovery: 9, reach: 20, hitY: -24, hitR: 14, pose: 'shoot', sfx: 'shot', projectile: { type: 'arrow', speed: 10, damage: 6, baseKB: 36, kbScale: 0.3, angle: 22, life: 46 } }),
      da: M('Plunging Arrow', { damage: 7, baseKB: 40, kbScale: 0.42, angle: -62, startup: 6, active: 5, recovery: 11, reach: 20, hitY: 26, hitR: 20, pose: 'divekick', moveSelf: { vx: 0, vy: 2 } }),
      sl: M('Power Shot', { damage: 12, baseKB: 95, kbScale: 0.85, startup: 14, active: 2, recovery: 18, reach: 20, hitY: -30, hitR: 16, pose: 'shoot', sfx: 'shot', projectile: { type: 'powerArrow', speed: 15, damage: 12, baseKB: 95, kbScale: 0.85, angle: 8, life: 60, glow: '#8ef0c8' } }),
      dl: M('Rocket Volley', { damage: 14, baseKB: 100, kbScale: 0.9, startup: 16, active: 4, recovery: 20, reach: 40, hitY: -12, hitR: 26, pose: 'slam', angle: 30, sfx: 'shot', projectile: { type: 'rocketArrow', speed: 13, damage: 14, baseKB: 100, kbScale: 0.9, angle: 42, life: 60, glow: '#8ef0c8' } }),
      rec: M('Gale Lift', { damage: 7, baseKB: 56, kbScale: 0.45, angle: 80, startup: 4, active: 8, recovery: 14, reach: 40, hitY: -36, hitR: 24, pose: 'upper', vyBoost: -13.6, glow: '#8ef0c8' })
    }
  },
  scythe: {
    id: 'scythe',
    name: 'Scythe',
    blurb: 'Sinister sweeps and haunting hooks.',
    tier: 'reach',
    style: 'polearm',
    stats: { reach: 1.25, speed: 0.92 },
    moves: {
      g1: M('Grim Sweep', { damage: 7, baseKB: 30, kbScale: 0.26, startup: 5, active: 4, recovery: 9, reach: 56, hitY: -22, hitR: 24, pose: 'sweep', next: 'g2' }),
      g2: M('Soul Hook', { damage: 7, baseKB: 34, kbScale: 0.3, startup: 5, active: 4, recovery: 9, reach: 54, hitY: -34, hitR: 24, pose: 'slashBack', next: 'g3', chainFrom: 'g1' }),
      g3: M('Reaper Spin', { damage: 10, baseKB: 70, kbScale: 0.6, startup: 6, active: 6, recovery: 13, reach: 54, hitY: -24, hitR: 28, pose: 'spin', angle: 34, sfx: 'swingHeavy' }),
      al: M('Wraith Arc', { damage: 7, baseKB: 40, kbScale: 0.36, startup: 5, active: 5, recovery: 9, reach: 52, hitY: -24, hitR: 24, pose: 'sweep', angle: 28 }),
      da: M('Gravedig', { damage: 9, baseKB: 44, kbScale: 0.48, angle: -72, startup: 6, active: 6, recovery: 12, reach: 26, hitY: 30, hitR: 24, pose: 'slam', fx: 'slashDown' }),
      sl: M('Harvest Moon', { damage: 16, baseKB: 106, kbScale: 0.9, startup: 12, active: 6, recovery: 19, reach: 64, hitR: 30, pose: 'sweep', angle: 20, sfx: 'swingHeavy', glow: '#a3f7b5', moveSelf: { vx: 6 } }),
      dl: M('Oblivion Scythe', { damage: 18, baseKB: 114, kbScale: 0.98, startup: 16, active: 6, recovery: 22, reach: 58, hitY: 0, hitR: 34, pose: 'slam', angle: -12, sfx: 'swingHeavy', glow: '#a3f7b5' }),
      rec: M('Soul Ascend', { damage: 8, baseKB: 60, kbScale: 0.5, angle: 82, startup: 4, active: 8, recovery: 14, reach: 50, hitY: -40, hitR: 26, pose: 'upper', vyBoost: -13.6, glow: '#a3f7b5' })
    }
  },
  gauntlets: {
    id: 'gauntlets',
    name: 'Gauntlets',
    blurb: 'Grabbing blows and explosive fists.',
    tier: 'speed',
    style: 'fist',
    stats: { reach: 0.8, speed: 1.18 },
    moves: {
      g1: M('Jolt Jab', { damage: 4, baseKB: 24, kbScale: 0.18, startup: 3, active: 3, recovery: 6, reach: 32, hitR: 19, pose: 'punch', next: 'g2' }),
      g2: M('Iron Hook', { damage: 5, baseKB: 28, kbScale: 0.22, startup: 3, active: 3, recovery: 7, reach: 34, hitR: 19, pose: 'punch', angle: 25, next: 'g3', chainFrom: 'g1' }),
      g3: M('Detonate Fist', { damage: 9, baseKB: 66, kbScale: 0.58, startup: 5, active: 4, recovery: 12, reach: 36, hitY: -30, hitR: 24, pose: 'upper', angle: 50, sfx: 'hitHeavy', fx: 'impact' }),
      al: M('Sky Knuckle', { damage: 6, baseKB: 36, kbScale: 0.32, startup: 4, active: 4, recovery: 8, reach: 32, hitY: -20, hitR: 20, pose: 'punch', angle: 40 }),
      da: M('Crash Down', { damage: 8, baseKB: 42, kbScale: 0.44, angle: -64, startup: 5, active: 5, recovery: 11, reach: 18, hitY: 26, hitR: 22, pose: 'divekick', moveSelf: { vx: 0, vy: 2 } }),
      sl: M('Rocket Grab', { damage: 14, baseKB: 98, kbScale: 0.85, startup: 10, active: 5, recovery: 17, reach: 40, hitR: 28, pose: 'punch', angle: 18, sfx: 'hitHeavy', glow: '#ff9dc8', moveSelf: { vx: 11 }, fx: 'impact' }),
      dl: M('Seism ga Fist', { damage: 15, baseKB: 104, kbScale: 0.9, startup: 14, active: 5, recovery: 19, reach: 34, hitY: 4, hitR: 30, pose: 'slam', angle: 10, sfx: 'hitHeavy', glow: '#ff9dc8', fx: 'impact' }),
      rec: M('Afterburner', { damage: 8, baseKB: 62, kbScale: 0.5, angle: 84, startup: 3, active: 9, recovery: 14, reach: 34, hitY: -38, hitR: 26, pose: 'upper', vyBoost: -13.4, glow: '#ff9dc8' })
    }
  },
  cannon: {
    id: 'cannon',
    name: 'Cannon',
    blurb: 'Explosive shells and burning barrels.',
    tier: 'power',
    style: 'ranged',
    stats: { reach: 1.0, speed: 0.8 },
    moves: {
      g1: M('Powder Whack', { damage: 8, baseKB: 36, kbScale: 0.32, startup: 6, active: 4, recovery: 10, reach: 46, hitR: 24, pose: 'smash', sfx: 'swing', next: 'g2' }),
      g2: M('Rammershot', { damage: 8, baseKB: 40, kbScale: 0.34, startup: 6, active: 4, recovery: 10, reach: 48, hitY: -28, hitR: 24, pose: 'thrust', sfx: 'swing', next: 'g3', chainFrom: 'g1' }),
      g3: M('Blast Bump', { damage: 11, baseKB: 72, kbScale: 0.62, startup: 7, active: 5, recovery: 14, reach: 44, hitY: -24, hitR: 28, pose: 'blast', angle: 40, sfx: 'cannon', fx: 'muzzle' }),
      al: M('Air Burst', { damage: 8, baseKB: 44, kbScale: 0.4, startup: 6, active: 4, recovery: 11, reach: 42, hitY: -24, hitR: 26, pose: 'blast', angle: 30, sfx: 'cannon', fx: 'muzzle' }),
      da: M('Shell Drop', { damage: 10, baseKB: 46, kbScale: 0.46, angle: -66, startup: 7, active: 5, recovery: 12, reach: 22, hitY: 28, hitR: 24, pose: 'slam', moveSelf: { vx: 0, vy: 3 } }),
      sl: M('Siege Shell', { damage: 17, baseKB: 112, kbScale: 0.92, startup: 15, active: 3, recovery: 22, reach: 24, hitY: -30, hitR: 18, pose: 'blast', angle: 12, sfx: 'cannon', projectile: { type: 'cannonball', speed: 10, damage: 17, baseKB: 112, kbScale: 0.92, angle: 12, life: 70, glow: '#ffb648' } }),
      dl: M('Doom Barrel', { damage: 19, baseKB: 120, kbScale: 1.0, startup: 18, active: 6, recovery: 24, reach: 44, hitY: 4, hitR: 36, pose: 'slam', angle: 8, sfx: 'cannon', glow: '#ffb648', fx: 'impact' }),
      rec: M('Recoil Rocket', { damage: 9, baseKB: 64, kbScale: 0.52, angle: 84, startup: 5, active: 8, recovery: 15, reach: 40, hitY: -40, hitR: 26, pose: 'blast', vyBoost: -13.0, sfx: 'cannon', glow: '#ffb648' })
    }
  },
  katars: {
    id: 'katars',
    name: 'Katars',
    blurb: 'Rapid wrist-blade punches and dashes.',
    tier: 'speed',
    style: 'fist',
    stats: { reach: 0.78, speed: 1.25 },
    moves: {
      g1: M('Pierce Rush', { damage: 4, baseKB: 22, kbScale: 0.16, startup: 3, active: 3, recovery: 5, reach: 30, hitR: 18, pose: 'punch', moveSelf: { vx: 2.5 }, next: 'g2' }),
      g2: M('Twin Pierce', { damage: 4, baseKB: 24, kbScale: 0.18, startup: 3, active: 3, recovery: 5, reach: 32, hitR: 18, pose: 'punch', moveSelf: { vx: 2.5 }, next: 'g3', chainFrom: 'g1' }),
      g3: M('Fury Barrage', { damage: 8, baseKB: 58, kbScale: 0.5, startup: 4, active: 8, recovery: 10, reach: 34, hitY: -24, hitR: 22, pose: 'spin', angle: 26, sfx: 'swingHeavy', multiHit: { interval: 2, damage: [2, 2, 2, 4], finalKB: true } }),
      al: M('Sky Talons', { damage: 6, baseKB: 32, kbScale: 0.3, startup: 3, active: 4, recovery: 7, reach: 30, hitY: -20, hitR: 20, pose: 'punch', angle: 30 }),
      da: M('Fall Talons', { damage: 7, baseKB: 38, kbScale: 0.4, angle: -70, startup: 4, active: 6, recovery: 10, reach: 16, hitY: 28, hitR: 20, pose: 'divekick', moveSelf: { vx: 0, vy: 2 } }),
      sl: M('Shadow Dash', { damage: 13, baseKB: 90, kbScale: 0.8, startup: 8, active: 8, recovery: 15, reach: 36, hitR: 24, pose: 'punch', angle: 16, sfx: 'swingHeavy', glow: '#7fd6ff', moveSelf: { vx: 13 }, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true } }),
      dl: M('Phantom Cage', { damage: 15, baseKB: 98, kbScale: 0.88, startup: 13, active: 7, recovery: 18, reach: 34, hitY: -8, hitR: 30, pose: 'spin', angle: -6, sfx: 'swingHeavy', glow: '#7fd6ff', multiHit: { interval: 2, damage: [3, 4, 4, 6], finalKB: true } }),
      rec: M('Wind Cutter', { damage: 7, baseKB: 56, kbScale: 0.46, angle: 82, startup: 3, active: 10, recovery: 12, reach: 32, hitY: -36, hitR: 26, pose: 'upper', vyBoost: -13.6, glow: '#7fd6ff' })
    }
  }
};

export const WEAPON_IDS = Object.keys(WEAPONS);

export const THROW_MOVE = {
  id: 'throwWeapon',
  name: 'Throw',
  startup: 6,
  active: 3,
  recovery: 14,
  damage: 9,
  baseKB: 70,
  kbScale: 0.5,
  angle: 15,
  reach: 30,
  hitY: -30,
  hitR: 20,
  pose: 'throwItem',
  sfx: 'throw',
  isThrow: true
};

export function getMoveset(weaponId) {
  if (!weaponId || weaponId === 'unarmed') return UNARMED_MOVES;
  const w = WEAPONS[weaponId];
  return w ? w.moves : UNARMED_MOVES;
}

export function weaponStats(weaponId) {
  if (!weaponId || weaponId === 'unarmed') return { reach: 0.8, speed: 1.1 };
  const w = WEAPONS[weaponId];
  return w ? w.stats : { reach: 1, speed: 1 };
}

export function validateWeapons() {
  const required = ['g1', 'g2', 'g3', 'al', 'da', 'sl', 'dl', 'rec'];
  const errors = [];
  for (const [id, w] of Object.entries(WEAPONS)) {
    for (const key of required) {
      if (!w.moves[key]) errors.push(`${id} missing move ${key}`);
    }
    if (w.moves.g1.next !== 'g2' || w.moves.g2.next !== 'g3') errors.push(`${id} chain broken`);
    if (!w.moves.g3.next) {
      for (const key of required) {
        const m = w.moves[key];
        if (m.startup < 1 || m.active < 1 || m.recovery < 1) errors.push(`${id}.${key} bad timing`);
      }
    }
  }
  return errors;
}
