import { audio } from '../engine/audio.js';

export class UIContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.widgets = [];
    this.hot = null;
    this.pointerDown = false;
    this.downWidget = null;
    this.pointer = { x: 0, y: 0 };
    this.clicks = [];
  }

  begin() {
    this.widgets = [];
  }

  register(w) {
    this.widgets.push(w);
    return w;
  }

  hitTest(w, x, y) {
    return x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h;
  }

  pointer(type, x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    if (type === 'down') {
      this.pointerDown = true;
      for (const w of this.widgets) {
        if (!w.disabled && this.hitTest(w, x, y)) {
          this.downWidget = w;
          if (w.onDrag) w.onDrag(x, y, 'start');
          break;
        }
      }
    } else if (type === 'move') {
      if (this.pointerDown && this.downWidget && this.downWidget.onDrag) {
        this.downWidget.onDrag(x, y, 'move');
      }
    } else if (type === 'up') {
      if (this.downWidget) {
        if (this.downWidget.onDrag) this.downWidget.onDrag(x, y, 'end');
        if (this.hitTest(this.downWidget, x, y) && this.downWidget.onClick) {
          audio.play('uiSelect');
          this.downWidget.onClick();
        }
        this.downWidget = null;
      }
      this.pointerDown = false;
    }
  }

  key(code) {
    if (code === 'Enter' || code === 'NumpadEnter') {
      const first = this.widgets.find((w) => w.autoFocus && w.onClick);
      if (first) {
        audio.play('uiSelect');
        first.onClick();
      }
    }
  }

  button(ctx, opts) {
    const w = this.register({ type: 'button', autoFocus: true, ...opts });
    const hovered = this.hitTest(w, this.pointer.x, this.pointer.y);
    const pressed = this.downWidget === w;
    ctx.save();
    const base = opts.color || '#2a3450';
    ctx.fillStyle = pressed ? shade(base, -18) : hovered ? shade(base, 14) : base;
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, w.h, 10);
    ctx.fill();
    if (opts.selected) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = opts.disabled ? 'rgba(255,255,255,0.3)' : '#eef2fa';
    ctx.font = `bold ${opts.fontSize || Math.min(20, w.h * 0.42)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, w.x + w.w / 2, w.y + w.h / 2 + 1);
    if (opts.sub) {
      ctx.font = `${Math.max(10, (opts.fontSize || 18) * 0.55)}px system-ui`;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText(opts.sub, w.x + w.w / 2, w.y + w.h / 2 + (opts.fontSize || 18) * 0.55);
    }
    ctx.restore();
    return w;
  }

  slider(ctx, opts) {
    const w = this.register({
      type: 'slider',
      onDrag: (x) => {
        const v = Math.max(0, Math.min(1, (x - w.x) / w.w));
        opts.onChange(v);
      },
      ...opts
    });
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(w.x, w.y + w.h / 2 - 4, w.w, 8, 4);
    ctx.fill();
    const val = (opts.value - (opts.min || 0)) / ((opts.max || 1) - (opts.min || 0));
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.roundRect(w.x, w.y + w.h / 2 - 4, w.w * val, 8, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w.x + w.w * val, w.y + w.h / 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.fillStyle = '#eef2fa';
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, w.x, w.y - 12);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(opts.value * 100)}%`, w.x + w.w, w.y - 12);
    ctx.restore();
    return w;
  }

  panel(ctx, x, y, w, h, fill = 'rgba(12,16,28,0.82)') {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  label(ctx, text, x, y, opts = {}) {
    ctx.save();
    ctx.font = `${opts.weight || 'bold'} ${opts.size || 16}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = opts.color || '#eef2fa';
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = opts.baseline || 'middle';
    if (opts.shadow) {
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 4;
      ctx.strokeText(text, x, y);
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  card(ctx, opts) {
    const w = this.register({ type: 'card', autoFocus: true, ...opts });
    const hovered = this.hitTest(w, this.pointer.x, this.pointer.y);
    ctx.save();
    ctx.fillStyle = hovered ? 'rgba(50,62,96,0.95)' : 'rgba(28,36,58,0.92)';
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, w.h, 12);
    ctx.fill();
    ctx.strokeStyle = opts.selected ? '#ffd76a' : hovered ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = opts.selected ? 3 : 1.5;
    ctx.stroke();
    if (opts.onDraw) opts.onDraw(ctx, w, hovered);
    ctx.restore();
    return w;
  }
}

function shade(hex, amt) {
  const m = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return hex;
  const c = [1, 2, 3].map((i) => Math.max(0, Math.min(255, parseInt(m[i], 16) + amt)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawTitleLogo(ctx, cx, y, scale = 1, time = 0) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  const grad = ctx.createLinearGradient(0, -40, 0, 40);
  grad.addColorStop(0, '#ffd76a');
  grad.addColorStop(0.5, '#ff9d45');
  grad.addColorStop(1, '#ff5470');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 8;
  const wobble = Math.sin(time * 0.03) * 0.015;
  ctx.save();
  ctx.rotate(wobble);
  ctx.strokeText('RIFTBOUND', 0, 0);
  ctx.fillText('RIFTBOUND', 0, 0);
  ctx.restore();
  ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif';
  ctx.strokeText('BRAWLERS', 0, 44);
  ctx.fillText('BRAWLERS', 0, 44);
  ctx.restore();
}
