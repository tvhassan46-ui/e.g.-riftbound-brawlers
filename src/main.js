import { GameLoop } from './engine/loop.js';
import { InputManager } from './engine/input.js';
import { audio } from './engine/audio.js';
import { UIContext } from './ui/widgets.js';
import { TouchControls } from './ui/touch.js';
import { ScreenManager, TitleScreen } from './ui/screens.js';

class HybridInput {
  constructor(a, b) {
    this.a = a;
    this.b = b;
  }

  beginFrame() {
    this.a.beginFrame();
    if (this.b) this.b.beginFrame();
  }

  get held() {
    const out = {};
    const bh = this.b ? this.b.held : {};
    for (const k of Object.keys(this.a.held)) out[k] = this.a.held[k] || !!bh[k];
    return out;
  }

  get pressed() {
    const out = {};
    const bp = this.b ? this.b.pressed : {};
    for (const k of Object.keys(this.a.pressed)) out[k] = this.a.pressed[k] || !!bp[k];
    return out;
  }

  get released() {
    const out = {};
    const br = this.b ? this.b.released : {};
    for (const k of Object.keys(this.a.released)) out[k] = this.a.released[k] || !!br[k];
    return out;
  }

  set(action, down) {
    this.a.set(action, down);
  }
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewW = canvas.width;
    this.viewH = canvas.height;

    this.settings = this.loadSettings();
    audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);

    this.inputManager = new InputManager(canvas);
    this.touch = new TouchControls(canvas, this.settings);
    this.touch.attach(canvas);
    this.touchEnabled = false;

    this.ui = new UIContext(canvas);
    this.screens = new ScreenManager(this);
    this.screens.push(new TitleScreen());

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );

    this._pointerHandlers();
    this._keyboardNav();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._resize(), 120));

    const unlock = () => {
      audio.unlock();
      audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);
      if (audio.currentTrack && !audio._musicTimer) {
        audio.playMusic(audio.currentTrack, 100);
      }
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  loadSettings() {
    const defaults = { musicVol: 0.6, sfxVol: 0.8, showFps: false };
    try {
      const saved = JSON.parse(localStorage.getItem('rb_settings') || '{}');
      return { ...defaults, ...saved };
    } catch (e) {
      void e;
      return defaults;
    }
  }

  saveSettings() {
    try {
      localStorage.setItem('rb_settings', JSON.stringify(this.settings));
    } catch (e) {
      void e;
    }
  }

  defaultServerUrl() {
    if (typeof location !== 'undefined' && location.hostname) {
      return `ws://${location.hostname}:8787`;
    }
    return 'ws://localhost:8787';
  }

  getPlayerInput(playerIndex) {
    if (playerIndex === 0) {
      return new HybridInput(this.inputManager.keyboardSources[0].state, this.touchEnabled ? this.touch.input : null);
    }
    return this.inputManager.keyboardSources[playerIndex].state;
  }

  notifyBattleStart() {
    this.touchEnabled = true;
  }

  notifyBattleEnd() {
    this.touchEnabled = false;
    for (const src of this.inputManager.keyboardSources) {
      for (const a of Object.keys(src.state.held)) src.state.set(a, false);
    }
  }

  _pointerHandlers() {
    const pos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (this.viewW / r.width),
        y: (e.clientY - r.top) * (this.viewH / r.height)
      };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      this.ui.pointer('down', p.x, p.y);
      if (!this.touchEnabled || this.touch.editMode) this.touch.pointer('down', p.x, p.y);
      e.preventDefault();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const p = pos(e);
      this.ui.pointer('move', p.x, p.y);
      if (!this.touchEnabled || this.touch.editMode) this.touch.pointer('move', p.x, p.y);
    });
    this.canvas.addEventListener('pointerup', (e) => {
      const p = pos(e);
      this.ui.pointer('up', p.x, p.y);
      if (!this.touchEnabled || this.touch.editMode) this.touch.pointer('up', p.x, p.y);
    });
    this.canvas.addEventListener('pointercancel', (e) => {
      this.ui.pointer('up', 0, 0);
      this.touch.pointer('up', 0, 0);
    });
  }

  _keyboardNav() {
    window.addEventListener('keydown', (e) => {
      this.screens.key(e.code);
      this.ui.key(e.code);
    });
  }

  _resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.viewW = this.canvas.width;
    this.viewH = this.canvas.height;
    this.dpr = dpr;
  }

  update(dt) {
    this.touch.update();
    this.screens.update(dt);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr / Math.min(2, window.devicePixelRatio || 1), this.dpr / Math.min(2, window.devicePixelRatio || 1));
    ctx.restore();
    ctx.save();
    ctx.scale(1, 1);
    const logicalW = this.viewW;
    const logicalH = this.viewH;
    ctx.clearRect(0, 0, logicalW, logicalH);

    this.screens.render(ctx, logicalW, logicalH, this.ui);

    if (this.touchEnabled || this.touch.editMode) {
      this.touch.render(ctx);
    }

    const portrait = logicalH > logicalW;
    if (portrait && 'ontouchstart' in window) {
      ctx.fillStyle = 'rgba(8,10,20,0.9)';
      ctx.fillRect(0, 0, logicalW, logicalH);
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 28px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Rotate your device', logicalW / 2, logicalH / 2 - 10);
      ctx.font = '16px system-ui';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('landscape for the full arena', logicalW / 2, logicalH / 2 + 24);
    }
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
if (canvas) {
  const game = new Game(canvas);
  game.loop.start();
  window.__game = game;
}
