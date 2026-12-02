import { clamp, lerp } from './math.js';

export class Camera {
  constructor(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.x = 0;
    this.y = 0;
    this.zoom = 1;
    this.targetX = 0;
    this.targetY = 0;
    this.targetZoom = 1;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.shakeDecay = 0.88;
    this.bounds = null;
    this.zoomRange = [0.62, 1.35];
  }

  resize(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  shake(mag) {
    this.shakeMag = Math.min(26, this.shakeMag + mag);
  }

  track(points, margin = 240) {
    if (!points.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2 - 40;
    const spanX = (maxX - minX) + margin * 2;
    const spanY = (maxY - minY) + margin * 2 + 120;
    let zoom = Math.min(this.viewW / spanX, this.viewH / spanY);
    zoom = clamp(zoom, this.zoomRange[0], this.zoomRange[1]);
    this.targetZoom = zoom;
    this.targetX = cx;
    this.targetY = cy;
  }

  update() {
    this.x = lerp(this.x, this.targetX, 0.08);
    this.y = lerp(this.y, this.targetY, 0.08);
    this.zoom = lerp(this.zoom, this.targetZoom, 0.06);
    if (this.bounds) {
      const [bx0, by0, bx1, by1] = this.bounds;
      const halfW = this.viewW / (2 * this.zoom);
      const halfH = this.viewH / (2 * this.zoom);
      if (bx1 - bx0 > halfW * 2) this.x = clamp(this.x, bx0 + halfW, bx1 - halfW);
      else this.x = (bx0 + bx1) / 2;
      if (by1 - by0 > halfH * 2) this.y = clamp(this.y, by0 + halfH, by1 - halfH);
      else this.y = (by0 + by1) / 2;
    }
    this.shakeMag *= this.shakeDecay;
    if (this.shakeMag < 0.15) this.shakeMag = 0;
    this.shakeX = (Math.random() * 2 - 1) * this.shakeMag;
    this.shakeY = (Math.random() * 2 - 1) * this.shakeMag;
  }

  apply(ctx) {
    ctx.translate(this.viewW / 2, this.viewH / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x + this.shakeX, -this.y + this.shakeY);
  }

  worldToScreen(x, y) {
    return {
      x: (x - this.x) * this.zoom + this.viewW / 2,
      y: (y - this.y) * this.zoom + this.viewH / 2
    };
  }

  screenToWorld(x, y) {
    return {
      x: (x - this.viewW / 2) / this.zoom + this.x,
      y: (y - this.viewH / 2) / this.zoom + this.y
    };
  }
}
