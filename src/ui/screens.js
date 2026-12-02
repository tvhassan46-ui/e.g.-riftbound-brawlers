import { drawTitleLogo } from './widgets.js';
import { CHARACTERS } from '../game/data/characters.js';
import { STAGES } from '../game/data/stages.js';
import { WEAPONS } from '../game/data/weapons.js';
import { drawFighter } from '../render/fighter-render.js';
import { renderWorld, renderFloatingText } from '../render/scene.js';
import { renderHUD, renderCombo, renderOffscreenArrows } from '../render/hud.js';
import { Match } from '../game/match.js';
import { AIController, makeAI } from '../game/ai.js';
import { EffectRouter } from '../game/effects.js';
import { RNG, hashSeed } from '../engine/rng.js';
import { audio } from '../engine/audio.js';
import { Camera } from '../engine/camera.js';
import { ParticleSystem } from '../engine/particles.js';
import { NetClient, NetSession } from '../game/net.js';
import { clamp } from '../engine/math.js';

const SLOT_COLORS = ['#3fa7ff', '#ff5470', '#7bd88f', '#ffb648'];
const AI_LEVEL_NAMES = ['easy', 'medium', 'hard', 'insane'];

export function drawCharacterPreview(ctx, char, x, y, scale, t, weaponId) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const fake = {
    char,
    h: 78 * char.build.height,
    w: 34 * char.build.height,
    x: 0,
    y: 0,
    facing: 1,
    weapon: weaponId || char.weapons[0],
    invuln: 0,
    alive: true,
    frozen: 0,
    vx: 0,
    vy: 0,
    anim: { key: 'idle', t, facing: 1, phase: null, move: null, spin: 0 }
  };
  drawFighter(ctx, fake, null, t);
  ctx.restore();
}

export class ScreenManager {
  constructor(game) {
    this.game = game;
    this.stack = [];
  }

  push(screen, data) {
    screen.mgr = this;
    screen.game = this.game;
    screen.enter && screen.enter(data || {});
    this.stack.push(screen);
  }

  pop() {
    const s = this.stack.pop();
    s.exit && s.exit();
  }

  replace(screen, data) {
    while (this.stack.length) this.pop();
    this.push(screen, data);
  }

  get current() {
    return this.stack[this.stack.length - 1];
  }

  update(dt) {
    this.current && this.current.update && this.current.update(dt);
  }

  render(ctx, w, h) {
    this.current && this.current.render && this.current.render(ctx, w, h);
  }

  pointer(type, x, y) {
    this.current && this.current.pointer && this.current.pointer(type, x, y);
  }

  key(code) {
    this.current && this.current.key && this.current.key(code);
  }
}

let TIME = 0;

export class TitleScreen {
  enter() {
    audio.playMusic('menu', 96);
    this.rng = new RNG(777);
    this.bubbles = [];
    for (let i = 0; i < 26; i++) {
      this.bubbles.push({ x: this.rng.next(), y: this.rng.next(), s: this.rng.range(1, 3), v: this.rng.range(0.02, 0.08) });
    }
  }

  update() { void 0; }

  render(ctx, w, h, ui) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#141830');
    g.addColorStop(1, '#2a1830');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,215,106,0.5)';
    for (const b of this.bubbles) {
      b.y -= b.v * 0.016;
      if (b.y < -0.05) b.y = 1.05;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(b.x * w, b.y * h, b.s, b.s);
    }
    ctx.globalAlpha = 1;

    drawTitleLogo(ctx, w / 2, h * 0.24, Math.min(1, w / 900), TIME);

    const cx = w / 2;
    const bw = Math.min(300, w * 0.5);
    const bh = 52;
    let y = h * 0.48;
    ui.button(ctx, { x: cx - bw / 2, y, w: bw, h: bh, label: 'LOCAL BATTLE', color: '#2f4f8f', onClick: () => this.mgr.push(new SetupScreen()) });
    y += bh + 12;
    ui.button(ctx, { x: cx - bw / 2, y, w: bw, h: bh, label: 'TOURNAMENT', color: '#6a4a8f', onClick: () => this.mgr.push(new TournamentSetupScreen()) });
    y += bh + 12;
    ui.button(ctx, { x: cx - bw / 2, y, w: bw, h: bh, label: 'ONLINE', color: '#2f7f5f', onClick: () => this.mgr.push(new OnlineScreen()) });
    y += bh + 12;
    ui.button(ctx, { x: cx - bw / 2, y, w: bw, h: bh, label: 'TRAINING', color: '#5a5a7a', onClick: () => this.mgr.push(new TrainingSetupScreen()) });
    y += bh + 12;
    ui.button(ctx, { x: cx - bw / 2, y, w: bw, h: bh, label: 'SETTINGS', color: '#3a3a4a', onClick: () => this.mgr.push(new SettingsScreen()) });

    ui.label(ctx, '12 fighters · 10 weapons · 8 arenas', w / 2, h - 26, { size: 13, color: 'rgba(255,255,255,0.5)' });
  }
}

class FlowSetup {
  constructor() {
    this.mode = '1v1';
    this.p2 = 'ai';
    this.p3 = 'ai';
    this.p4 = 'ai';
    this.aiLevel = 1;
    this.stocks = 3;
    this.time = 0;
    this.picks = [];
    this.stage = null;
  }

  playerSlots() {
    if (this.mode === '1v1') return [this.p2];
    return [this.p2, this.p3, this.p4];
  }
}

export class SetupScreen {
  enter() {
    this.flow = new FlowSetup();
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.panel(ctx, w / 2 - 280, 30, 560, h - 60);
    ui.label(ctx, 'LOCAL BATTLE SETUP', w / 2, 70, { size: 26 });

    ui.label(ctx, 'MODE', w / 2, 130, { size: 15, color: '#9aa4c0' });
    const modes = [['1v1', 'Duel'], ['2v2', 'Team Battle'], ['ffa', 'Free-for-All']];
    modes.forEach(([m, label], i) => {
      ui.button(ctx, {
        x: w / 2 - 260 + i * 178, y: 150, w: 165, h: 46,
        label, selected: this.flow.mode === m,
        onClick: () => { this.flow.mode = m; this.flow.picks = []; }
      });
    });

    if (this.flow.mode !== 'ffa') {
      ui.label(ctx, 'OPPONENT', w / 2, 240, { size: 15, color: '#9aa4c0' });
      [['human', 'P2 Human'], ['ai', 'CPU']].forEach(([m, label], i) => {
        ui.button(ctx, {
          x: w / 2 - 260 + i * 178, y: 260, w: 165, h: 44,
          label, selected: this.flow.p2 === m,
          onClick: () => { this.flow.p2 = m; }
        });
      });
    } else {
      ui.label(ctx, 'PLAYERS 3 & 4', w / 2, 240, { size: 15, color: '#9aa4c0' });
      [['ai', 'CPU'], ['human', 'Human']].forEach((cfg, row) => {
        cfg.forEach(([m, label], i) => {
          ui.button(ctx, {
            x: w / 2 - 260 + i * 178, y: 255 + row * 54, w: 165, h: 44,
            label: row === 0 ? `P3: ${label}` : `P4: ${label}`,
            selected: (row === 0 ? this.flow.p3 : this.flow.p4) === m,
            onClick: () => { if (row === 0) this.flow.p3 = m; else this.flow.p4 = m; }
          });
        });
      });
    }

    ui.label(ctx, 'AI DIFFICULTY', w / 2, 390, { size: 15, color: '#9aa4c0' });
    ['easy', 'medium', 'hard', 'insane'].forEach((lvl, i) => {
      ui.button(ctx, {
        x: w / 2 - 260 + i * 132, y: 410, w: 120, h: 42,
        label: lvl.toUpperCase(), selected: this.flow.aiLevel === i,
        onClick: () => { this.flow.aiLevel = i; }
      });
    });

    ui.label(ctx, `STOCKS: ${this.flow.stocks === 0 ? '∞' : this.flow.stocks}    TIME: ${this.flow.time === 0 ? '∞' : this.flow.time + ' min'}`, w / 2, 496, { size: 16, color: '#9aa4c0' });
    [['1', 1], ['2', 2], ['3', 3], ['∞', 0]].forEach(([label, v], i) => {
      ui.button(ctx, {
        x: w / 2 - 260 + i * 90, y: 516, w: 78, h: 40, label: ` Stocks ${label}`,
        selected: this.flow.stocks === v, fontSize: 14,
        onClick: () => { this.flow.stocks = v; }
      });
    });
    [['1', 1], ['2', 2], ['3', 3], ['∞', 0]].forEach(([label, v], i) => {
      ui.button(ctx, {
        x: w / 2 + 110 + i * 38, y: 516, w: 80, h: 40, label: ` ${label}m`,
        selected: this.flow.time === v, fontSize: 14,
        onClick: () => { this.flow.time = v; }
      });
    });

    ui.button(ctx, {
      x: w / 2 - 140, y: h - 100, w: 280, h: 56, label: 'CHOOSE FIGHTERS ▸', color: '#8f5a2f',
      onClick: () => this.mgr.push(new CharSelectScreen(this.flow))
    });
    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class TrainingSetupScreen {
  enter() {
    this.flow = new FlowSetup();
    this.flow.mode = 'training';
    this.flow.stocks = 3;
    this.flow.time = 0;
    this.dummyBehavior = 'stand';
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.panel(ctx, w / 2 - 240, 40, 480, h - 80);
    ui.label(ctx, 'TRAINING MODE', w / 2, 90, { size: 26 });
    ui.label(ctx, 'Practice combos on a dummy. Infinite time.', w / 2, 130, { size: 13, color: '#9aa4c0' });

    ui.label(ctx, 'DUMMY BEHAVIOR', w / 2, 190, { size: 15, color: '#9aa4c0' });
    [['stand', 'Stand Still'], ['cpu', 'Fight Back']].forEach(([m, label], i) => {
      ui.button(ctx, {
        x: w / 2 - 210 + i * 220, y: 212, w: 200, h: 46,
        label, selected: this.dummyBehavior === m,
        onClick: () => { this.dummyBehavior = m; }
      });
    });

    ui.label(ctx, 'AI LEVEL (if fighting back)', w / 2, 300, { size: 15, color: '#9aa4c0' });
    ['easy', 'medium', 'hard', 'insane'].forEach((lvl, i) => {
      ui.button(ctx, {
        x: w / 2 - 210 + i * 108, y: 322, w: 98, h: 40,
        label: lvl.toUpperCase(), selected: this.flow.aiLevel === i, fontSize: 13,
        onClick: () => { this.flow.aiLevel = i; }
      });
    });

    ui.button(ctx, {
      x: w / 2 - 120, y: h - 160, w: 240, h: 52, label: 'PICK FIGHTERS ▸', color: '#8f5a2f',
      onClick: () => this.mgr.push(new CharSelectScreen(this.flow))
    });
    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class TournamentSetupScreen {
  enter() {
    this.flow = new FlowSetup();
    this.flow.mode = 'tournament';
    this.flow.stocks = 2;
    this.flow.time = 0;
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.panel(ctx, w / 2 - 240, 40, 480, h - 80);
    ui.label(ctx, 'TOURNAMENT', w / 2, 90, { size: 26 });
    ui.label(ctx, '8-fighter single elimination bracket. Win 3 rounds for the crown.', w / 2, 126, { size: 13, color: '#9aa4c0' });

    ui.label(ctx, 'OPPONENT DIFFICULTY', w / 2, 190, { size: 15, color: '#9aa4c0' });
    ['easy', 'medium', 'hard', 'insane'].forEach((lvl, i) => {
      ui.button(ctx, {
        x: w / 2 - 210 + i * 108, y: 212, w: 98, h: 44,
        label: lvl.toUpperCase(), selected: this.flow.aiLevel === i, fontSize: 13,
        onClick: () => { this.flow.aiLevel = i; }
      });
    });

    ui.label(ctx, 'STOCKS PER MATCH', w / 2, 300, { size: 15, color: '#9aa4c0' });
    [1, 2, 3].forEach((s, i) => {
      ui.button(ctx, {
        x: w / 2 - 160 + i * 110, y: 322, w: 100, h: 44,
        label: String(s), selected: this.flow.stocks === s,
        onClick: () => { this.flow.stocks = s; }
      });
    });

    ui.button(ctx, {
      x: w / 2 - 120, y: h - 160, w: 240, h: 52, label: 'PICK YOUR FIGHTER ▸', color: '#8f5a2f',
      onClick: () => this.mgr.push(new CharSelectScreen(this.flow, { tournament: true }))
    });
    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class CharSelectScreen {
  constructor(flow, opts = {}) {
    this.flow = flow;
    this.opts = opts;
  }

  enter() {
    this.gridIndex = 0;
    this.confirmTimer = 0;
    if (this.opts.tournament || this.flow.mode === 'training') {
      this.pickQueue = this.opts.tournament ? ['P1'] : ['P1', 'CPU'];
    } else if (this.flow.mode === '1v1') {
      this.pickQueue = this.flow.p2 === 'human' ? ['P1', 'P2'] : ['P1', 'CPU'];
    } else if (this.flow.mode === '2v2') {
      this.pickQueue = ['P1', this.flow.p2 === 'human' ? 'P2' : 'CPU', this.flow.p3 === 'human' ? 'P3' : 'CPU', this.flow.p4 === 'human' ? 'P4' : 'CPU'];
      if (this.flow.mode === '2v2') this.pickQueue = ['P1', this.flow.p2 === 'human' ? 'P2' : 'CPU', 'P3', 'CPU'];
    } else {
      const slots = ['P1'];
      for (const p of this.flow.playerSlots()) slots.push(p === 'human' ? 'P' + (slots.length + 1) : 'CPU');
      this.pickQueue = slots;
    }
    if (this.flow.mode === '2v2') {
      this.pickQueue = ['P1', this.flow.p2 === 'human' ? 'P2' : 'CPU', 'P3', 'CPU'];
    }
    this.flow.picks = [];
    this.pickIndex = 0;
    this.autoTimer = 40;
  }

  get currentPicker() {
    return this.pickQueue[this.pickIndex];
  }

  pick(charIdx) {
    this.flow.picks.push({ charIdx, picker: this.currentPicker });
    audio.play('uiSelect');
    this.pickIndex++;
    if (this.pickIndex >= this.pickQueue.length) {
      this.mgr.push(new StageSelectScreen(this.flow));
    }
  }

  update() {
    if (this.currentPicker === 'CPU') {
      this.autoTimer--;
      if (this.autoTimer <= 0) {
        this.autoTimer = 30;
        this.pick(Math.floor(Math.random() * CHARACTERS.length));
      }
    } else {
      this.autoTimer = 40;
    }
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    const pickerLabel = this.currentPicker === 'CPU' ? 'CPU choosing…' : `${this.currentPicker}: choose your fighter`;
    ui.label(ctx, pickerLabel, w / 2, 40, { size: 22, shadow: true, color: this.currentPicker === 'CPU' ? '#9aa4c0' : '#ffd76a' });

    const picksRow = this.pickQueue.map((p, i) => {
      const pick = this.flow.picks[i];
      return { label: p, char: pick ? CHARACTERS[pick.charIdx] : null, color: SLOT_COLORS[i % 4] };
    });
    picksRow.forEach((p, i) => {
      const px = w / 2 - (picksRow.length * 46) / 2 + i * 50;
      ctx.fillStyle = 'rgba(12,16,28,0.8)';
      ctx.beginPath();
      ctx.roundRect(px, 60, 42, 52, 8);
      ctx.fill();
      ctx.strokeStyle = i === this.pickIndex ? '#ffd76a' : p.color;
      ctx.lineWidth = i === this.pickIndex ? 3 : 1.5;
      ctx.stroke();
      if (p.char) {
        drawCharacterPreview(ctx, p.char, px + 21, 104, 0.42, TIME + i * 40, null);
      }
      ui.label(ctx, p.label, px + 21, 122, { size: 9, color: 'rgba(255,255,255,0.6)' });
    });

    const gridW = Math.min(620, w * 0.52);
    const cols = 4;
    const cw = gridW / cols - 8;
    const ch = 84;
    const gx = w / 2 - gridW / 2;
    const gy = 130;
    CHARACTERS.forEach((c, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      ui.card(ctx, {
        x: gx + col * (cw + 8), y: gy + row * (ch + 8), w: cw, h: ch,
        onClick: () => this.pick(i),
        onDraw: (ctx2, rect) => {
          drawCharacterPreview(ctx2, c, rect.x + rect.w / 2, rect.y + rect.h * 0.78, 0.5, TIME + i * 23, null);
          ctx2.textAlign = 'center';
          ctx2.fillStyle = '#eef2fa';
          ctx2.font = 'bold 10px system-ui';
          ctx2.fillText(c.name.split(' ')[0].toUpperCase(), rect.x + rect.w / 2, rect.y + rect.h - 6);
        }
      });
    });

    const panelX = w - Math.min(300, w * 0.34) - 16;
    const panelW = Math.min(300, w * 0.34);
    const selIdx = this.flow.picks.length ? this.flow.picks[this.flow.picks.length - 1].charIdx : 0;
    const sel = CHARACTERS[selIdx];
    ui.panel(ctx, panelX, gy, panelW, 300);
    drawCharacterPreview(ctx, sel, panelX + panelW / 2, gy + 150, 1.15, TIME, sel.weapons[0]);
    ui.label(ctx, sel.name, panelX + panelW / 2, gy + 208, { size: 17 });
    ui.label(ctx, sel.title, panelX + panelW / 2, gy + 228, { size: 11, color: '#9aa4c0' });
    ui.label(ctx, `Weapons: ${WEAPONS[sel.weapons[0]].name} + ${WEAPONS[sel.weapons[1]].name}`, panelX + panelW / 2, gy + 252, { size: 11, color: '#ffd76a' });
    const stats = [['SPD', sel.stats.speed], ['AIR', sel.stats.airSpeed], ['JMP', sel.stats.jump], ['WGT', sel.stats.weight], ['PWR', sel.stats.strength]];
    stats.forEach(([label, v], i) => {
      const sx = panelX + 20 + (i % 3) * ((panelW - 40) / 3);
      const sy = gy + 272 + Math.floor(i / 3) * 14;
      const bars = Math.max(0, Math.min(5, Math.round((v - 0.8) * 10)));
      ui.label(ctx, `${label} ${'▮'.repeat(bars)}`, sx, sy, { size: 10, align: 'left', color: '#9ad9ff' });
    });

    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
    if (this.flow.picks.length) {
      ui.button(ctx, {
        x: 20, y: h - 60, w: 120, h: 40, label: '↺ UNDO',
        onClick: () => { this.flow.picks.pop(); this.pickIndex--; }
      });
    }
  }
}

export class StageSelectScreen {
  constructor(flow) {
    this.flow = flow;
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.label(ctx, 'CHOOSE ARENA', w / 2, 40, { size: 24, shadow: true });
    const cols = 4;
    const cw = Math.min(260, (w - 80) / cols - 10);
    const chh = Math.min(180, (h - 140) / 2 - 10);
    const gx = w / 2 - (cols * (cw + 10)) / 2;
    const gy = 80;
    STAGES.forEach((s, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      ui.card(ctx, {
        x: gx + col * (cw + 10), y: gy + row * (chh + 10), w: cw, h: chh,
        onClick: () => {
          this.flow.stage = s;
          if (this.flow.mode === 'tournament') {
            this.mgr.replace(new TournamentScreen(this.flow));
          } else {
            this.mgr.replace(new BattleScreen(this.flow));
          }
        },
        onDraw: (ctx2, rect) => {
          ctx2.save();
          ctx2.beginPath();
          ctx2.rect(rect.x + 6, rect.y + 8, rect.w - 12, rect.h - 44);
          ctx2.clip();
          const g = ctx2.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
          g.addColorStop(0, s.theme.skyTop);
          g.addColorStop(1, s.theme.skyBottom);
          ctx2.fillStyle = g;
          ctx2.fillRect(rect.x + 6, rect.y + 8, rect.w - 12, rect.h - 44);
          const sx = (rect.w - 12) / 2500;
          const sy = (rect.h - 52) / 1000;
          for (const p of s.platforms) {
            ctx2.fillStyle = p.type === 'soft' ? 'rgba(255,255,255,0.65)' : s.theme.accent;
            ctx2.fillRect(rect.x + 6 + (p.x + 200) * sx, rect.y + 8 + p.y * sy * 0.9 + 20, p.w * sx, Math.max(3, p.h * sy));
          }
          ctx2.restore();
          ui.label(ctx2, s.name, rect.x + rect.w / 2, rect.y + rect.h - 26, { size: 13 });
          ui.label(ctx2, s.blurb.slice(0, 34), rect.x + rect.w / 2, rect.y + rect.h - 10, { size: 9, color: 'rgba(255,255,255,0.55)' });
        }
      });
    });
    ui.button(ctx, {
      x: w / 2 - 110, y: h - 44, w: 220, h: 36, label: '🎲 RANDOM ARENA',
      onClick: () => {
        this.flow.stage = STAGES[Math.floor(Math.random() * STAGES.length)];
        this.mgr.replace(new BattleScreen(this.flow));
      }
    });
    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class BattleScreen {
  constructor(flow) {
    this.flow = flow;
  }

  enter(data = {}) {
    const flow = this.flow;
    const stage = flow.stage || STAGES[0];
    const rng = new RNG(hashSeed(String(Date.now())));
    const fighters = [];
    const picks = flow.picks.length ? flow.picks : [{ charIdx: 0, picker: 'P1' }, { charIdx: 1, picker: 'CPU' }];

    const mkAI = (levelIdx) => {
      const aic = { level: AI_LEVEL_NAMES[clamp(levelIdx, 0, 3)] };
      return aic;
    };

    if (flow.mode === '1v1' || flow.mode === 'training') {
      fighters.push({ char: CHARACTERS[picks[0].charIdx], loadout: CHARACTERS[picks[0].charIdx].weapons, team: 0, playerIndex: 0, controlled: true });
      if (flow.mode === 'training') {
        const dChar = CHARACTERS[picks[1] ? picks[1].charIdx : 1];
        fighters.push({ char: dChar, loadout: dChar.weapons, team: 1, playerIndex: 1, controlled: false, ai: flow.dummyBehavior === 'cpu' ? AI_LEVEL_NAMES[flow.aiLevel] : 'dummy' });
      } else {
        const p2Char = CHARACTERS[picks[1].charIdx];
        fighters.push({ char: p2Char, loadout: p2Char.weapons, team: 1, playerIndex: 1, controlled: flow.p2 === 'human', ai: flow.p2 === 'human' ? null : mkAI(flow.aiLevel).level });
      }
    } else if (flow.mode === '2v2') {
      const teamOf = [0, 0, 1, 1];
      const pickChars = picks.length >= 4 ? picks : [...picks, { charIdx: 2 }, { charIdx: 3 }];
      for (let i = 0; i < 4; i++) {
        const c = CHARACTERS[pickChars[i].charIdx];
        const isHuman = i === 0 || (i === 1 && flow.p2 === 'human');
        fighters.push({ char: c, loadout: c.weapons, team: teamOf[i], playerIndex: i, controlled: isHuman, ai: isHuman ? null : (i === 1 && flow.p2 === 'human' ? null : AI_LEVEL_NAMES[flow.aiLevel]) });
      }
    } else {
      const pickChars = picks.length >= 4 ? picks : [...picks, { charIdx: 2 }, { charIdx: 3 }, { charIdx: 4 }];
      for (let i = 0; i < 4; i++) {
        const c = CHARACTERS[pickChars[i].charIdx];
        const isHuman = i === 0 || (i > 0 && picks[i] && picks[i].picker !== 'CPU' && flow.playerSlots()[i - 1] === 'human');
        fighters.push({ char: c, loadout: c.weapons, team: i, playerIndex: i, controlled: isHuman, ai: isHuman ? null : AI_LEVEL_NAMES[flow.aiLevel] });
      }
    }

    this.match = new Match({
      mode: flow.mode === 'training' ? 'training' : flow.mode,
      stocks: flow.stocks,
      timeLimit: flow.time,
      fighters
    }, stage);

    this.particles = new ParticleSystem(700);
    this.camera = new Camera(this.game.viewW, this.game.viewH);
    this.camera.bounds = stage.bounds;
    this.camera.x = stage.spawns[0].x;
    this.camera.y = stage.spawns[0].y - 100;
    this.floats = [];
    this.effects = new EffectRouter(this.match, this.particles, this.camera, this.floats);
    this.paused = false;
    this.resultShown = false;
    this.ambientTimer = 0;
    this.rng = new RNG(hashSeed(stage.id));

    this.aiControllers = new Map();
    for (const f of this.match.fighters) {
      if (f.ai) {
        const ctrl = new AIController(f, f.ai === 'dummy' ? 'dummy' : f.ai, () => this.rng.next());
        this.aiControllers.set(f.id, ctrl);
      }
    }

    this.game.notifyBattleStart(this.match);
  }

  exit() {
    this.effects && this.effects.destroy();
    this.game.notifyBattleEnd();
  }

  update(dt) {
    void dt;
    if (this.paused) return;
    TIME++;

    const inputMap = new Map();
    for (const f of this.match.fighters) {
      if (f.controlled) {
        const input = this.game.getPlayerInput(f.playerIndex);
        if (input) inputMap.set(f.id, input);
      }
    }
    for (const [id, ctrl] of this.aiControllers) {
      const f = this.match.fighters.find((ff) => ff.id === id);
      if (f) ctrl.update(this.match);
    }

    this.match.update(inputMap);

    for (const input of inputMap.values()) input.beginFrame();
    this.particles.update();
    this.effects.update();
    this.camera.track(this.match.cameraPoints());
    this.camera.update();
    this._ambient();

    if (this.match.over && !this.resultShown) {
      this.endTimer = (this.endTimer || 0) + 1;
      if (this.endTimer > 110) {
        this.resultShown = true;
        this.mgr.push(new ResultScreen(this.flow, this.match.result));
      }
    }
  }

  _ambient() {
    const theme = this.match.stage.theme;
    if (!theme.ambient || theme.ambient === 'none') return;
    this.ambientTimer--;
    if (this.ambientTimer > 0) return;
    this.ambientTimer = 4;
    const cam = this.camera;
    const x = cam.x + (this.rng.next() - 0.5) * cam.viewW / cam.zoom * 1.2;
    const topY = cam.y - cam.viewH / cam.zoom / 2;
    const colors = {
      ember: ['#ff9d45', '#ff7a45', '#ffd76a'],
      snow: ['rgba(255,255,255,0.8)'],
      leaf: ['#7bd88f', '#4a8f5f'],
      void: ['#c7a6ff', '#8f7fc7']
    };
    const p = {
      x,
      y: theme.ambient === 'ember' || theme.ambient === 'void' ? cam.y + cam.viewH / cam.zoom / 2 : topY,
      vx: this.rng.range(-0.4, 0.4),
      vy: theme.ambient === 'snow' ? this.rng.range(0.7, 1.6) : theme.ambient === 'leaf' ? this.rng.range(0.4, 1) : -this.rng.range(0.5, 1.4),
      life: 160,
      size: this.rng.range(1.5, 3.5),
      color: colors[theme.ambient][Math.floor(this.rng.next() * colors[theme.ambient].length)],
      type: 'puff',
      grav: 0,
      drag: 1
    };
    this.particles.spawn(p);
  }

  render(ctx, w, h, ui) {
    renderWorld(ctx, this.match, this.camera, this.particles, TIME, w, h);
    renderFloatingText(ctx, this.floats, this.camera);
    renderHUD(ctx, this.match, w, h, { showFps: this.game.settings.showFps, fps: this.game.loop.fps });
    renderCombo(ctx, this.match, w, h);
    renderOffscreenArrows(ctx, this.match, this.camera, w, h);
    if (this.match.over && this.match.result) {
      ui.label(ctx, this._winnerText(), w / 2, h * 0.3, { size: 44, shadow: true, color: '#ffd76a' });
    }
    ui.button(ctx, {
      x: w - 54, y: 14, w: 40, h: 40, label: '⏸', fontSize: 18,
      onClick: () => { this.paused = true; this.mgr.push(new PauseScreen(this)); }
    });
  }

  _winnerText() {
    const r = this.match.result;
    if (this.flow.mode === 'training') return 'TRAINING';
    const names = r.winners.map((f) => f.char.name.split(' ')[0]).join(' & ');
    return `${names.toUpperCase()} WINS!`;
  }

  key(code) {
    if (code === 'Escape') {
      this.paused = true;
      this.mgr.push(new PauseScreen(this));
    }
  }

  pointer() { void 0; }
}

export class PauseScreen {
  constructor(battle) {
    this.battle = battle;
  }

  render(ctx, w, h, ui) {
    ctx.fillStyle = 'rgba(6,8,16,0.72)';
    ctx.fillRect(0, 0, w, h);
    ui.label(ctx, 'PAUSED', w / 2, h * 0.28, { size: 40, shadow: true });
    const bw = 260;
    ui.button(ctx, {
      x: w / 2 - bw / 2, y: h * 0.42, w: bw, h: 52, label: 'RESUME',
      onClick: () => { this.battle.paused = false; this.mgr.pop(); }
    });
    ui.button(ctx, {
      x: w / 2 - bw / 2, y: h * 0.42 + 64, w: bw, h: 52, label: 'RESTART MATCH', color: '#2f4f8f',
      onClick: () => {
        this.battle.paused = false;
        this.mgr.pop();
        this.mgr.replace(new BattleScreen(this.flow = this.battle.flow));
      }
    });
    ui.button(ctx, {
      x: w / 2 - bw / 2, y: h * 0.42 + 128, w: bw, h: 52, label: 'QUIT TO MENU', color: '#6a2f3a',
      onClick: () => {
        this.battle.paused = false;
        this.mgr.replace(new TitleScreen());
      }
    });
  }
}

export class ResultScreen {
  constructor(flow, result) {
    this.flow = flow;
    this.result = result;
  }

  enter() {
    audio.playMusic('menu', 96);
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.label(ctx, this.flow.mode === 'tournament' ? 'ROUND COMPLETE' : 'MATCH RESULTS', w / 2, 70, { size: 34, shadow: true, color: '#ffd76a' });

    const rows = this.result.score.slice().sort((a, b) => b.kos - a.kos || a.falls - b.falls);
    ui.panel(ctx, w / 2 - 260, 110, 520, 60 + rows.length * 44);
    rows.forEach((row, i) => {
      const y = 150 + i * 44;
      ctx.fillStyle = SLOT_COLORS[row.fighter.slotIndex % 4];
      ctx.fillRect(w / 2 - 240, y - 14, 6, 30);
      ui.label(ctx, row.fighter.char.name, w / 2 - 220, y, { size: 16, align: 'left' });
      ui.label(ctx, `${row.kos} KOs`, w / 2 + 60, y, { size: 14, align: 'left', color: '#9ad9ff' });
      ui.label(ctx, `${row.falls} falls`, w / 2 + 150, y, { size: 14, align: 'left', color: '#ff9d9d' });
      if (row.fighter.team === this.result.winnerTeam) {
        ui.label(ctx, '★ WINNER', w / 2 + 225, y, { size: 13, color: '#ffd76a' });
      }
    });

    const bw = 220;
    ui.button(ctx, {
      x: w / 2 - bw - 10, y: h - 130, w: bw, h: 52, label: '↻ REMATCH', color: '#2f4f8f',
      onClick: () => this.mgr.replace(new BattleScreen(this.flow))
    });
    ui.button(ctx, {
      x: w / 2 + 10, y: h - 130, w: bw, h: 52, label: 'CHARACTER SELECT',
      onClick: () => this.mgr.replace(new CharSelectScreen(this.flow))
    });
    ui.button(ctx, {
      x: w / 2 - 130, y: h - 64, w: 260, h: 48, label: 'MAIN MENU', color: '#3a3a4a',
      onClick: () => this.mgr.replace(new TitleScreen())
    });
  }
}

export class TournamentScreen {
  constructor(flow) {
    this.flow = flow;
  }

  enter(data = {}) {
    if (data.restore) return;
    const rng = new RNG(hashSeed('tourney' + Date.now()));
    const others = CHARACTERS.map((_, i) => i).filter((i) => i !== this.flow.picks[0].charIdx);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    const entrants = [this.flow.picks[0].charIdx, ...others.slice(0, 7)];
    this.rounds = [
      [0, 1, 2, 3, 4, 5, 6, 7],
      [],
      [],
      []
    ];
    this.entrants = entrants;
    this.roundNames = ['QUARTERFINALS', 'SEMIFINALS', 'FINAL', 'CHAMPION'];
    this.currentRound = 0;
    this.currentMatch = 0;
    this.results = [];
    audio.playMusic('menu', 96);
  }

  get roundPairs() {
    const ids = this.rounds[this.currentRound];
    const pairs = [];
    for (let i = 0; i < ids.length; i += 2) pairs.push([ids[i], ids[i + 1]]);
    return pairs;
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    const champion = this.currentRound >= 3;
    ui.label(ctx, champion ? '🏆 CHAMPION!' : this.roundNames[this.currentRound], w / 2, 44, { size: 30, shadow: true, color: '#ffd76a' });

    if (champion) {
      const c = CHARACTERS[this.entrants[this.rounds[2][0]]];
      drawCharacterPreview(ctx, c, w / 2, h * 0.52, 1.6, TIME, null);
      ui.label(ctx, `${c.name} takes the crown!`, w / 2, h * 0.78, { size: 20 });
      ui.button(ctx, {
        x: w / 2 - 120, y: h - 70, w: 240, h: 50, label: 'MAIN MENU', color: '#3a3a4a',
        onClick: () => this.mgr.replace(new TitleScreen())
      });
      return;
    }

    const pairs = this.roundPairs;
    pairs.forEach((pair, i) => {
      const px = w / 2 - 160;
      const py = 90 + i * 92;
      ui.panel(ctx, px, py, 320, 80);
      [0, 1].forEach((side) => {
        const c = CHARACTERS[this.entrants[pair[side]]];
        const isPlayer = pair[side] === 0;
        drawCharacterPreview(ctx, c, px + 40 + side * 240, py + 58, 0.62, TIME + side * 30, null);
        ui.label(ctx, c.name.split(' ')[0], px + 100 + side * 120, py + 28, { size: 13 });
        if (isPlayer) ui.label(ctx, 'YOU', px + 100 + side * 120, py + 46, { size: 10, color: '#7bd88f' });
      });
      ui.label(ctx, 'VS', px + 160, py + 20, { size: 15, color: '#ff9d45' });

      const playerInMatch = pair.includes(this.flow.picks[0].charIdx) && this.currentRound === 0;
      void playerInMatch;
      ui.button(ctx, {
        x: px + 120, y: py + 56, w: 80, h: 20, label: this._pairLabel(pair), fontSize: 11, color: '#2f4f8f',
        onClick: () => this._playPlayerMatch(pair)
      });
    });

    if (this.currentRound > 0) {
      ui.label(ctx, `Advancing: ${this.rounds[this.currentRound].map((i) => CHARACTERS[this.entrants[i]].name.split(' ')[0]).join(', ')}`, w / 2, h - 60, { size: 13, color: '#9aa4c0' });
    }
    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ QUIT', onClick: () => this.mgr.replace(new TitleScreen()) });
  }

  _pairLabel(pair) {
    if (pair.includes(0) && !this.results[`${this.currentRound}-${this.roundPairs.indexOf(pair)}`]) {
      return '▶ FIGHT';
    }
    return this.results[`${this.currentRound}-${this.roundPairs.indexOf(pair)}`] ? 'DONE' : 'SIM';
  }

  _playPlayerMatch(pair) {
    const key = `${this.currentRound}-${this.roundPairs.indexOf(pair)}`;
    if (this.results[key]) return;
    const flow = { ...this.flow, mode: '1v1', picks: [{ charIdx: this.entrants[pair[0]], picker: 'P1' }, { charIdx: this.entrants[pair[1]], picker: 'CPU' }], p2: 'ai' };
    const stage = STAGES[Math.floor(Math.random() * STAGES.length)];
    this.mgr.replace(new TournamentBattleScreen(flow, stage, this, key, pair));
  }

  _resolve(key, pair, winner) {
    this.results[key] = winner;
    const winnerIdx = winner === 'player' ? pair[0] : pair[1];
    let nextRound = this.rounds[this.currentRound + 1];
    if (!nextRound) {
      nextRound = this.rounds[this.currentRound + 1] = [];
    }
    nextRound.push(winnerIdx);
    const pairs = this.roundPairs;
    if (pairs.every((p) => this.results[`${this.currentRound}-${this.roundPairs.indexOf(p)}`])) {
      this.currentRound++;
      if (this.rounds[this.currentRound] && this.rounds[this.currentRound].length === 1) {
        this.currentRound = 3;
      }
    }
  }

  _simulateRest() {
    const pairs = this.roundPairs;
    for (let i = 0; i < pairs.length; i++) {
      const key = `${this.currentRound}-${i}`;
      if (this.results[key]) continue;
      const pair = pairs[i];
      if (pair.includes(0)) continue;
      this._resolve(key, pair, Math.random() < 0.5 ? 'a' : 'b');
    }
  }

  update() {
    this._simulateRest();
  }

  pointer() { void 0; }
}

export class TournamentBattleScreen extends BattleScreen {
  constructor(flow, stage, tournament, key, pair) {
    super(flow);
    this.forcedStage = stage;
    this.tournament = tournament;
    this.resultKey = key;
    this.pair = pair;
  }

  enter(data = {}) {
    this.flow.stage = this.forcedStage;
    super.enter(data);
  }

  update(dt) {
    super.update(dt);
    if (this.match.over && this.resultShown) {
      const playerWon = this.match.result.winners.some((f) => f.playerIndex === 0);
      this.tournament._resolve(this.resultKey, this.pair, playerWon ? 'player' : 'ai');
      this.mgr.replace(this.tournament, { restore: true });
    }
  }
}

export class OnlineScreen {
  enter() {
    this.status = 'Pick a server, then host or join a room.';
    this.code = '';
    this.captureCode = false;
    this.net = null;
    this.session = null;
    this.lobby = null;
    this.error = null;
    this.serverUrl = this.game.defaultServerUrl();
  }

  exit() {
    if (this.session) this.session.destroy();
    else if (this.net) this.net.close();
  }

  async _connect() {
    this.error = null;
    this.status = 'Connecting…';
    this.net = new NetClient();
    try {
      await this.net.connect(this.serverUrl);
      this.session = new NetSession(this.net);
      this.status = 'Connected.';
      return true;
    } catch (e) {
      this.error = `Could not reach server (${this.serverUrl}). Run "npm start" to launch the matchmaking server.`;
      this.status = 'Offline.';
      return false;
    }
  }

  async _host() {
    if (!(await this._connect())) return;
    this.net.send({ t: 'create' });
    this.status = 'Room created. Share the code!';
    this.net.events.on('lobby', (msg) => { this.lobby = msg; });
    this.net.events.on('start', () => {
      const flow = new FlowSetup();
      flow.mode = '1v1';
      flow.stocks = 3;
      flow.time = 0;
      flow.picks = [{ charIdx: 0, picker: 'P1' }, { charIdx: 1, picker: 'CPU' }];
      this.mgr.replace(new OnlineBattleScreen(flow, this.session, this.lobby));
    });
  }

  async _join() {
    if (!this.code) {
      this.error = 'Enter a room code first (type it with your keyboard).';
      return;
    }
    if (!(await this._connect())) return;
    this.net.send({ t: 'join', code: this.code });
    this.status = `Joining ${this.code}…`;
    this.net.events.on('error', (msg) => { this.error = msg.msg; });
    this.net.events.on('lobby', (msg) => { this.lobby = msg; });
    this.net.events.on('start', () => {
      const flow = new FlowSetup();
      flow.mode = '1v1';
      flow.stocks = 3;
      flow.time = 0;
      flow.picks = [{ charIdx: 0, picker: 'P1' }, { charIdx: 1, picker: 'CPU' }];
      this.mgr.replace(new OnlineBattleScreen(flow, this.session, this.lobby));
    });
  }

  key(code) {
    if (this.captureCode && code && code.startsWith('Key')) {
      if (this.code.length < 5) this.code += code.slice(3);
    }
    if (code === 'Backspace') this.code = this.code.slice(0, -1);
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.panel(ctx, w / 2 - 260, 30, 520, h - 60);
    ui.label(ctx, 'ONLINE PLAY', w / 2, 70, { size: 26 });
    ui.label(ctx, this.status, w / 2, 104, { size: 13, color: '#9ad9ff' });
    if (this.error) {
      ui.label(ctx, this.error.slice(0, 70), w / 2, 128, { size: 11, color: '#ff5470' });
    }

    ui.label(ctx, 'SERVER', w / 2 - 200, 170, { size: 13, align: 'left', color: '#9aa4c0' });
    ui.button(ctx, {
      x: w / 2 - 200, y: 182, w: 400, h: 38, label: this.serverUrl, fontSize: 13, color: '#1c2438',
      onClick: () => {
        const next = prompt ? null : null;
        void next;
        this.serverUrl = this.serverUrl.includes('8787') ? this.serverUrl.replace('8787', '8087') : this.serverUrl.replace('8087', '8787');
      }
    });

    ui.button(ctx, {
      x: w / 2 - 200, y: 240, w: 190, h: 52, label: 'HOST ROOM', color: '#2f7f5f',
      onClick: () => this._host()
    });
    ui.button(ctx, {
      x: w / 2 + 10, y: 240, w: 190, h: 52, label: 'JOIN ROOM', color: '#2f4f8f',
      onClick: () => this._join()
    });

    ui.label(ctx, 'ROOM CODE (type with keyboard):', w / 2 - 200, 330, { size: 13, align: 'left', color: '#9aa4c0' });
    ui.button(ctx, {
      x: w / 2 - 200, y: 344, w: 400, h: 46, label: this.captureCode ? this.code + '▌' : (this.code || 'CLICK, THEN TYPE'), color: '#1c2438',
      onClick: () => { this.captureCode = !this.captureCode; }
    });

    if (this.lobby) {
      ui.label(ctx, `ROOM ${this.lobby.code} — ${this.lobby.players.length}/4 players`, w / 2, 430, { size: 16, color: '#ffd76a' });
      this.lobby.players.forEach((p, i) => {
        ui.label(ctx, `${p.id === this.lobby.hostId ? '👑 ' : ''}${p.name}${p.id === this.session.net.id ? ' (you)' : ''}`, w / 2 - 120, 460 + i * 26, { size: 14, align: 'left' });
      });
      if (this.session.role === 'host') {
        ui.button(ctx, {
          x: w / 2 - 100, y: h - 90, w: 200, h: 48, label: 'START MATCH ▸', color: '#8f5a2f',
          onClick: () => this.net.send({ t: 'start' })
        });
      } else {
        ui.label(ctx, 'Waiting for host to start…', w / 2, h - 66, { size: 13, color: '#9aa4c0' });
      }
    }

    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class OnlineBattleScreen extends BattleScreen {
  constructor(flow, session, lobby) {
    super(flow);
    this.session = session;
    this.lobby = lobby;
  }

  enter(data = {}) {
    super.enter(data);
    this.isHost = this.session.role === 'host';
    this.snapTimer = 0;
  }

  update(dt) {
    if (this.isHost) {
      super.update(dt);
      this.snapTimer++;
      if (this.snapTimer % 2 === 0) {
        this.session.hostBroadcastSnapshot(this.match.serialize());
      }
    } else {
      const snap = this.session.pollRemoteSnapshot();
      if (snap) {
        this.match.applySnapshot(snap);
        this.particles.update();
        this.effects.update();
        this.camera.track(this.match.cameraPoints());
        this.camera.update();
        TIME++;
      }
      const input = this.game.getPlayerInput(0);
      if (input) {
        input.beginFrame();
        this.session.hostBroadcastInput(this.match.frame, input.snapshot());
      }
    }
  }
}

export class SettingsScreen {
  enter() {
    this.settings = this.game.settings;
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    ui.panel(ctx, w / 2 - 240, 30, 480, h - 60);
    ui.label(ctx, 'SETTINGS', w / 2, 70, { size: 26 });

    ui.slider(ctx, {
      x: w / 2 - 180, y: 140, w: 360, h: 30, label: 'MUSIC VOLUME', value: this.settings.musicVol,
      onChange: (v) => {
        this.settings.musicVol = v;
        audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);
        this.game.saveSettings();
      }
    });
    ui.slider(ctx, {
      x: w / 2 - 180, y: 220, w: 360, h: 30, label: 'SFX VOLUME', value: this.settings.sfxVol,
      onChange: (v) => {
        this.settings.sfxVol = v;
        audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);
        this.game.saveSettings();
      }
    });

    ui.button(ctx, {
      x: w / 2 - 180, y: 290, w: 360, h: 46,
      label: `SHOW FPS: ${this.settings.showFps ? 'ON' : 'OFF'}`,
      onClick: () => {
        this.settings.showFps = !this.settings.showFps;
        this.game.saveSettings();
      }
    });

    ui.button(ctx, {
      x: w / 2 - 180, y: 350, w: 360, h: 46, label: 'TOUCH CONTROLS: EDIT LAYOUT', color: '#2f4f8f',
      onClick: () => {
        this.game.touch.editMode = true;
        this.mgr.push(new TouchEditScreen());
      }
    });

    ui.label(ctx, 'P1: WASD move · J attack · K signature · L dodge · I throw', w / 2, 430, { size: 12, color: '#9aa4c0' });
    ui.label(ctx, 'P2: Arrows move · , attack · . signature · / dodge · M throw', w / 2, 450, { size: 12, color: '#9aa4c0' });
    ui.label(ctx, 'Gamepad: D-pad/stick move · A attack · X signature · B dodge · Y throw', w / 2, 470, { size: 12, color: '#9aa4c0' });

    ui.button(ctx, { x: 20, y: 20, w: 90, h: 40, label: '◂ BACK', onClick: () => this.mgr.pop() });
  }
}

export class TouchEditScreen {
  enter() {
    this.game.touch.editMode = true;
  }

  exit() {
    this.game.touch.editMode = false;
    this.game.touch.saveLayout();
  }

  render(ctx, w, h, ui) {
    drawBackdrop(ctx, w, h, TIME);
    this.game.touch.render(ctx);
    ui.label(ctx, 'Drag controls to reposition. Positions are saved automatically.', w / 2, 30, { size: 14, shadow: true });
    ui.button(ctx, {
      x: w / 2 - 130, y: h - 60, w: 120, h: 42, label: 'DONE',
      onClick: () => this.mgr.pop()
    });
    ui.button(ctx, {
      x: w / 2 + 10, y: h - 60, w: 120, h: 42, label: 'RESET', color: '#6a2f3a',
      onClick: () => this.game.touch.resetLayout()
    });
  }
}

function drawBackdrop(ctx, w, h, time) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#10142a');
  g.addColorStop(1, '#241a30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = '#3fa7ff';
  ctx.lineWidth = 1;
  const off = (time * 0.4) % 48;
  for (let x = -48 + off; x < w + 48; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = -48 + off; y < h + 48; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export { makeAI };
