import { WEAPONS, WEAPON_IDS } from './weapons.js';

let _sid = 0;
function S(name, o = {}) {
  return {
    id: 'sig' + (++_sid),
    name,
    startup: 11,
    active: 5,
    recovery: 17,
    damage: 15,
    baseKB: 100,
    kbScale: 0.88,
    angle: 20,
    reach: 50,
    hitY: -28,
    hitR: 28,
    pose: 'slashH',
    fx: 'slashArc',
    sfx: 'swingHeavy',
    glow: '#ffffff',
    moveSelf: null,
    vyBoost: 0,
    ...o
  };
}

export const CHARACTERS = [
  {
    id: 'kael',
    name: 'Kael Stormblade',
    title: 'The Tempest Duelist',
    bio: 'A wandering swordmaster who learned to ride the eye of every storm.',
    weapons: ['sword', 'dual'],
    stats: { speed: 1.08, airSpeed: 1.05, jump: 1.05, weight: 1.0, strength: 1.0 },
    palette: { skin: '#e8b98a', hair: '#3d7dd8', primary: '#2f4f8f', secondary: '#d8dee9', accent: '#6fc7ff', trim: '#ffd76a' },
    build: { height: 1.02, headR: 10, headShape: 'round', accessory: 'plume', cape: false },
    sigs: {
      sword: {
        sl: S('Tempest Arc', { glow: '#6fc7ff', angle: 30, damage: 16, reach: 62, hitR: 32, moveSelf: { vx: 7 } }),
        dl: S('Eye of the Storm', { glow: '#6fc7ff', pose: 'spin', angle: 70, damage: 17, hitY: -20, hitR: 34 })
      },
      dual: {
        sl: S('Gale Flurry', { glow: '#6fc7ff', pose: 'spin', damage: 13, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true }, moveSelf: { vx: 9 } }),
        dl: S('Storm Break', { glow: '#6fc7ff', pose: 'slam', angle: -10, damage: 17, hitR: 32 })
      }
    }
  },
  {
    id: 'bram',
    name: 'Bram Ironmaw',
    title: 'The Forge Colossus',
    bio: 'A smith who turned his own anvil into a legend.',
    weapons: ['hammer', 'gauntlets'],
    stats: { speed: 0.88, airSpeed: 0.85, jump: 0.92, weight: 1.18, strength: 1.12 },
    palette: { skin: '#d99a66', hair: '#8a4b2a', primary: '#8f4f2f', secondary: '#5a3a2a', accent: '#ffb648', trim: '#e8d9b0' },
    build: { height: 1.14, headR: 11, headShape: 'square', accessory: 'beard', cape: false },
    sigs: {
      hammer: {
        sl: S('Anvil Drop', { glow: '#ffb648', pose: 'slam', damage: 21, baseKB: 128, angle: 6, hitR: 38, fx: 'impact', moveSelf: { vx: 5 } }),
        dl: S('Molten Quake', { glow: '#ff7a45', pose: 'slam', damage: 22, baseKB: 134, angle: 4, hitY: 8, hitR: 40, fx: 'impact' })
      },
      gauntlets: {
        sl: S('Forge Fist', { glow: '#ff7a45', damage: 15, baseKB: 104, moveSelf: { vx: 12 }, fx: 'impact' }),
        dl: S('Iron Bulwark Slam', { glow: '#ffb648', pose: 'slam', damage: 16, angle: 8, hitR: 34, fx: 'impact' })
      }
    }
  },
  {
    id: 'sera',
    name: 'Sera Duskwhisper',
    title: 'The Silent Vale',
    bio: 'A ranger whose arrows arrive before her name does.',
    weapons: ['bow', 'katars'],
    stats: { speed: 1.12, airSpeed: 1.1, jump: 1.1, weight: 0.92, strength: 0.95 },
    palette: { skin: '#f0c8a0', hair: '#6a4a8f', primary: '#3a2f5a', secondary: '#8f7fc7', accent: '#c7a6ff', trim: '#e8e0ff' },
    build: { height: 0.96, headR: 9.5, headShape: 'round', accessory: 'hood', cape: true },
    sigs: {
      bow: {
        sl: S('Whisper Volley', { glow: '#c7a6ff', pose: 'shoot', startup: 12, damage: 12, projectile: { type: 'powerArrow', speed: 16, damage: 12, baseKB: 98, kbScale: 0.88, angle: 8, life: 60, glow: '#c7a6ff' } }),
        dl: S('Dusk Rain', { glow: '#c7a6ff', pose: 'shoot', angle: 55, startup: 14, damage: 14, projectile: { type: 'rocketArrow', speed: 12, damage: 14, baseKB: 104, kbScale: 0.92, angle: 52, life: 70, glow: '#c7a6ff' } })
      },
      katars: {
        sl: S('Nightfall Dash', { glow: '#c7a6ff', damage: 13, moveSelf: { vx: 14 }, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true } }),
        dl: S('Silent Cage', { glow: '#8f7fc7', pose: 'spin', angle: -8, damage: 15, multiHit: { interval: 2, damage: [3, 4, 4, 6], finalKB: true } })
      }
    }
  },
  {
    id: 'thane',
    name: 'Thane Hollowgrave',
    title: 'The Grave Warden',
    bio: 'Keeper of the border between dusk and dawn.',
    weapons: ['scythe', 'hammer'],
    stats: { speed: 0.95, airSpeed: 0.98, jump: 1.0, weight: 1.08, strength: 1.06 },
    palette: { skin: '#c9c3d8', hair: '#2a2438', primary: '#232038', secondary: '#3d3a5c', accent: '#a3f7b5', trim: '#6a6a8f' },
    build: { height: 1.1, headR: 10.5, headShape: 'hood', accessory: 'hood', cape: true },
    sigs: {
      scythe: {
        sl: S('Widow Harvest', { glow: '#a3f7b5', damage: 17, reach: 68, hitR: 32, moveSelf: { vx: 7 } }),
        dl: S('Soul Reap', { glow: '#a3f7b5', pose: 'slam', angle: -18, damage: 18, baseKB: 116, hitR: 36 })
      },
      hammer: {
        sl: S('Tolling Bell', { glow: '#a3f7b5', pose: 'smash', damage: 20, baseKB: 122, angle: 24, moveSelf: { vx: 6 }, fx: 'impact' }),
        dl: S('Gravewake', { glow: '#6a6a8f', pose: 'slam', damage: 21, baseKB: 126, angle: 6, hitR: 38, fx: 'impact' })
      }
    }
  },
  {
    id: 'yuki',
    name: 'Yuki Frostfang',
    title: 'The Glacier Waltz',
    bio: 'A duelist from the far north who never raises her voice — or her blade twice.',
    weapons: ['dual', 'spear'],
    stats: { speed: 1.14, airSpeed: 1.08, jump: 1.08, weight: 0.94, strength: 0.98 },
    palette: { skin: '#f4d7c0', hair: '#dfe8f4', primary: '#4a7fb5', secondary: '#dfe8f4', accent: '#9ad9ff', trim: '#ffffff' },
    build: { height: 0.98, headR: 9.5, headShape: 'round', accessory: 'hairLong', cape: false },
    sigs: {
      dual: {
        sl: S('Frost Flurry', { glow: '#9ad9ff', pose: 'spin', damage: 13, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true }, moveSelf: { vx: 10 } }),
        dl: S('Glacier X', { glow: '#9ad9ff', pose: 'slam', angle: -12, damage: 16, baseKB: 102, hitR: 32 })
      },
      spear: {
        sl: S('Icicle Charge', { glow: '#9ad9ff', pose: 'thrust', damage: 16, baseKB: 108, reach: 74, moveSelf: { vx: 13 } }),
        dl: S('Avalanche Point', { glow: '#dfe8f4', pose: 'slam', angle: 10, damage: 17, baseKB: 114, hitR: 32 })
      }
    }
  },
  {
    id: 'magnus',
    name: 'Magnus Volkov',
    title: 'The Iron Engineer',
    bio: 'Built a cannon in a mine, then decided the world was his proving ground.',
    weapons: ['cannon', 'axe'],
    stats: { speed: 0.9, airSpeed: 0.88, jump: 0.95, weight: 1.15, strength: 1.1 },
    palette: { skin: '#d9a877', hair: '#5a5a5a', primary: '#5f6a3a', secondary: '#3a4030', accent: '#ffb648', trim: '#c9c3a0' },
    build: { height: 1.12, headR: 10.5, headShape: 'helm', accessory: 'goggles', cape: false },
    sigs: {
      cannon: {
        sl: S('Volkov Special', { glow: '#ffb648', pose: 'blast', startup: 16, damage: 18, projectile: { type: 'cannonball', speed: 11, damage: 18, baseKB: 118, kbScale: 0.95, angle: 10, life: 70, glow: '#ffb648' } }),
        dl: S('Scorched Earth', { glow: '#ff7a45', pose: 'slam', damage: 20, baseKB: 124, angle: 6, hitR: 40, fx: 'impact' })
      },
      axe: {
        sl: S('Breakthrough Chop', { glow: '#ffb648', pose: 'smash', damage: 19, baseKB: 116, angle: 20, moveSelf: { vx: 8 } }),
        dl: S('Demolition Swing', { glow: '#ff7a45', pose: 'slam', damage: 20, baseKB: 122, angle: 8, hitR: 38, fx: 'impact' })
      }
    }
  },
  {
    id: 'aria',
    name: 'Aria Skysong',
    title: 'The Wind Cantor',
    bio: 'She sings to the jet stream, and it sings back.',
    weapons: ['bow', 'sword'],
    stats: { speed: 1.1, airSpeed: 1.18, jump: 1.16, weight: 0.9, strength: 0.94 },
    palette: { skin: '#f0c8a0', hair: '#ff9dc8', primary: '#e8e4f0', secondary: '#c7a6ff', accent: '#8ef0c8', trim: '#ffd76a' },
    build: { height: 0.97, headR: 9.5, headShape: 'round', accessory: 'hairLong', cape: true },
    sigs: {
      bow: {
        sl: S('Crescendo Shot', { glow: '#8ef0c8', pose: 'shoot', startup: 12, damage: 12, projectile: { type: 'powerArrow', speed: 16, damage: 12, baseKB: 96, kbScale: 0.86, angle: 14, life: 60, glow: '#8ef0c8' } }),
        dl: S('Fallen Note', { glow: '#c7a6ff', pose: 'kick', angle: -58, damage: 13, baseKB: 92, hitY: 22 })
      },
      sword: {
        sl: S('Zephyr Waltz', { glow: '#8ef0c8', damage: 16, reach: 64, hitR: 32, moveSelf: { vx: 9 } }),
        dl: S('Skyfall Arc', { glow: '#9ad9ff', pose: 'slam', angle: 16, damage: 17, baseKB: 114, hitR: 34 })
      }
    }
  },
  {
    id: 'gorruk',
    name: 'Gorruk Skullbreaker',
    title: 'The Warhowl',
    bio: 'A berserker whose battle cry is considered a natural disaster.',
    weapons: ['axe', 'gauntlets'],
    stats: { speed: 0.96, airSpeed: 0.9, jump: 0.98, weight: 1.2, strength: 1.14 },
    palette: { skin: '#7fae62', hair: '#3a3a2a', primary: '#6a4a2f', secondary: '#4a3820', accent: '#ff7a45', trim: '#d9c9a0' },
    build: { height: 1.16, headR: 11, headShape: 'square', accessory: 'tusks', cape: false },
    sigs: {
      axe: {
        sl: S('Skullsplitter', { glow: '#ff7a45', pose: 'smash', damage: 19, baseKB: 118, angle: 22, moveSelf: { vx: 8 } }),
        dl: S('Warhowl Quake', { glow: '#ffb648', pose: 'slam', damage: 21, baseKB: 128, angle: 6, hitY: 8, hitR: 40, fx: 'impact' })
      },
      gauntlets: {
        sl: S('Bull Charge', { glow: '#ff7a45', damage: 15, baseKB: 106, moveSelf: { vx: 13 }, fx: 'impact' }),
        dl: S('Rampage Slam', { glow: '#ffb648', pose: 'slam', damage: 16, baseKB: 108, angle: 8, hitR: 34, fx: 'impact' })
      }
    }
  },
  {
    id: 'nyx',
    name: 'Nyx Voidstep',
    title: 'The Phantom Debt',
    bio: 'Where shadow ends, she begins.',
    weapons: ['katars', 'scythe'],
    stats: { speed: 1.16, airSpeed: 1.12, jump: 1.1, weight: 0.9, strength: 0.96 },
    palette: { skin: '#b8a8d9', hair: '#16121f', primary: '#16121f', secondary: '#3d3a5c', accent: '#a3f7b5', trim: '#6a6a8f' },
    build: { height: 0.99, headR: 9.5, headShape: 'hood', accessory: 'hood', cape: true },
    sigs: {
      katars: {
        sl: S('Voidstep', { glow: '#a3f7b5', damage: 13, moveSelf: { vx: 15 }, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true } }),
        dl: S('Umbral Rift', { glow: '#a3f7b5', pose: 'spin', angle: -10, damage: 15, multiHit: { interval: 2, damage: [3, 4, 4, 6], finalKB: true } })
      },
      scythe: {
        sl: S('Eclipse Sweep', { glow: '#a3f7b5', damage: 17, reach: 70, hitR: 32, moveSelf: { vx: 8 } }),
        dl: S('Penance', { glow: '#6a6a8f', pose: 'slam', angle: -20, damage: 18, baseKB: 118, hitR: 36 })
      }
    }
  },
  {
    id: 'rook',
    name: 'Rook Bastion',
    title: 'The Last Wall',
    bio: 'A knight who was told to hold the line. He is still holding it.',
    weapons: ['spear', 'cannon'],
    stats: { speed: 0.94, airSpeed: 0.92, jump: 0.98, weight: 1.14, strength: 1.08 },
    palette: { skin: '#d9a877', hair: '#7a4a2a', primary: '#3a4f7f', secondary: '#8f9fb5', accent: '#ffd76a', trim: '#d8dee9' },
    build: { height: 1.1, headR: 10.5, headShape: 'helm', accessory: 'helm', cape: true },
    sigs: {
      spear: {
        sl: S('Phalanx Charge', { glow: '#ffd76a', pose: 'thrust', damage: 16, baseKB: 110, reach: 78, moveSelf: { vx: 12 } }),
        dl: S('Bastion Breaker', { glow: '#ffd76a', pose: 'slam', angle: 8, damage: 17, baseKB: 116, hitR: 34 })
      },
      cannon: {
        sl: S('Signal Volley', { glow: '#ffd76a', pose: 'blast', startup: 15, damage: 17, projectile: { type: 'cannonball', speed: 11, damage: 17, baseKB: 114, kbScale: 0.94, angle: 12, life: 70, glow: '#ffd76a' } }),
        dl: S('Rampart Drop', { glow: '#ff7a45', pose: 'slam', damage: 19, baseKB: 122, angle: 6, hitR: 38, fx: 'impact' })
      }
    }
  },
  {
    id: 'ember',
    name: 'Ember Pyralis',
    title: 'The Cinder Heart',
    bio: 'Her fists burn brighter the longer the fight lasts.',
    weapons: ['gauntlets', 'dual'],
    stats: { speed: 1.1, airSpeed: 1.06, jump: 1.08, weight: 0.98, strength: 1.04 },
    palette: { skin: '#e8a87f', hair: '#ff7a45', primary: '#8f2f3a', secondary: '#ffb648', accent: '#ff5470', trim: '#ffd76a' },
    build: { height: 1.0, headR: 10, headShape: 'round', accessory: 'hairFlame', cape: false },
    sigs: {
      gauntlets: {
        sl: S('Cinder Rush', { glow: '#ff7a45', damage: 15, baseKB: 104, moveSelf: { vx: 12 }, fx: 'impact' }),
        dl: S('Pyre Uppercut', { glow: '#ffb648', pose: 'upper', angle: 76, damage: 15, baseKB: 100, hitY: -34 })
      },
      dual: {
        sl: S('Flame Waltz', { glow: '#ff7a45', pose: 'spin', damage: 13, multiHit: { interval: 2, damage: [3, 3, 3, 5], finalKB: true }, moveSelf: { vx: 9 } }),
        dl: S('Wildfire X', { glow: '#ffb648', pose: 'slam', angle: -12, damage: 16, baseKB: 104, hitR: 32 })
      }
    }
  },
  {
    id: 'zephyr',
    name: 'Zephyr Galewind',
    title: 'The Horizon Dancer',
    bio: 'A storm-chaser who planted his spear in the sky and never took it back.',
    weapons: ['spear', 'bow'],
    stats: { speed: 1.15, airSpeed: 1.2, jump: 1.14, weight: 0.9, strength: 0.93 },
    palette: { skin: '#c9a87f', hair: '#8ef0c8', primary: '#2f8f6f', secondary: '#8ef0c8', accent: '#ffd76a', trim: '#e0f5e8' },
    build: { height: 1.03, headR: 10, headShape: 'round', accessory: 'plume', cape: true },
    sigs: {
      spear: {
        sl: S('Gale Lance', { glow: '#8ef0c8', pose: 'thrust', damage: 16, baseKB: 108, reach: 76, moveSelf: { vx: 13 } }),
        dl: S('Cyclone Drop', { glow: '#8ef0c8', pose: 'slam', angle: -16, damage: 17, baseKB: 112, hitR: 34 })
      },
      bow: {
        sl: S('Horizon Piercer', { glow: '#8ef0c8', pose: 'shoot', startup: 12, damage: 12, projectile: { type: 'powerArrow', speed: 17, damage: 12, baseKB: 96, kbScale: 0.86, angle: 8, life: 60, glow: '#8ef0c8' } }),
        dl: S('Tailwind Trap', { glow: '#ffd76a', pose: 'kick', angle: 60, damage: 13, baseKB: 94 })
      }
    }
  }
];

export const CHARACTER_IDS = CHARACTERS.map((c) => c.id);

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function validateCharacters() {
  const errors = [];
  for (const c of CHARACTERS) {
    if (c.weapons.length !== 2) errors.push(`${c.id} must have 2 weapons`);
    for (const w of c.weapons) {
      if (!WEAPONS[w]) errors.push(`${c.id} has unknown weapon ${w}`);
    }
    const requiredStats = ['speed', 'airSpeed', 'jump', 'weight', 'strength'];
    for (const s of requiredStats) {
      if (typeof c.stats[s] !== 'number') errors.push(`${c.id} missing stat ${s}`);
    }
    for (const w of c.weapons) {
      const sigs = c.sigs[w];
      if (!sigs || !sigs.sl || !sigs.dl) errors.push(`${c.id} missing sigs for ${w}`);
    }
  }
  if (CHARACTERS.length !== 12) errors.push(`expected 12 characters, got ${CHARACTERS.length}`);
  const weaponUse = {};
  for (const c of CHARACTERS) for (const w of c.weapons) weaponUse[w] = (weaponUse[w] || 0) + 1;
  for (const wid of WEAPON_IDS) {
    if (!weaponUse[wid]) errors.push(`weapon ${wid} unused by any character`);
  }
  return errors;
}
