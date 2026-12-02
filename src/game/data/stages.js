function plat(x, y, w, h, type = 'solid', style = 'stone') {
  return { x, y, w, h, type, style };
}

export const STAGES = [
  {
    id: 'skyforge',
    name: 'Skyforge Spire',
    blurb: 'A dangling anvil-plate above a lake of fire.',
    theme: {
      skyTop: '#1a1e3a', skyBottom: '#5a2a3a', stars: true,
      silhouette: 'mountains', silColor: '#2a1e30', silColor2: '#3a2a40',
      glowOrb: { x: 0.72, y: 0.3, r: 60, color: 'rgba(255,140,70,0.35)' },
      ambient: 'ember', accent: '#ff9d45', music: 'battle'
    },
    platforms: [
      plat(760, 820, 480, 130, 'solid', 'metal'),
      plat(480, 600, 220, 26, 'soft', 'metal'),
      plat(1300, 600, 220, 26, 'soft', 'metal'),
      plat(890, 450, 220, 26, 'soft', 'metal')
    ],
    blastZones: { left: -260, right: 2260, top: -420, bottom: 1500 },
    spawns: [{ x: 860, y: 800 }, { x: 1140, y: 800 }, { x: 590, y: 580 }, { x: 1410, y: 580 }],
    weaponSpawns: [{ x: 1000, y: 815 }, { x: 590, y: 580 }, { x: 1410, y: 580 }],
    bounds: [-260, -460, 2260, 1240]
  },
  {
    id: 'frostfall',
    name: 'Frostfall Peaks',
    blurb: 'A frozen shelf where the aurora never sleeps.',
    theme: {
      skyTop: '#0a1a33', skyBottom: '#4a6a8f', stars: true,
      silhouette: 'mountains', silColor: '#1a2a4a', silColor2: '#243a5c',
      glowOrb: { x: 0.3, y: 0.22, r: 80, color: 'rgba(140,220,255,0.3)' },
      ambient: 'snow', accent: '#9ad9ff', music: 'calm',
      aurora: true
    },
    platforms: [
      plat(700, 840, 600, 150, 'solid', 'ice'),
      plat(420, 620, 200, 24, 'soft', 'ice'),
      plat(1380, 620, 200, 24, 'soft', 'ice'),
      plat(900, 470, 240, 24, 'soft', 'ice')
    ],
    blastZones: { left: -280, right: 2280, top: -420, bottom: 1520 },
    spawns: [{ x: 820, y: 820 }, { x: 1180, y: 820 }, { x: 520, y: 600 }, { x: 1480, y: 600 }],
    weaponSpawns: [{ x: 1000, y: 835 }, { x: 520, y: 600 }, { x: 1480, y: 600 }],
    bounds: [-280, -460, 2280, 1260]
  },
  {
    id: 'emberhollow',
    name: 'Ember Hollow',
    blurb: 'Inside a dormant volcano that is not so dormant.',
    theme: {
      skyTop: '#241210', skyBottom: '#7a2a1a', stars: false,
      silhouette: 'cave', silColor: '#301810', silColor2: '#4a2418',
      glowOrb: { x: 0.5, y: 0.85, r: 160, color: 'rgba(255,110,40,0.28)' },
      ambient: 'ember', accent: '#ff7a45', music: 'intense'
    },
    platforms: [
      plat(780, 830, 440, 140, 'solid', 'rock'),
      plat(440, 640, 180, 24, 'soft', 'rock'),
      plat(1380, 640, 180, 24, 'soft', 'rock'),
      plat(910, 480, 180, 24, 'soft', 'rock')
    ],
    blastZones: { left: -240, right: 2240, top: -400, bottom: 1480 },
    spawns: [{ x: 880, y: 810 }, { x: 1120, y: 810 }, { x: 530, y: 620 }, { x: 1470, y: 620 }],
    weaponSpawns: [{ x: 1000, y: 825 }, { x: 530, y: 620 }, { x: 1470, y: 620 }],
    bounds: [-240, -440, 2240, 1240]
  },
  {
    id: 'verdant',
    name: 'Verdant Ruins',
    blurb: 'A jungle swallowed an empire; the empire swallowed back.',
    theme: {
      skyTop: '#12331f', skyBottom: '#7fae62', stars: false,
      silhouette: 'forest', silColor: '#1a3a24', silColor2: '#24522f',
      glowOrb: { x: 0.2, y: 0.25, r: 70, color: 'rgba(255,235,150,0.35)' },
      ambient: 'leaf', accent: '#7bd88f', music: 'calm'
    },
    platforms: [
      plat(720, 840, 560, 150, 'solid', 'grass'),
      plat(400, 640, 200, 26, 'soft', 'wood'),
      plat(1400, 640, 200, 26, 'soft', 'wood'),
      plat(900, 490, 220, 26, 'soft', 'wood')
    ],
    blastZones: { left: -260, right: 2260, top: -420, bottom: 1500 },
    spawns: [{ x: 840, y: 820 }, { x: 1160, y: 820 }, { x: 500, y: 620 }, { x: 1500, y: 620 }],
    weaponSpawns: [{ x: 1000, y: 835 }, { x: 500, y: 620 }, { x: 1500, y: 620 }],
    bounds: [-260, -460, 2260, 1260]
  },
  {
    id: 'neondeck',
    name: 'Neon Deck',
    blurb: 'Rooftop of the 88th floor. Elevator is out.',
    theme: {
      skyTop: '#0d0a24', skyBottom: '#3a1a5c', stars: true,
      silhouette: 'city', silColor: '#1a1438', silColor2: '#2a2050',
      glowOrb: null, accent: '#c7a6ff', music: 'intense',
      neon: true
    },
    platforms: [
      plat(740, 820, 520, 120, 'solid', 'metal'),
      plat(430, 610, 200, 24, 'soft', 'metal'),
      plat(1370, 610, 200, 24, 'soft', 'metal'),
      plat(890, 440, 220, 24, 'soft', 'metal')
    ],
    blastZones: { left: -260, right: 2260, top: -420, bottom: 1460 },
    spawns: [{ x: 850, y: 800 }, { x: 1150, y: 800 }, { x: 530, y: 590 }, { x: 1470, y: 590 }],
    weaponSpawns: [{ x: 1000, y: 815 }, { x: 530, y: 590 }, { x: 1470, y: 590 }],
    bounds: [-260, -460, 2260, 1220]
  },
  {
    id: 'galleon',
    name: 'Sunken Galleon',
    blurb: 'Half a ship, whole lot of ocean.',
    theme: {
      skyTop: '#12304a', skyBottom: '#4a8fb5', stars: false,
      silhouette: 'waves', silColor: '#1a4a6a', silColor2: '#2a6a8f',
      glowOrb: { x: 0.8, y: 0.2, r: 70, color: 'rgba(255,230,150,0.4)' },
      ambient: 'none', accent: '#9ad9ff', music: 'battle',
      waves: true
    },
    platforms: [
      plat(700, 800, 600, 110, 'solid', 'wood'),
      plat(430, 600, 190, 24, 'soft', 'wood'),
      plat(1380, 600, 190, 24, 'soft', 'wood'),
      plat(890, 450, 220, 24, 'soft', 'wood')
    ],
    blastZones: { left: -300, right: 2300, top: -400, bottom: 1400 },
    spawns: [{ x: 830, y: 780 }, { x: 1170, y: 780 }, { x: 525, y: 580 }, { x: 1475, y: 580 }],
    weaponSpawns: [{ x: 1000, y: 795 }, { x: 525, y: 580 }, { x: 1475, y: 580 }],
    bounds: [-300, -440, 2300, 1180]
  },
  {
    id: 'cloudcitadel',
    name: 'Cloud Citadel',
    blurb: 'A castle that weighs nothing and remembers everything.',
    theme: {
      skyTop: '#5a8fd9', skyBottom: '#d9e8f4', stars: false,
      silhouette: 'clouds', silColor: '#e8f0f8', silColor2: '#f8fafc',
      glowOrb: { x: 0.75, y: 0.2, r: 60, color: 'rgba(255,250,220,0.5)' },
      ambient: 'none', accent: '#e0f5ff', music: 'calm'
    },
    platforms: [
      plat(760, 810, 480, 110, 'solid', 'marble'),
      plat(450, 610, 210, 26, 'soft', 'marble'),
      plat(1340, 610, 210, 26, 'soft', 'marble'),
      plat(895, 460, 210, 26, 'soft', 'marble')
    ],
    blastZones: { left: -280, right: 2280, top: -420, bottom: 1480 },
    spawns: [{ x: 870, y: 790 }, { x: 1130, y: 790 }, { x: 555, y: 590 }, { x: 1445, y: 590 }],
    weaponSpawns: [{ x: 1000, y: 805 }, { x: 555, y: 590 }, { x: 1445, y: 590 }],
    bounds: [-280, -460, 2280, 1240]
  },
  {
    id: 'voidnexus',
    name: 'Void Nexus',
    blurb: 'The space between spaces. Mind the edge.',
    theme: {
      skyTop: '#07050f', skyBottom: '#1a1030', stars: true,
      silhouette: 'crystals', silColor: '#1a1238', silColor2: '#2a1a4a',
      glowOrb: { x: 0.5, y: 0.35, r: 100, color: 'rgba(160,110,255,0.25)' },
      ambient: 'void', accent: '#c7a6ff', music: 'intense'
    },
    platforms: [
      plat(800, 830, 400, 130, 'solid', 'crystal'),
      plat(440, 640, 180, 24, 'soft', 'crystal'),
      plat(1380, 640, 180, 24, 'soft', 'crystal'),
      plat(900, 490, 200, 24, 'soft', 'crystal')
    ],
    blastZones: { left: -220, right: 2220, top: -400, bottom: 1480 },
    spawns: [{ x: 890, y: 810 }, { x: 1110, y: 810 }, { x: 530, y: 620 }, { x: 1470, y: 620 }],
    weaponSpawns: [{ x: 1000, y: 825 }, { x: 530, y: 620 }, { x: 1470, y: 620 }],
    bounds: [-220, -440, 2220, 1240]
  }
];

export const STAGE_IDS = STAGES.map((s) => s.id);

export function getStage(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

export function validateStages() {
  const errors = [];
  for (const s of STAGES) {
    if (!s.platforms.some((p) => p.type === 'solid')) errors.push(`${s.id} lacks solid ground`);
    if (s.platforms.filter((p) => p.type === 'soft').length < 2) errors.push(`${s.id} needs 2+ soft platforms`);
    if (s.spawns.length < 4) errors.push(`${s.id} needs 4 spawn points`);
    if (s.weaponSpawns.length < 2) errors.push(`${s.id} needs weapon spawns`);
    const main = s.platforms.find((p) => p.type === 'solid');
    for (const sp of s.spawns) {
      const above = s.platforms.some((p) => sp.x > p.x - 20 && sp.x < p.x + p.w + 20 && sp.y <= p.y && p.y - sp.y < 200);
      if (!above) errors.push(`${s.id} spawn ${sp.x},${sp.y} not above a platform`);
    }
    if (!main) continue;
    if (!s.weaponSpawns.some((w) => w.x > main.x && w.x < main.x + main.w)) errors.push(`${s.id} no weapon spawn on main`);
  }
  if (STAGES.length !== 8) errors.push(`expected 8 stages, got ${STAGES.length}`);
  return errors;
}
