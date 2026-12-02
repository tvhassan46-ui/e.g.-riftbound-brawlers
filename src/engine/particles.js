import { RNG } from './rng.js';

export class ParticleSystem {
  constructor(max = 600) {
    this.pool = new Array(max);
    for (let i = 0; i < max; i++) {
      this.pool[i] = { alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 0, color: '#fff', type: 'spark', rot: 0, vrot: 0, grav: 0, drag: 0.98, data: null };
    }
    this.cursor = 0;
    this.trails = [];
    this.rng = new RNG(0xc0ffee);
  }

  spawn(opts) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;
    p.alive = true;
    p.x = opts.x || 0;
    p.y = opts.y || 0;
    p.vx = opts.vx || 0;
    p.vy = opts.vy || 0;
    p.maxLife = opts.life || 30;
    p.life = p.maxLife;
    p.size = opts.size || 3;
    p.color = opts.color || '#ffffff';
    p.type = opts.type || 'spark';
    p.rot = opts.rot || 0;
    p.vrot = opts.vrot || 0;
    p.grav = opts.grav !== undefined ? opts.grav : 0.12;
    p.drag = opts.drag !== undefined ? opts.drag : 0.98;
    p.data = opts.data || null;
    return p;
  }

  burst(type, x, y, opts = {}) {
    const n = opts.count || 8;
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(1, opts.speed || 4);
      this.spawn({
        x, y,
        vx: Math.cos(a) * sp + (opts.vx || 0),
        vy: Math.sin(a) * sp + (opts.vy || 0),
        life: opts.life || this.rng.int(14, 30),
        size: opts.size || this.rng.range(2, 4.5),
        color: Array.isArray(opts.color) ? this.rng.pick(opts.color) : (opts.color || '#ffd76a'),
        type, grav: opts.grav !== undefined ? opts.grav : 0.1
      });
    }
  }

  hitSpark(x, y, dir, power = 1) {
    const count = Math.min(26, 8 + Math.round(power * 9));
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(-Math.PI * 0.7, Math.PI * 0.7);
      const sp = this.rng.range(2, 6 + power * 4);
      this.spawn({
        x, y,
        vx: Math.cos(a) * sp * dir,
        vy: -Math.sin(a) * sp,
        life: this.rng.int(10, 24),
        size: this.rng.range(2, 5),
        color: this.rng.pick(['#fff6d5', '#ffd76a', '#ff9d45', '#ffffff']),
        type: 'spark',
        grav: 0.08
      });
    }
    this.spawn({ x, y, life: 9, size: 8 + power * 7, color: '#ffffff', type: 'ring', vx: 0, vy: 0, grav: 0 });
  }

  koBlast(x, y, color = '#ff5470') {
    for (let i = 0; i < 46; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(3, 13);
      this.spawn({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: this.rng.int(24, 52), size: this.rng.range(3, 8),
        color: this.rng.pick([color, '#ffffff', '#ffd76a']), type: 'spark', grav: 0.02
      });
    }
    this.spawn({ x, y, life: 30, size: 20, color, type: 'ring', vx: 0, vy: 0, grav: 0, data: { expand: 3.2 } });
    this.spawn({ x, y, life: 26, size: 14, color: '#ffffff', type: 'ring', vx: 0, vy: 0, grav: 0, data: { expand: 4.4 } });
  }

  dust(x, y, dir = 0, count = 6) {
    for (let i = 0; i < count; i++) {
      this.spawn({
        x: x + this.rng.range(-8, 8), y,
        vx: dir * this.rng.range(0.5, 2) + this.rng.range(-0.8, 0.8),
        vy: -this.rng.range(0.4, 1.6),
        life: this.rng.int(12, 26), size: this.rng.range(2.5, 5),
        color: 'rgba(220,225,235,0.55)', type: 'puff', grav: -0.01, drag: 0.94
      });
    }
  }

  addTrail(points, color, width = 5, life = 14) {
    this.trails.push({ points: points.map((p) => ({ x: p.x, y: p.y })), color, width, life, maxLife: life });
    if (this.trails.length > 24) this.trails.shift();
  }

  update() {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.grav;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.rot += p.vrot;
      p.life--;
      if (p.life <= 0) p.alive = false;
    }
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.life--;
      if (t.life <= 0) this.trails.splice(i, 1);
    }
  }

  forEachAlive(fn) {
    for (const p of this.pool) if (p.alive) fn(p);
  }

  clear() {
    for (const p of this.pool) p.alive = false;
    this.trails.length = 0;
  }
}
