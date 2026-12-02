import { drawStageBackground, drawStagePlatforms, drawEdgeWarning } from './stage-render.js';
import { drawFighter, drawShadow } from './fighter-render.js';
import { drawWeapon } from './weapons.js';

const TEAM_COLORS = ['#3fa7ff', '#ff5470', '#7bd88f', '#ffb648'];

export function renderWorld(ctx, match, cam, particles, time, viewW, viewH) {
  drawStageBackground(ctx, match.stage, cam, time, viewW, viewH);

  ctx.save();
  cam.apply(ctx);

  drawStagePlatforms(ctx, match.stage, time);

  for (const item of match.items) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(item.x, item.y - 14, 22 + Math.sin(item.bobT * 0.1) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawWeapon(ctx, item.weaponId, item.x, item.y - 14, -0.6 + Math.sin(item.bobT * 0.04) * 0.15, 1, { accent: '#ffd76a' }, { t: item.bobT });
    ctx.restore();
  }

  for (const p of match.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'cannonball') {
      ctx.fillStyle = '#2f343a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb648';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(-6, -6, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'thrownWeapon') {
      drawWeapon(ctx, p.weaponId, 0, 0, 0, 1, { accent: '#ffd76a' }, { t: 0 });
    } else {
      const long = p.kind === 'powerArrow' || p.kind === 'rocketArrow';
      ctx.strokeStyle = p.glow || '#d8c9a0';
      ctx.lineWidth = long ? 3.4 : 2.4;
      ctx.lineCap = 'round';
      const len = long ? 34 : 26;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len * 0.4, 0);
      ctx.stroke();
      ctx.fillStyle = p.glow || '#e8eef5';
      ctx.beginPath();
      ctx.moveTo(len * 0.4, -3);
      ctx.lineTo(len * 0.4 + 10, 0);
      ctx.lineTo(len * 0.4, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const tips = [];
  for (const f of match.fighters) {
    drawShadow(ctx, f, match.stage);
    ctx._weaponTip = null;
    drawFighter(ctx, f, TEAM_COLORS[f.slotIndex % 4], time);
    if (ctx._weaponTip) {
      tips.push({ ...ctx._weaponTip, fighter: f.id });
    }
  }

  for (let i = 1; i < tips.length; i++) {
    if (tips[i].fighter === tips[i - 1].fighter) {
      particles.addTrail(
        [tips[i - 1], tips[i]],
        tips[i].glow || 'rgba(255,255,255,0.7)',
        4
      );
    }
  }

  drawParticles(ctx, particles);
  ctx.restore();

  drawEdgeWarning(ctx, match.stage, match.fighters, viewW, viewH);
}

function drawParticles(ctx, particles) {
  for (const t of particles.trails) {
    const alpha = t.life / t.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = t.color;
    ctx.lineWidth = t.width * alpha;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < t.points.length; i++) {
      const p = t.points[i];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles.pool) {
    if (!p.alive) continue;
    const lifeT = p.life / p.maxLife;
    ctx.save();
    if (p.type === 'ring') {
      const expand = p.data && p.data.expand ? p.data.expand : 1.6;
      ctx.globalAlpha = lifeT * 0.8;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3 * lifeT + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + (1 - lifeT) * p.size * expand, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'puff') {
      ctx.globalAlpha = lifeT * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (2 - lifeT), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = Math.min(1, lifeT * 1.6);
      ctx.fillStyle = p.color;
      const s = p.size * (0.4 + lifeT * 0.6);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, s * 1.4, s * 0.6, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderFloatingText(ctx, floats, cam) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const ft = floats[i];
    const sp = cam.worldToScreen(ft.x, ft.y);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / 20);
    ctx.font = `bold ${ft.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(ft.text, sp.x, sp.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sp.x, sp.y);
    ctx.restore();
  }
}
