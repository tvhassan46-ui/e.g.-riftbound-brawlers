import { PHYS } from './constants.js';
import { clamp } from '../engine/math.js';

export function rectVsRect(a, b) {
  return a.x + a.w / 2 > b.x && a.x - a.w / 2 < b.x + b.w &&
         a.y + a.h / 2 > b.y && a.y - a.h / 2 < b.y + b.h;
}

export function circleVsRect(cx, cy, r, rect) {
  const nx = clamp(cx, rect.x, rect.x + rect.w);
  const ny = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy <= r * r;
}

export function circleVsCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1, dy = y2 - y1, rr = r1 + r2;
  return dx * dx + dy * dy <= rr * rr;
}

export function integrate(entity, stage, opts = {}) {
  const prevX = entity.x;
  const prevY = entity.y;
  entity.x += entity.vx;
  entity.y += entity.vy;

  entity.onGround = false;
  entity.groundType = null;

  const halfW = entity.w / 2;
  const halfH = entity.h / 2;

  for (const plat of stage.platforms) {
    if (plat.type === 'soft') continue;
    if (!rectVsRect({ x: entity.x, y: entity.y, w: entity.w, h: entity.h }, plat)) continue;

    const overlapL = entity.x + halfW - plat.x;
    const overlapR = plat.x + plat.w - (entity.x - halfW);
    const overlapT = entity.y + halfH - plat.y;
    const overlapB = plat.y + plat.h - (entity.y - halfH);
    const minOverlap = Math.min(overlapL, overlapR, overlapT, overlapB);

    if (minOverlap === overlapT && entity.vy >= 0) {
      entity.y = plat.y - halfH;
      if (entity.vy > 0) entity.vy = opts.bouncy ? -entity.vy * PHYS.bounceDamp : 0;
      entity.onGround = true;
      entity.groundType = 'solid';
      entity.groundPlat = plat;
    } else if (minOverlap === overlapB && entity.vy <= 0) {
      entity.y = plat.y + plat.h + halfH;
      if (entity.vy < 0) entity.vy = opts.bouncy ? -entity.vy * PHYS.bounceDamp : 0;
    } else if (minOverlap === overlapL) {
      entity.x = plat.x - halfW;
      if (entity.vx > 0) entity.vx = -Math.abs(entity.vx) * (opts.hitstunWall ? PHYS.wallStopBounce : 0);
    } else {
      entity.x = plat.x + plat.w + halfW;
      if (entity.vx < 0) entity.vx = Math.abs(entity.vx) * (opts.hitstunWall ? PHYS.wallStopBounce : 0);
    }
  }

  for (const plat of stage.platforms) {
    if (plat.type !== 'soft') continue;
    if (entity.dropTimer > 0) continue;
    if (entity.vy < 0) continue;
    const top = plat.y;
    const footPrev = prevY + halfH;
    const footNow = entity.y + halfH;
    const withinX = entity.x + halfW * 0.7 > plat.x && entity.x - halfW * 0.7 < plat.x + plat.w;
    if (withinX && footPrev <= top + 4 && footNow >= top) {
      entity.y = top - halfH;
      entity.vy = 0;
      entity.onGround = true;
      entity.groundType = 'soft';
      entity.groundPlat = plat;
    }
  }

  return { prevX, prevY };
}

export function applyGravity(entity, fastFall) {
  const g = fastFall ? PHYS.fastFallGravity : PHYS.gravity;
  entity.vy = Math.min(entity.vy + g, fastFall ? PHYS.maxFallFast : PHYS.maxFall);
  if (!fastFall) entity.vy *= PHYS.airDragY;
  if (Math.abs(entity.vy) > (fastFall ? PHYS.maxFallFast : PHYS.maxFall)) {
    entity.vy = Math.sign(entity.vy) * (fastFall ? PHYS.maxFallFast : PHYS.maxFall);
  }
}

export function isOutOfBounds(entity, stage) {
  const b = stage.blastZones;
  return entity.x < b.left || entity.x > b.right || entity.y < b.top || entity.y > b.bottom;
}

export function outDirection(entity, stage) {
  const b = stage.blastZones;
  const dl = Math.abs(entity.x - b.left);
  const dr = Math.abs(entity.x - b.right);
  const dt = Math.abs(entity.y - b.top);
  const db = Math.abs(entity.y - b.bottom);
  const min = Math.min(dl, dr, dt, db);
  if (min === db) return 'bottom';
  if (min === dr) return 'right';
  if (min === dl) return 'left';
  return 'top';
}

export function groundAt(stage, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const plat of stage.platforms) {
    if (x < plat.x - 2 || x > plat.x + plat.w + 2) continue;
    if (plat.y < y) continue;
    const d = plat.y - y;
    if (d < bestDist) {
      bestDist = d;
      best = plat;
    }
  }
  return best;
}
