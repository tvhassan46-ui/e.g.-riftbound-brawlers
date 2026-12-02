import { RNG, hashSeed } from '../engine/rng.js';

function ensureCache(stage) {
  if (stage._cache) return stage._cache;
  const rng = new RNG(hashSeed(stage.id));
  const cache = { stars: [], silLayers: [], neon: [], crystals: [] };
  for (let i = 0; i < 90; i++) {
    cache.stars.push({ x: rng.next(), y: rng.next() * 0.55, s: rng.range(0.6, 2), tw: rng.range(0, 6.28) });
  }
  const layers = 3;
  for (let l = 0; l < layers; l++) {
    const pts = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      pts.push({
        x: i / n,
        y: 0.62 + l * 0.07 + rng.range(-0.09, 0.09) * (1 - l * 0.25)
      });
    }
    cache.silLayers.push(pts);
  }
  for (let i = 0; i < 26; i++) {
    cache.neon.push({ x: rng.next(), y: rng.range(0.3, 0.9), w: rng.range(4, 26), h: rng.range(8, 60), c: rng.pick(['#ff5470', '#3fa7ff', '#7bd88f', '#ffb648', '#c7a6ff']) });
  }
  for (let i = 0; i < 16; i++) {
    cache.crystals.push({ x: rng.next(), y: rng.range(0.35, 0.95), s: rng.range(20, 90), a: rng.range(-0.4, 0.4) });
  }
  stage._cache = cache;
  return cache;
}

export function drawStageBackground(ctx, stage, cam, time, viewW, viewH) {
  const theme = stage.theme;
  const cache = ensureCache(stage);

  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  if (theme.stars) {
    ctx.fillStyle = '#ffffff';
    for (const s of cache.stars) {
      ctx.globalAlpha = 0.35 + Math.sin(time * 0.03 + s.tw) * 0.3;
      ctx.fillRect(s.x * viewW, s.y * viewH, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  if (theme.aurora) {
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = ['#7bd88f', '#3fa7ff', '#c7a6ff'][i];
      ctx.beginPath();
      const baseY = viewH * (0.12 + i * 0.06);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= viewW; x += 60) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.006 + time * 0.01 + i * 2) * 34);
      }
      for (let x = viewW; x >= 0; x -= 60) {
        ctx.lineTo(x, baseY + 60 + Math.sin(x * 0.006 + time * 0.01 + i * 2) * 34);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (theme.glowOrb) {
    const orb = theme.glowOrb;
    const ox = orb.x * viewW + Math.sin(time * 0.004) * 6;
    const oy = orb.y * viewH;
    const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb.r * 2.4);
    g.addColorStop(0, orb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(ox - orb.r * 2.4, oy - orb.r * 2.4, orb.r * 4.8, orb.r * 4.8);
  }

  const parallaxK = [0.12, 0.2, 0.3];
  const sils = [theme.silColor, theme.silColor2, theme.silColor];
  if (theme.silhouette === 'city') {
    ctx.save();
    for (let l = 0; l < 3; l++) {
      ctx.fillStyle = sils[l];
      const k = parallaxK[l];
      const ox = -cam.x * k;
      for (const b of cache.neon) {
        const bx = ((b.x * viewW * 2 + ox) % (viewW + 200)) - 100;
        ctx.fillRect(bx, viewH * b.y, b.w, viewH);
        if (theme.neon) {
          ctx.globalAlpha = 0.5 + Math.sin(time * 0.05 + b.x * 20) * 0.3;
          ctx.fillStyle = b.c;
          ctx.fillRect(bx + 2, viewH * b.y + 8, 2, b.h);
          ctx.fillStyle = sils[l];
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();
  } else if (theme.silhouette === 'crystals') {
    for (let l = 0; l < 3; l++) {
      ctx.fillStyle = sils[l];
      const k = parallaxK[l];
      const ox = -cam.x * k;
      for (const c of cache.crystals) {
        const cx = ((c.x * viewW * 1.6 + ox) % (viewW + 300)) - 150;
        ctx.save();
        ctx.translate(cx, viewH * c.y);
        ctx.rotate(c.a);
        ctx.beginPath();
        ctx.moveTo(0, -c.s);
        ctx.lineTo(c.s * 0.3, 0);
        ctx.lineTo(0, c.s * 0.4);
        ctx.lineTo(-c.s * 0.3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (theme.silhouette === 'waves') {
    for (let l = 0; l < 3; l++) {
      ctx.fillStyle = sils[l];
      ctx.globalAlpha = 0.5 + l * 0.2;
      ctx.beginPath();
      const baseY = viewH * (0.66 + l * 0.1);
      ctx.moveTo(0, viewH);
      ctx.lineTo(0, baseY);
      for (let x = 0; x <= viewW; x += 40) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.01 + time * 0.02 + l * 1.8) * 12 - cam.y * parallaxK[l] * 0.3);
      }
      ctx.lineTo(viewW, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (theme.silhouette !== 'none') {
    for (let l = 0; l < 3; l++) {
      ctx.fillStyle = sils[l];
      ctx.beginPath();
      const k = parallaxK[l];
      const ox = -cam.x * k;
      const oy = -cam.y * k * 0.4 + viewH * 0.12 * l;
      ctx.moveTo(-50, viewH + 50);
      for (const p of cache.silLayers[l]) {
        ctx.lineTo(p.x * viewW * 1.5 + ox, p.y * viewH + oy);
      }
      ctx.lineTo(viewW + 50, viewH + 50);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (theme.silhouette === 'forest') {
    ctx.fillStyle = theme.silColor2;
    for (let i = 0; i < 8; i++) {
      const tx = ((i / 8) * viewW * 1.4 - cam.x * 0.24) % (viewW + 200) - 100;
      ctx.fillRect(tx, viewH * 0.3, 14, viewH);
      ctx.beginPath();
      ctx.arc(tx + 7, viewH * 0.28, 46, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const PLAT_COLORS = {
  stone: { top: '#9a938a', body: '#6a625a', edge: '#4a443e' },
  metal: { top: '#8fa3b8', body: '#5a6a7a', edge: '#3a4450' },
  ice: { top: '#cfe8f5', body: '#8fb8d0', edge: '#5a88a5' },
  rock: { top: '#8a5a44', body: '#5a3a2c', edge: '#3a241a' },
  grass: { top: '#7bd88f', body: '#6a4a3a', edge: '#4a3226' },
  wood: { top: '#b08a5a', body: '#7a5a3a', edge: '#54381e' },
  marble: { top: '#f0ede4', body: '#c9c4b5', edge: '#9a958a' },
  crystal: { top: '#c7a6ff', body: '#7a5ab5', edge: '#4a3580' }
};

export function drawStagePlatforms(ctx, stage, time) {
  for (const p of stage.platforms) {
    const c = PLAT_COLORS[p.style] || PLAT_COLORS.stone;
    if (p.type === 'soft') {
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h * 0.7, 6);
      ctx.fill();
      ctx.fillStyle = c.top;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h * 0.32, 5);
      ctx.fill();
      ctx.fillStyle = c.edge;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(p.x + 6, p.y + p.h * 0.3, p.w - 12, 2);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = c.body;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.fillStyle = c.top;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 14, { tl: 8, tr: 8, bl: 0, br: 0 });
      ctx.fill();
      ctx.fillStyle = c.edge;
      ctx.globalAlpha = 0.5;
      for (let x = p.x + 20; x < p.x + p.w - 10; x += 46) {
        ctx.fillRect(x, p.y + 26, 3, p.h - 40);
      }
      ctx.globalAlpha = 1;
      if (p.style === 'crystal') {
        ctx.strokeStyle = 'rgba(199,166,255,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8);
      }
    }
  }
}

export function drawEdgeWarning(ctx, stage, fighters, viewW, viewH) {
  const b = stage.blastZones;
  for (const f of fighters) {
    if (!f.alive) continue;
    const fx = (f.x - b.left) / (b.right - b.left);
    const fy = (f.y - b.top) / (b.bottom - b.top);
    ctx.save();
    if (fx < 0.06 || fx > 0.94) {
      ctx.fillStyle = 'rgba(255,80,80,0.25)';
      ctx.fillRect(fx < 0.5 ? 0 : viewW - 14, 0, 14, viewH);
    }
    if (fy < 0.05 || fy > 0.93) {
      ctx.fillStyle = 'rgba(255,80,80,0.25)';
      ctx.fillRect(0, fy < 0.5 ? 0 : viewH - 14, viewW, 14);
    }
    ctx.restore();
  }
}
