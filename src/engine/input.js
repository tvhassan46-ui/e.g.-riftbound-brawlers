import { DEFAULT_KEYMAPS, GAMEPAD_MAP, INPUT_ACTIONS } from '../game/constants.js';

export class InputState {
  constructor() {
    this.held = {};
    this.pressed = {};
    this.released = {};
    for (const a of INPUT_ACTIONS) {
      this.held[a] = false;
      this.pressed[a] = false;
      this.released[a] = false;
    }
    this.axisX = 0;
  }

  beginFrame() {
    for (const a of INPUT_ACTIONS) {
      this.pressed[a] = false;
      this.released[a] = false;
    }
  }

  set(action, down) {
    if (down && !this.held[action]) this.pressed[action] = true;
    if (!down && this.held[action]) this.released[action] = true;
    this.held[action] = down;
    this.axisX = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
  }

  consume(action) {
    if (this.pressed[action]) {
      this.pressed[action] = false;
      return true;
    }
    return false;
  }

  snapshot() {
    const out = {};
    for (const a of INPUT_ACTIONS) out[a] = this.held[a] ? 1 : 0;
    return out;
  }

  applySnapshot(snap) {
    for (const a of INPUT_ACTIONS) this.set(a, !!snap[a]);
  }
}

export class KeyboardSource {
  constructor(playerIndex = 0) {
    this.state = new InputState();
    this.keymap = DEFAULT_KEYMAPS[playerIndex] || DEFAULT_KEYMAPS[0];
    this._codeToAction = new Map();
    for (const [action, codes] of Object.entries(this.keymap)) {
      for (const c of codes) this._codeToAction.set(c, action);
    }
    this.enabled = true;
  }

  remap(keymap) {
    this.keymap = keymap;
    this._codeToAction.clear();
    for (const [action, codes] of Object.entries(keymap)) {
      for (const c of codes) this._codeToAction.set(c, action);
    }
  }

  handle(code, down) {
    const action = this._codeToAction.get(code);
    if (action) {
      this.state.set(action, down);
      return true;
    }
    return false;
  }

  poll() {
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      let padIndex = 0;
      for (const pad of pads) {
        if (!pad) continue;
        if (padIndex !== this.gamepadIndex) { padIndex++; continue; }
        for (const [btn, action] of Object.entries(GAMEPAD_MAP)) {
          if (pad.buttons[btn] && pad.buttons[btn].pressed) this.state.set(action, true);
        }
        const ax = pad.axes[0] || 0;
        if (ax < -0.4) this.state.set('left', true);
        if (ax > 0.4) this.state.set('right', true);
        if (pad.axes[1] < -0.6) this.state.set('up', true);
        if (pad.axes[1] > 0.6) this.state.set('down', true);
        break;
      }
    }
    return this.state;
  }
}

export class RemoteInputSource {
  constructor() {
    this.state = new InputState();
  }

  apply(snapshot) { this.state.applySnapshot(snapshot); }

  poll() { return this.state; }
}

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keyboardSources = [new KeyboardSource(0), new KeyboardSource(1)];
    this.touch = null;
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      for (const src of this.keyboardSources) {
        if (src.handle(e.code, true)) { e.preventDefault(); break; }
      }
    };
    this._onKeyUp = (e) => {
      for (const src of this.keyboardSources) {
        if (src.handle(e.code, false)) { e.preventDefault(); break; }
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  setTouchLayer(touch) {
    this.touch = touch;
  }

  attachPlayer(index, source) {
    this['player' + index] = source;
  }

  pollPlayer(index) {
    const src = this['player' + index];
    return src ? src.poll() : null;
  }

  beginFrame() {
    for (const src of this.keyboardSources) src.state.beginFrame();
    if (this.touch) this.touch.input.beginFrame();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}

export function makePlayerInput(inputManager, playerIndex, useTouch) {
  if (useTouch && playerIndex === 0 && inputManager.touch) {
    return inputManager.touch.input;
  }
  return inputManager.pollPlayer(playerIndex);
}
