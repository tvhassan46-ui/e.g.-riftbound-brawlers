export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.enabled = true;
    this.musicOn = true;
    this.sfxOn = true;
    this.currentTrack = null;
    this._musicTimer = null;
    this._step = 0;
    this._unlocked = false;
  }

  unlock() {
    if (this._unlocked) return;
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.5;
    this.musicGain.connect(this.master);
    this._unlocked = true;
  }

  setVolumes(musicVol, sfxVol) {
    if (this.musicGain) this.musicGain.gain.value = musicVol * 0.6;
    if (this.sfxGain) this.sfxGain.gain.value = sfxVol;
  }

  _tone(opts) {
    if (!this._unlocked || !this.enabled) return;
    const { freq = 440, dur = 0.15, type = 'sine', gain = 0.3, attack = 0.005, decay, dest, slideTo, when = 0 } = opts;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (decay || dur));
    osc.connect(g).connect(dest || this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(opts = {}) {
    if (!this._unlocked || !this.enabled) return;
    const { dur = 0.2, gain = 0.3, filterFreq = 2000, filterType = 'bandpass', q = 1, slideTo, when = 0, dest } = opts;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(dest || this.sfxGain);
    src.start(t0);
  }

  play(name, opts = {}) {
    if (!this._unlocked || !this.enabled || !this.sfxOn) return;
    const p = opts.pitch || 1;
    switch (name) {
      case 'swing':
        this._noise({ dur: 0.14, gain: 0.22, filterFreq: 2400 * p, slideTo: 700, filterType: 'bandpass', q: 2.2 });
        break;
      case 'swingHeavy':
        this._noise({ dur: 0.24, gain: 0.3, filterFreq: 1400 * p, slideTo: 300, filterType: 'bandpass', q: 1.6 });
        this._tone({ freq: 130 * p, slideTo: 60, dur: 0.22, type: 'triangle', gain: 0.14 });
        break;
      case 'hit':
        this._noise({ dur: 0.1, gain: 0.4, filterFreq: 900 * p, filterType: 'lowpass' });
        this._tone({ freq: 220 * p, slideTo: 70, dur: 0.14, type: 'square', gain: 0.24 });
        break;
      case 'hitHeavy':
        this._noise({ dur: 0.2, gain: 0.5, filterFreq: 600, filterType: 'lowpass' });
        this._tone({ freq: 150, slideTo: 40, dur: 0.3, type: 'sawtooth', gain: 0.3 });
        this._tone({ freq: 75, dur: 0.32, type: 'sine', gain: 0.4, slideTo: 30 });
        break;
      case 'jump':
        this._tone({ freq: 260 * p, slideTo: 520 * p, dur: 0.16, type: 'triangle', gain: 0.2 });
        break;
      case 'doubleJump':
        this._tone({ freq: 340 * p, slideTo: 700 * p, dur: 0.18, type: 'triangle', gain: 0.2 });
        this._noise({ dur: 0.1, gain: 0.08, filterFreq: 3000 });
        break;
      case 'land':
        this._noise({ dur: 0.09, gain: 0.16, filterFreq: 500, filterType: 'lowpass' });
        break;
      case 'dodge':
        this._noise({ dur: 0.16, gain: 0.14, filterFreq: 3800, slideTo: 1200, q: 3 });
        break;
      case 'throw':
        this._noise({ dur: 0.2, gain: 0.2, filterFreq: 1800, slideTo: 500, q: 1.5 });
        this._tone({ freq: 480, slideTo: 200, dur: 0.18, type: 'triangle', gain: 0.12 });
        break;
      case 'pickup':
        this._tone({ freq: 440, dur: 0.08, type: 'square', gain: 0.14 });
        this._tone({ freq: 660, dur: 0.12, type: 'square', gain: 0.14, when: 0.07 });
        break;
      case 'shot':
        this._tone({ freq: 900 * p, slideTo: 220, dur: 0.22, type: 'sawtooth', gain: 0.2 });
        this._noise({ dur: 0.12, gain: 0.18, filterFreq: 2400, slideTo: 600 });
        break;
      case 'cannon':
        this._tone({ freq: 110, slideTo: 35, dur: 0.4, type: 'sawtooth', gain: 0.4 });
        this._noise({ dur: 0.35, gain: 0.4, filterFreq: 800, slideTo: 200, filterType: 'lowpass' });
        break;
      case 'ko':
        this._tone({ freq: 600, slideTo: 60, dur: 0.7, type: 'sawtooth', gain: 0.3 });
        this._noise({ dur: 0.6, gain: 0.4, filterFreq: 1600, slideTo: 100, filterType: 'lowpass' });
        this._tone({ freq: 90, slideTo: 28, dur: 0.8, type: 'sine', gain: 0.42 });
        break;
      case 'respawn':
        this._tone({ freq: 330, dur: 0.1, type: 'sine', gain: 0.16 });
        this._tone({ freq: 495, dur: 0.1, type: 'sine', gain: 0.16, when: 0.09 });
        this._tone({ freq: 660, dur: 0.16, type: 'sine', gain: 0.18, when: 0.18 });
        break;
      case 'uiMove':
        this._tone({ freq: 520, dur: 0.05, type: 'square', gain: 0.07 });
        break;
      case 'uiSelect':
        this._tone({ freq: 520, dur: 0.07, type: 'square', gain: 0.1 });
        this._tone({ freq: 780, dur: 0.12, type: 'square', gain: 0.1, when: 0.06 });
        break;
      case 'countdown':
        this._tone({ freq: 440, dur: 0.18, type: 'square', gain: 0.18 });
        break;
      case 'go':
        this._tone({ freq: 660, dur: 0.3, type: 'square', gain: 0.2 });
        this._tone({ freq: 880, dur: 0.4, type: 'square', gain: 0.18, when: 0.12 });
        break;
      case 'victory':
        [523, 659, 784, 1047].forEach((f, i) => this._tone({ freq: f, dur: 0.3, type: 'triangle', gain: 0.2, when: i * 0.13 }));
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this._tone({ freq: f, dur: 0.34, type: 'triangle', gain: 0.18, when: i * 0.16 }));
        break;
      case 'stock':
        this._tone({ freq: 392, slideTo: 196, dur: 0.4, type: 'square', gain: 0.16 });
        break;
      case 'equip':
        this._noise({ dur: 0.08, gain: 0.14, filterFreq: 2600 });
        this._tone({ freq: 300, slideTo: 560, dur: 0.1, type: 'square', gain: 0.1 });
        break;
      default:
        break;
    }
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
    this.currentTrack = null;
  }

  playMusic(trackName, bpm = 112) {
    if (!this._unlocked || !this.enabled) {
      this.currentTrack = trackName;
      return;
    }
    if (this.currentTrack === trackName && this._musicTimer) return;
    this.stopMusic();
    this.currentTrack = trackName;
    const track = MUSIC_TRACKS[trackName] || MUSIC_TRACKS.battle;
    if (!this.musicOn) return;
    const stepDur = (60 / bpm) / 4;
    this._step = 0;
    this._musicTimer = setInterval(() => {
      if (!this._unlocked || !this.musicOn) return;
      const s = this._step;
      const bass = track.bass[s % track.bass.length];
      if (bass) this._tone({ freq: bass, dur: stepDur * 1.8, type: 'triangle', gain: 0.16, dest: this.musicGain });
      const lead = track.lead[s % track.lead.length];
      if (lead) this._tone({ freq: lead, dur: stepDur * 1.1, type: 'square', gain: 0.055, dest: this.musicGain });
      if (s % 8 === 0 || s % 16 === 6) this._noise({ dur: 0.14, gain: 0.1, filterFreq: 160, filterType: 'lowpass', dest: this.musicGain });
      if (s % 8 === 4) this._noise({ dur: 0.07, gain: 0.06, filterFreq: 6000, filterType: 'highpass', dest: this.musicGain });
      this._step = (s + 1) % (track.lead.length * Math.ceil(track.lead.length / 32));
    }, stepDur * 1000);
  }
}

const N = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const MUSIC_TRACKS = {
  menu: {
    bass: [N(45), 0, N(45), 0, N(48), 0, N(43), 0, N(45), 0, N(45), 0, N(50), 0, N(48), 0],
    lead: [N(72), 0, N(76), 0, N(79), 0, N(76), 0, N(74), 0, N(77), 0, N(81), 0, N(77), 0, N(72), 0, N(76), 0, N(79), 0, N(84), 0, N(83), 0, N(79), 0, N(76), 0, N(72), 0]
  },
  battle: {
    bass: [N(40), 0, N(40), N(47), 0, N(40), 0, N(45), N(38), 0, N(38), N(45), 0, N(38), 0, N(43)],
    lead: [N(64), 0, N(67), N(69), 0, N(71), 0, N(69), N(67), 0, N(64), 0, N(62), 0, N(64), 0, N(66), 0, N(69), N(71), 0, N(73), 0, N(71), N(69), 0, N(66), 0, N(64), 0, N(62), 0]
  },
  intense: {
    bass: [N(38), N(38), 0, N(38), N(50), 0, N(38), 0, N(36), N(36), 0, N(36), N(48), 0, N(36), 0],
    lead: [N(74), 0, N(77), 0, N(80), 0, N(77), N(74), 0, N(72), 0, N(74), 0, N(77), 0, N(74), N(72), 0, N(75), 0, N(78), 0, N(75), N(72), 0, N(70), 0, N(72), 0, N(75), 0, N(72)]
  },
  calm: {
    bass: [N(41), 0, 0, 0, N(48), 0, 0, 0, N(46), 0, 0, 0, N(43), 0, 0, 0],
    lead: [N(76), 0, N(81), 0, N(83), 0, N(81), 0, N(78), 0, N(83), 0, N(86), 0, N(83), 0, N(74), 0, N(78), 0, N(81), 0, N(78), 0, N(76), 0, N(81), 0, N(85), 0, N(81), 0]
  }
};

export const audio = new AudioEngine();
