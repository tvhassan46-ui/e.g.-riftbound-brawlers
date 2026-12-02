import { InputState } from '../engine/input.js';

const DEFAULT_LAYOUT = {
  stick: { x: 0.12, y: 0.72, r: 0.09 },
  buttons: {
    jump: { x: 0.9, y: 0.72, r: 0.062, label: 'JUMP', color: '#3fa7ff' },
    light: { x: 0.78, y: 0.6, r: 0.058, label: 'ATK', color: '#ff5470' },
    sig: { x: 0.885, y: 0.5, r: 0.058, label: 'SIG', color: '#ffb648' },
    dodge: { x: 0.7, y: 0.76, r: 0.052, label: 'DGE', color: '#7bd88f' },
    throw: { x: 0.62, y: 0.62, r: 0.045, label: 'THR', color: '#c7a6ff' }
  }
};

export class TouchControls {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.input = new InputState();
    this.layout = this.loadLayout();
    this.stickActive = false;
    this.stickStart = { x: 0, y: 0 };
    this.stickPos = { x: 0, y: 0 };
    this.stickId = null;
    this.buttonTouches = new Map();
    this.editMode = false;
    this.dragTarget = null;
    this._listeners = [];
  }

  loadLayout() {
    try {
      const saved = localStorage.getItem('rb_touch_layout');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { stick: { ...DEFAULT_LAYOUT.stick, ...parsed.stick }, buttons: { ...DEFAULT_LAYOUT.buttons, ...parsed.buttons } };
      }
    } catch (e) { void e; }
    return JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
  }

  saveLayout() {
    try {
      localStorage.setItem('rb_touch_layout', JSON.stringify(this.layout));
    } catch (e) { void e; }
  }

  resetLayout() {
    this.layout = JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
    this.saveLayout();
  }

  px(v) { return v * this.canvas.clientWidth; }
  py(v) { return v * this.canvas.clientHeight; }
  pr(v) { return v * Math.min(this.canvas.clientWidth, this.canvas.clientHeight); }

  pointer(type, x, y, id = 0) {
    if (this.editMode) {
      this._editPointer(type, x, y);
      return;
    }
    const nx = x / this.canvas.clientWidth;
    const ny = y / this.canvas.clientHeight;

    if (type === 'down') {
      const stick = this.layout.stick;
      const dx = nx - stick.x, dy = ny - stick.y;
      if (Math.hypot(dx, dy) < stick.r * 1.6) {
        this.stickId = id;
        this.stickActive = true;
        this.stickStart = { x: stick.x, y: stick.y };
        this.stickPos = { x: nx, y: ny };
        return;
      }
      for (const [name, b] of Object.entries(this.layout.buttons)) {
        if (Math.hypot(nx - b.x, ny - b.y) < b.r * 1.35) {
          this.buttonTouches.set(id, name);
          this.input.set(name, true);
          return;
        }
      }
    } else if (type === 'move') {
      if (this.stickId === id && this.stickActive) {
        this.stickPos = { x: nx, y: ny };
      }
    } else if (type === 'up') {
      if (this.stickId === id) {
        this.stickId = null;
        this.stickActive = false;
      }
      const btn = this.buttonTouches.get(id);
      if (btn) {
        this.input.set(btn, false);
        this.buttonTouches.delete(id);
      }
    }
  }

  _editPointer(type, x, y) {
    const nx = x / this.canvas.clientWidth;
    const ny = y / this.canvas.clientHeight;
    if (type === 'down') {
      for (const b of Object.values(this.layout.buttons)) {
        if (Math.hypot(nx - b.x, ny - b.y) < b.r * 1.5) {
          this.dragTarget = { kind: 'button', b, ox: nx - b.x, oy: ny - b.y };
          return;
        }
      }
      const s = this.layout.stick;
      if (Math.hypot(nx - s.x, ny - s.y) < s.r * 1.5) {
        this.dragTarget = { kind: 'stick', b: s, ox: nx - s.x, oy: ny - s.y };
      }
    } else if (type === 'move' && this.dragTarget) {
      this.dragTarget.b.x = Math.max(0.05, Math.min(0.95, nx - this.dragTarget.ox));
      this.dragTarget.b.y = Math.max(0.1, Math.min(0.95, ny - this.dragTarget.oy));
    } else if (type === 'up') {
      if (this.dragTarget) this.saveLayout();
      this.dragTarget = null;
    }
  }

  update() {
    if (this.editMode) return;
    if (this.stickActive) {
      const dx = this.stickPos.x - this.stickStart.x;
      const dy = this.stickPos.y - this.stickStart.y;
      const dead = 0.22;
      this.input.set('left', dx < -dead);
      this.input.set('right', dx > dead);
      this.input.set('down', dy > dead);
      if (dy < -dead * 1.6) {
        if (!this._jumpLatch) {
          this.input.pressed.up = true;
          this._jumpLatch = true;
        }
        this.input.set('up', true);
      } else {
        this._jumpLatch = false;
      }
    } else {
      this._jumpLatch = false;
      this.input.set('left', false);
      this.input.set('right', false);
      this.input.set('up', false);
      this.input.set('down', false);
    }
  }

  render(ctx) {
    if (this.editMode) {
      this._renderEdit(ctx);
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.55;

    const s = this.layout.stick;
    const sx = this.px(s.x), sy = this.py(s.y), sr = this.pr(s.r);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.stroke();
    const kx = this.stickActive ? this.px(this.stickPos.x) : sx;
    const ky = this.stickActive ? this.py(this.stickPos.y) : sy;
    const clampD = sr * 0.55;
    const ddx = kx - sx, ddy = ky - sy;
    const dd = Math.hypot(ddx, ddy);
    const fx = dd > clampD ? sx + (ddx / dd) * clampD : kx;
    const fy = dd > clampD ? sy + (ddy / dd) * clampD : ky;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(fx, fy, sr * 0.45, 0, Math.PI * 2);
    ctx.fill();

    for (const [name, b] of Object.entries(this.layout.buttons)) {
      const bx = this.px(b.x), by = this.py(b.y), br = this.pr(b.r);
      const active = [...this.buttonTouches.values()].includes(name);
      ctx.globalAlpha = active ? 0.85 : 0.5;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = `bold ${Math.round(br * 0.42)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, bx, by);
    }
    ctx.restore();
  }

  _renderEdit(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    const s = this.layout.stick;
    ctx.strokeStyle = '#ffd76a';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.px(s.x), this.py(s.y), this.pr(s.r), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const b of Object.values(this.layout.buttons)) {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(this.px(b.x), this.py(b.y), this.pr(b.r), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(this.pr(b.r) * 0.42)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, this.px(b.x), this.py(b.y));
    }
    ctx.restore();
  }

  attach(target) {
    const pos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const down = (e) => {
      const p = pos(e);
      this.pointer('down', p.x, p.y, e.pointerId);
    };
    const move = (e) => {
      const p = pos(e);
      this.pointer('move', p.x, p.y, e.pointerId);
    };
    const up = (e) => {
      const p = pos(e);
      this.pointer('up', p.x, p.y, e.pointerId);
    };
    target.addEventListener('pointerdown', down);
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
    this._listeners.push([target, down, move, up]);
  }

  destroy() {
    for (const [t, d, m, u] of this._listeners) {
      t.removeEventListener('pointerdown', d);
      t.removeEventListener('pointermove', m);
      t.removeEventListener('pointerup', u);
      t.removeEventListener('pointercancel', u);
    }
    this._listeners = [];
  }
}

export { DEFAULT_LAYOUT };
