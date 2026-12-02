import { getBodyPose } from './pose.js';
import { drawWeapon, weaponLength } from './weapons.js';
import { clamp } from '../engine/math.js';

function capsule(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function limbPoint(ox, oy, a1, a2, l1, l2, facing) {
  const ex = ox + Math.sin(a1) * facing * l1;
  const ey = oy + Math.cos(a1) * l1;
  const hx = ex + Math.sin(a1 + a2) * facing * l2;
  const hy = ey + Math.cos(a1 + a2) * l2;
  return [ex, ey, hx, hy];
}

export function drawFighter(ctx, f, slotColor, time) {
  const build = f.char.build;
  const anim = f.anim;
  const S = build.height;
  const h = f.h;
  const facing = anim.facing || f.facing;

  ctx.save();
  if (f.invuln > 0 && f.alive) {
    ctx.globalAlpha = 0.5 + Math.sin(time * 0.5) * 0.25;
  }
  if (!f.alive) {
    ctx.restore();
    return;
  }

  const pose = getBodyPose(anim, anim.t);
  const dodgeT = anim.key === 'dodge' ? anim.dodgeT || 0 : -1;
  const hurtFlash = (anim.key === 'hurt' && anim.t < 5) || f.frozen > 0;

  let pal = f.char.palette;
  if (hurtFlash) {
    pal = { ...pal, skin: '#ffffff', primary: '#ffffff', secondary: '#ffffff', accent: '#ffffff', trim: '#ffffff', hair: '#ffffff' };
  }

  ctx.translate(f.x, f.y);
  if (pose.rot) {
    ctx.rotate(pose.rot * facing);
  }
  if (dodgeT >= 0) {
    ctx.globalAlpha *= 0.75;
  }

  const legTopY = h * 0.16 + pose.crouch;
  const hipX = 0;
  const hipY = legTopY;
  const torsoLen = h * 0.46;
  const neckX = hipX + Math.sin(pose.lean) * facing * torsoLen;
  const neckY = hipY - Math.cos(pose.lean) * torsoLen;
  const headR = build.headR * S * 1.15;
  const headAng = pose.lean + pose.headA;
  const headX = neckX + Math.sin(headAng) * facing * (headR + 3);
  const headY = neckY - Math.cos(headAng) * (headR + 3);

  const thigh = h * 0.25, shin = h * 0.27;
  const uarm = h * 0.20, farm = h * 0.22;
  const shoulderW = h * 0.055;

  const [elbL, elbLY, handLX, handLY] = limbPoint(neckX - shoulderW * facing * 0.4, neckY + 4, pose.armL[0], pose.armL[1], uarm, farm, facing);
  const [elbR, elbRY, handRX, handRY] = limbPoint(neckX + shoulderW * facing * 0.4, neckY + 4, pose.armR[0], pose.armR[1], uarm, farm, facing);
  const [kneL, kneLY, footLX, footLY] = limbPoint(hipX - 3 * facing, hipY, pose.legL[0], pose.legL[1], thigh, shin, facing);
  const [kneR, kneRY, footRX, footRY] = limbPoint(hipX + 3 * facing, hipY, pose.legR[0], pose.legR[1], thigh, shin, facing);

  if (build.cape) {
    const wave = Math.sin(anim.t * 0.15) * 3 - f.vx * 1.2;
    ctx.fillStyle = pal.secondary;
    ctx.globalAlpha *= 0.9;
    ctx.beginPath();
    ctx.moveTo(neckX - 2 * facing, neckY + 2);
    ctx.quadraticCurveTo(neckX - 14 * facing + wave, neckY + torsoLen * 0.6, neckX - 10 * facing + wave * 1.6, hipY + thigh * 0.9);
    ctx.lineTo(hipX + 2, hipY + 4);
    ctx.quadraticCurveTo(neckX + 4 * facing, neckY + torsoLen * 0.5, neckX + 2 * facing, neckY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha /= 0.9;
  }

  if (build.headShape !== 'hood' && (build.accessory === 'hairLong' || build.accessory === 'hairFlame')) {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    if (build.accessory === 'hairLong') {
      ctx.moveTo(headX - headR * 0.8 * facing, headY - headR * 0.3);
      ctx.quadraticCurveTo(headX - headR * 1.8 * facing, headY + headR * 1.5, headX - headR * 1.2 * facing, headY + headR * 2.8);
      ctx.quadraticCurveTo(headX - headR * 0.5 * facing, headY + headR * 1.2, headX - headR * 0.4 * facing, headY + headR * 0.2);
    } else {
      for (let i = 0; i < 4; i++) {
        const a = -0.5 - i * 0.5;
        ctx.moveTo(headX + Math.cos(a) * headR * 0.9 * facing, headY + Math.sin(a) * headR * 0.9);
        ctx.lineTo(headX + Math.cos(a) * headR * 1.7 * facing, headY + Math.sin(a) * headR * 1.8);
        ctx.lineTo(headX + Math.cos(a + 0.3) * headR * 0.9 * facing, headY + Math.sin(a + 0.3) * headR * 0.9);
      }
    }
    ctx.closePath();
    ctx.fill();
  }

  capsule(ctx, hipX - 2 * facing, hipY, kneL, kneLY, h * 0.085, pal.primary);
  capsule(ctx, kneL, kneLY, footLX, footLY, h * 0.075, pal.primary);
  ctx.fillStyle = pal.trim;
  ctx.beginPath();
  ctx.ellipse(footLX, footLY, 6 * S, 3.6 * S, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.secondary;
  ctx.lineWidth = h * 0.075;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neckX - shoulderW * facing * 0.4, neckY + 4);
  ctx.lineTo(elbL, elbLY);
  ctx.lineTo(handLX, handLY);
  ctx.stroke();
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(handLX, handLY, 4.5 * S, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.primary;
  ctx.beginPath();
  ctx.moveTo(neckX - h * 0.085, neckY - 2);
  ctx.lineTo(neckX + h * 0.085, neckY - 2);
  ctx.lineTo(hipX + h * 0.06, hipY + 3);
  ctx.lineTo(hipX - h * 0.06, hipY + 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.secondary;
  ctx.fillRect(neckX - h * 0.09, neckY - 4, h * 0.18, 5);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(hipX - h * 0.07, hipY - 2, h * 0.14, 5);

  drawHead(ctx, headX, headY, headR, facing, build, pal, anim);

  capsule(ctx, hipX + 2 * facing, hipY, kneR, kneRY, h * 0.085, pal.primary);
  capsule(ctx, kneR, kneRY, footRX, footRY, h * 0.075, pal.primary);
  ctx.fillStyle = pal.trim;
  ctx.beginPath();
  ctx.ellipse(footRX, footRY, 6 * S, 3.6 * S, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.secondary;
  ctx.lineWidth = h * 0.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(neckX + shoulderW * facing * 0.4, neckY + 4);
  ctx.lineTo(elbR, elbRY);
  ctx.lineTo(handRX, handRY);
  ctx.stroke();
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(handRX, handRY, 4.8 * S, 0, Math.PI * 2);
  ctx.fill();

  const weaponA = pose.weaponA + pose.armR[0] + pose.armR[1];
  if (f.weapon && f.weapon !== 'unarmed') {
    const wLen = weaponLength(f.weapon);
    const tipX = handRX + Math.sin(weaponA) * facing * (wLen * 0.8);
    const tipY = handRY + Math.cos(weaponA) * (wLen * 0.8);
    drawWeapon(ctx, f.weapon, handRX, handRY, weaponA, facing, pal, {
      t: anim.t,
      glow: anim.phase === 'active' && anim.move && anim.move.glow ? anim.move.glow : null,
      drawArrow: pose.drawArrow || 0
    });
    if (anim.key === 'attack' && anim.phase === 'active' && anim.move && anim.move.trail !== false) {
      ctx._weaponTip = { x: f.x + tipX, y: f.y + tipY, glow: anim.move.glow };
    }
  } else {
    drawWeapon(ctx, 'unarmed', handRX, handRY, 0, facing, pal, { fist: true });
  }

  if (f.weapon === 'dual' || f.weapon === 'katars') {
    const offA = pose.armL[0] + pose.armL[1];
    drawWeapon(ctx, f.weapon, handLX, handLY, offA + Math.PI, -facing, pal, { t: anim.t });
  }

  if (anim.key === 'attack' && anim.phase === 'startup' && anim.move && anim.move.glow) {
    ctx.strokeStyle = anim.move.glow;
    ctx.globalAlpha *= 0.6;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.42 * (anim.attackT / Math.max(1, anim.move.startup)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha /= 0.6;
  }

  ctx.restore();

  if (slotColor) {
    ctx.save();
    ctx.fillStyle = slotColor;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - h * 0.62 - 14);
    ctx.lineTo(f.x - 6, f.y - h * 0.62 - 23);
    ctx.lineTo(f.x + 6, f.y - h * 0.62 - 23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHead(ctx, x, y, r, facing, build, pal, anim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  const shape = build.headShape;
  ctx.fillStyle = shape === 'helm' ? pal.secondary : pal.skin;
  if (shape === 'square') {
    ctx.beginPath();
    ctx.roundRect(-r * 0.9, -r * 0.95, r * 1.8, r * 1.9, r * 0.35);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (shape === 'hood') {
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 1.12, Math.PI * 0.9, Math.PI * 2.15);
    ctx.lineTo(r * 0.5, r * 0.55);
    ctx.quadraticCurveTo(0, r * 0.2, -r * 0.75, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.ellipse(r * 0.3, 0, r * 0.28, r * 0.16, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'helm') {
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.arc(0, -r * 0.12, r * 1.02, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1e28';
    ctx.fillRect(r * 0.05, -r * 0.28, r * 0.85, r * 0.24);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(r * 0.08, -r * 0.24, r * 0.75, r * 0.08);
  } else {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.92, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.38, r * 0.05, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1e28';
    ctx.beginPath();
    ctx.arc(r * 0.46, r * 0.05, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  if (build.accessory === 'plume') {
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.quadraticCurveTo(-r * 0.9, -r * 1.9, -r * 0.2, -r * 2.1);
    ctx.quadraticCurveTo(r * 0.15, -r * 1.5, 0, -r * 0.85);
    ctx.fill();
  } else if (build.accessory === 'goggles') {
    ctx.fillStyle = '#2a2a34';
    ctx.fillRect(-r * 0.9, -r * 0.42, r * 1.8, r * 0.32);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 0.26, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (build.accessory === 'tusks') {
    ctx.fillStyle = '#f0ead8';
    ctx.beginPath();
    ctx.moveTo(r * 0.15, r * 0.45);
    ctx.lineTo(r * 0.28, r * 0.95);
    ctx.lineTo(r * 0.35, r * 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, r * 0.45);
    ctx.lineTo(r * 0.02, r * 0.9);
    ctx.lineTo(r * 0.12, r * 0.45);
    ctx.fill();
  } else if (build.accessory === 'beard') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, r * 0.3);
    ctx.quadraticCurveTo(0, r * 1.6, r * 0.55, r * 0.3);
    ctx.quadraticCurveTo(0, r * 0.75, -r * 0.6, r * 0.3);
    ctx.fill();
  } else if (build.accessory === 'hairFlame') {
    ctx.fillStyle = pal.hair;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.4 + i * r * 0.4, -r * 0.75);
      ctx.lineTo(-r * 0.25 + i * r * 0.4, -r * (1.5 + (i % 2) * 0.3));
      ctx.lineTo(-r * 0.05 + i * r * 0.4, -r * 0.75);
      ctx.fill();
    }
  } else if (build.accessory === 'helm') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-r * 0.08, -r * 1.5, r * 0.16, r * 0.7);
  }

  ctx.restore();
}

export function drawShadow(ctx, f, stage) {
  if (!f.alive) return;
  let bestY = null;
  for (const p of stage.platforms) {
    if (f.x < p.x - 10 || f.x > p.x + p.w + 10) continue;
    if (p.y < f.y - f.h / 2) continue;
    if (bestY === null || p.y < bestY) bestY = p.y;
  }
  if (bestY === null) return;
  const d = clamp(1 - (bestY - f.y) / 420, 0.15, 1);
  ctx.save();
  ctx.globalAlpha = 0.28 * d;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(f.x, bestY - 2, f.w * 0.55 * d, 5 * d, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
