import { clamp } from '../engine/math.js';

function damageColor(d) {
  const t = clamp(d / 160, 0, 1);
  if (t < 0.5) {
    const k = t / 0.5;
    return `rgb(255, ${Math.round(255 - k * 90)}, ${Math.round(220 - k * 160)})`;
  }
  const k = (t - 0.5) / 0.5;
  return `rgb(255, ${Math.round(165 - k * 110)}, ${Math.round(60 - k * 50)})`;
}

function drawPortrait(ctx, x, y, r, char, slotColor) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,14,24,0.75)';
  ctx.fill();
  ctx.strokeStyle = slotColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = char.palette.skin;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.35, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = char.palette.hair;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.15, r * 0.6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1e28';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y + r * 0.2, r * 0.07, 0, Math.PI * 2);
  ctx.arc(x + r * 0.2, y + r * 0.2, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderHUD(ctx, match, viewW, viewH, opts = {}) {
  const fighters = match.fighters;
  const n = fighters.length;
  const slotColors = ['#3fa7ff', '#ff5470', '#7bd88f', '#ffb648'];
  const panelW = Math.min(210, viewW / (n + 0.6));

  fighters.forEach((f, i) => {
    const x = 18 + i * (panelW + 14);
    const y = 16;
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, 58, 10);
    ctx.fill();
    ctx.strokeStyle = f.team === match.winnerTeam && match.over ? '#ffd76a' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawPortrait(ctx, x + 30, y + 29, 22, f.char, slotColors[f.slotIndex % 4]);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(f.char.name.split(' ')[0].toUpperCase(), x + 58, y + 17);

    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = !f.alive ? 'rgba(255,255,255,0.35)' : damageColor(f.damage);
    const dmgText = `${Math.round(f.damage)}%`;
    ctx.fillText(dmgText, x + 58, y + 44);

    for (let s = 0; s < Math.max(0, f.stocks); s++) {
      ctx.fillStyle = slotColors[f.slotIndex % 4];
      ctx.beginPath();
      ctx.arc(x + panelW - 14 - s * 15, y + 16, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.team !== f.id && fighters.some((o) => o.team === f.team && o !== f)) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 9px system-ui';
      ctx.fillText('TEAM', x + panelW - 44, y + 50);
    }
    ctx.restore();
  });

  const secs = match.timeLeftSeconds();
  if (secs !== null) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = secs <= 10 ? '#ff5470' : '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    const text = `${m}:${String(s).padStart(2, '0')}`;
    ctx.strokeText(text, viewW / 2, 46);
    ctx.fillText(text, viewW / 2, 46);
    ctx.restore();
  }

  if (match.startDelay > 0) {
    const elapsed = 150 - match.startDelay;
    ctx.save();
    ctx.textAlign = 'center';
    const count = Math.ceil(match.startDelay / 50);
    if (count >= 1 && count <= 3) {
      const phase = 1 - (match.startDelay % 50) / 50;
      ctx.font = `bold ${Math.round(70 + phase * 30)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 6;
      ctx.strokeText(String(count), viewW / 2, viewH / 2);
      ctx.fillText(String(count), viewW / 2, viewH / 2);
    }
    ctx.restore();
  } else if (elapsedSinceGo < 45) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.round(60 + (1 - elapsedSinceGo / 45) * 26)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#ffd76a';
    ctx.globalAlpha = 1 - elapsedSinceGo / 45;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 6;
    ctx.strokeText('GO!', viewW / 2, viewH / 2);
    ctx.fillText('GO!', viewW / 2, viewH / 2);
    ctx.restore();
  }

  if (match.training) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px system-ui';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('TRAINING — R: reset dummy', viewW / 2, viewH - 12);
    ctx.restore();
  }

  if (opts.showFps) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '11px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(`${opts.fps || 60} FPS`, viewW - 12, viewH - 12);
    ctx.restore();
  }
}

let elapsedSinceGo = 999;
export function notifyGo() { elapsedSinceGo = 0; }
export function tickHud() { elapsedSinceGo++; }

export function renderCombo(ctx, match, viewW, viewH) {
  let best = null;
  for (const [, c] of match.combos) {
    if (match.frame - c.last <= 40 && c.count >= 2 && (!best || c.count > best.count)) best = c;
  }
  if (!best) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeText(`${best.count} HIT COMBO`, viewW / 2 - 80, 92);
  ctx.fillText(`${best.count} HIT COMBO`, viewW / 2 - 80, 92);
  ctx.restore();
}

export function renderOffscreenArrows(ctx, match, cam, viewW, viewH) {
  const slotColors = ['#3fa7ff', '#ff5470', '#7bd88f', '#ffb648'];
  for (const f of match.fighters) {
    if (!f.alive) continue;
    const sp = cam.worldToScreen(f.x, f.y);
    if (sp.x > 30 && sp.x < viewW - 30 && sp.y > 30 && sp.y < viewH - 30) continue;
    const cx = clamp(sp.x, 26, viewW - 26);
    const cy = clamp(sp.y, 70, viewH - 26);
    const ang = Math.atan2(cy - viewH / 2, cx - viewW / 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = slotColors[f.slotIndex % 4];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
