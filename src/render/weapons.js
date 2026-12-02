import { WEAPONS } from '../game/data/weapons.js';

function capsule(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function weaponLength(weaponId) {
  switch (weaponId) {
    case 'spear': return 74;
    case 'scythe': return 62;
    case 'hammer': return 52;
    case 'axe': return 50;
    case 'cannon': return 44;
    case 'sword': return 48;
    case 'dual': case 'katars': return 30;
    case 'bow': return 36;
    case 'gauntlets': return 12;
    default: return 0;
  }
}

export function drawWeapon(ctx, weaponId, x, y, angle, facing, palette, opts = {}) {
  const glow = opts.glow || null;
  const t = opts.t || 0;
  const drawArrow = opts.drawArrow || 0;
  const style = WEAPONS[weaponId] ? WEAPONS[weaponId].style : null;

  if (!weaponId || weaponId === 'unarmed') {
    if (weaponId === 'unarmed' && opts.fist) {
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(angle);

  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
  }

  switch (weaponId) {
    case 'sword': {
      capsule(ctx, 0, 0, 10, 0, 5, '#5a4632');
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(9, -7, 5, 14);
      const grad = ctx.createLinearGradient(14, 0, 52, 0);
      grad.addColorStop(0, '#e8eef5');
      grad.addColorStop(1, '#9fb2c7');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(14, -4.5);
      ctx.lineTo(50, -2);
      ctx.lineTo(56, 0);
      ctx.lineTo(50, 2);
      ctx.lineTo(14, 4.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'dual': {
      const grad = ctx.createLinearGradient(0, 0, 30, 0);
      grad.addColorStop(0, '#f0f4f8');
      grad.addColorStop(1, '#8fa3b8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.lineTo(28, -1.5);
      ctx.lineTo(33, 0);
      ctx.lineTo(28, 1.5);
      ctx.lineTo(4, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(2, -5, 4, 10);
      break;
    }
    case 'spear': {
      capsule(ctx, -30, 0, 30, 0, 4.5, '#7a5a3a');
      ctx.fillStyle = '#d8dee9';
      ctx.beginPath();
      ctx.moveTo(30, -4);
      ctx.lineTo(48, 0);
      ctx.lineTo(30, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(-32, -6, 4, 12);
      break;
    }
    case 'hammer': {
      capsule(ctx, -8, 0, 26, 0, 5, '#6a4a2f');
      ctx.fillStyle = '#8f9fb5';
      ctx.beginPath();
      ctx.roundRect(24, -14, 20, 28, 4);
      ctx.fill();
      ctx.fillStyle = '#5a6a7a';
      ctx.fillRect(24, -14, 4, 28);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(40, -14, 4, 28);
      break;
    }
    case 'axe': {
      capsule(ctx, -8, 0, 26, 0, 5, '#6a4a2f');
      ctx.fillStyle = '#b8c4d4';
      ctx.beginPath();
      ctx.moveTo(24, -16);
      ctx.quadraticCurveTo(44, -12, 46, 2);
      ctx.quadraticCurveTo(38, 4, 30, 2);
      ctx.lineTo(30, 6);
      ctx.lineTo(24, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, -14);
      ctx.quadraticCurveTo(42, -10, 44, 2);
      ctx.stroke();
      break;
    }
    case 'bow': {
      ctx.strokeStyle = '#8a6a4a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 20, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();
      ctx.strokeStyle = '#e8e4d8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const ax = Math.cos(Math.PI * 0.55) * 20, ay = Math.sin(Math.PI * 0.55) * 20;
      ctx.moveTo(ax, -ay);
      const pull = drawArrow ? -7 : 0;
      ctx.lineTo(pull, 0);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      if (drawArrow > 0) {
        ctx.strokeStyle = '#d8c9a0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pull - 10, 0);
        ctx.lineTo(pull + 18, 0);
        ctx.stroke();
        ctx.fillStyle = '#e8eef5';
        ctx.beginPath();
        ctx.moveTo(pull + 18, -3);
        ctx.lineTo(pull + 26, 0);
        ctx.lineTo(pull + 18, 3);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'scythe': {
      capsule(ctx, -26, 0, 30, 0, 4.5, '#3a3245');
      ctx.fillStyle = '#c9d4e0';
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.quadraticCurveTo(50, -4, 54, -22);
      ctx.quadraticCurveTo(44, -12, 30, -8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(32, -1);
      ctx.quadraticCurveTo(48, -5, 52, -19);
      ctx.quadraticCurveTo(44, -11, 32, -7);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'gauntlets': {
      ctx.fillStyle = '#6a7482';
      ctx.beginPath();
      ctx.roundRect(-4, -8, 14, 16, 5);
      ctx.fill();
      ctx.fillStyle = glow || palette.accent;
      ctx.beginPath();
      ctx.arc(10, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.35 + Math.sin(t * 0.3) * 0.15;
      ctx.beginPath();
      ctx.arc(10, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'cannon': {
      ctx.fillStyle = '#4a5058';
      ctx.beginPath();
      ctx.roundRect(-10, -8, 40, 16, 6);
      ctx.fill();
      ctx.fillStyle = '#2f343a';
      ctx.beginPath();
      ctx.roundRect(24, -9, 10, 18, 3);
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(-6, -8, 5, 16);
      ctx.fillStyle = '#1f2429';
      ctx.beginPath();
      ctx.arc(34, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'katars': {
      ctx.fillStyle = '#8fa3b8';
      ctx.beginPath();
      ctx.moveTo(2, -12);
      ctx.lineTo(8, -12);
      ctx.lineTo(6, 12);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d8e2ec';
      ctx.beginPath();
      ctx.moveTo(5, -14);
      ctx.lineTo(9, -14);
      ctx.lineTo(7, 14);
      ctx.lineTo(3, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, -3, 10, 6);
      break;
    }
    default:
      break;
  }

  ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawThrownWeapon(ctx, weaponId, x, y, rot, palette) {
  drawWeapon(ctx, weaponId, x, y, rot, 1, palette, { t: 0 });
}

export function drawItemWeapon(ctx, weaponId, x, y, bobT, glow) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bobT * 0.08) * 3);
  ctx.rotate(Math.sin(bobT * 0.05) * 0.12);
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawWeapon(ctx, weaponId, 0, 0, -0.5, 1, { accent: '#ffd76a' }, { t: bobT });
  ctx.restore();
}
