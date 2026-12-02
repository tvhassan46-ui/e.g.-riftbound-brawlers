import { DT, FPS } from '../game/constants.js';

export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.accumulator = 0;
    this.lastTime = 0;
    this.running = false;
    this.frame = 0;
    this.fps = FPS;
    this._fpsFrames = 0;
    this._fpsTime = 0;
    this._raf = null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(tick);
      let elapsed = (now - this.lastTime) / 1000;
      this.lastTime = now;
      if (elapsed > 0.25) elapsed = 0.25;
      this.accumulator += elapsed;
      let steps = 0;
      while (this.accumulator >= DT && steps < 5) {
        this.update(DT);
        this.accumulator -= DT;
        this.frame++;
        steps++;
      }
      this._fpsFrames++;
      this._fpsTime += elapsed;
      if (this._fpsTime >= 1) {
        this.fps = Math.round(this._fpsFrames / this._fpsTime);
        this._fpsFrames = 0;
        this._fpsTime = 0;
      }
      this.render(this.accumulator / DT);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }
}
