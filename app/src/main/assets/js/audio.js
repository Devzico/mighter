'use strict';
/* Sound: Kenney CC0 wav effects + a small generated chiptune loop. */

const SFX_FILES = {
  coin: 'sfx/coin.wav',
  jump: 'sfx/jump.wav',
  hurt: 'sfx/hurt.wav',
  power: 'sfx/power_up.wav',
  boom: 'sfx/explosion.wav',
  tap: 'sfx/tap.wav'
};

const AudioSys = {
  ctx: null,
  buf: {},
  master: null,
  musicGain: null,
  sfxGain: null,
  muted: false,
  started: false,
  timer: null,
  step: 0,
  nextTime: 0,

  init: function () {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.0;
    this.musicGain.connect(this.master);
  },

  load: function () {
    this.init();
    if (!this.ctx) return Promise.resolve();
    const self = this;
    const jobs = Object.keys(SFX_FILES).map(function (k) {
      return fetch(SFX_FILES[k]).then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) { return self.ctx.decodeAudioData(ab); })
        .then(function (b) { self.buf[k] = b; })
        .catch(function () { });
    });
    return Promise.all(jobs);
  },

  resume: function () {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  play: function (name, rate, vol) {
    if (!this.ctx || this.muted) return;
    const b = this.buf[name];
    if (!b) return;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate || 1;
    const g = this.ctx.createGain();
    g.gain.value = vol === undefined ? 1 : vol;
    s.connect(g); g.connect(this.sfxGain);
    s.start();
  },

  setMuted: function (m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
  },

  /* --- chiptune loops: one per world, so the six worlds do not sound alike --- */
  track: null,
  setTrack: function (i) {
    this.track = TRACKS[((i | 0) % TRACKS.length + TRACKS.length) % TRACKS.length];
    this.step = 0;
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.05;
  },

  music: function (on) {
    if (!this.ctx) return;
    if (!this.track) this.track = TRACKS[0];
    if (on) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.3);
      if (!this.timer) {
        this.step = 0;
        this.nextTime = this.ctx.currentTime + 0.1;
        const self = this;
        this.timer = setInterval(function () { self._schedule(); }, 60);
      }
    } else {
      this.musicGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
    }
  },

  _schedule: function () {
    if (!this.ctx) return;
    const tr = this.track || TRACKS[0];
    while (this.nextTime < this.ctx.currentTime + 0.3) {
      this._note(this.step, this.nextTime, tr);
      this.nextTime += tr.spb;
      this.step = (this.step + 1) % 64;
    }
  },

  _tone: function (freq, t, wave, vol, len, dest) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(t); o.stop(t + len + 0.02);
  },

  _note: function (i, t, tr) {
    const ctx = this.ctx;
    const m = tr.lead[i % tr.lead.length];
    if (m) this._tone(440 * Math.pow(2, (m - 69) / 12), t, tr.leadWave, 0.15, 0.14);
    if (i % 4 === 0) {
      const b = tr.bass[((i / 4) | 0) % tr.bass.length];
      this._tone(440 * Math.pow(2, (b - 69) / 12), t, tr.bassWave, 0.28, 0.24);
    }
    if (tr.hat && i % tr.hat === tr.hat - 1) {
      const len = 0.05;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 0.07;
      s.connect(g); g.connect(this.musicGain);
      s.start(t);
    }
  }
};

/* six loops: different tempo, waveform and mode per world */
const TRACKS = [
  /* 1 الحقول - bright minor pop */
  { spb: 0.125, leadWave: 'square', bassWave: 'triangle', hat: 8,
    lead: [69, 0, 72, 0, 76, 0, 72, 0, 74, 0, 76, 0, 79, 0, 76, 0,
           69, 0, 72, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 72, 0],
    bass: [45, 45, 52, 52, 41, 41, 48, 48, 45, 45, 52, 52, 43, 43, 50, 50] },
  /* 2 الصحراء - phrygian, slower, sawtooth */
  { spb: 0.142, leadWave: 'sawtooth', bassWave: 'square', hat: 8,
    lead: [64, 0, 65, 0, 69, 0, 65, 0, 64, 0, 60, 0, 65, 0, 69, 0,
           67, 0, 65, 0, 64, 0, 60, 0, 62, 0, 64, 0, 65, 0, 67, 0],
    bass: [40, 40, 47, 47, 38, 38, 45, 45, 40, 40, 47, 47, 36, 36, 43, 43] },
  /* 3 المستنقع - blues, low and slow, triangle lead */
  { spb: 0.155, leadWave: 'triangle', bassWave: 'triangle', hat: 16,
    lead: [57, 0, 60, 0, 62, 0, 60, 0, 57, 0, 55, 0, 57, 0, 0, 0,
           57, 0, 60, 0, 64, 0, 62, 0, 60, 0, 57, 0, 55, 0, 52, 0],
    bass: [33, 33, 40, 40, 36, 36, 43, 43, 33, 33, 40, 40, 31, 31, 38, 38] },
  /* 4 القلعة - harmonic minor, tense, fast hat */
  { spb: 0.115, leadWave: 'square', bassWave: 'square', hat: 4,
    lead: [62, 0, 63, 0, 67, 0, 71, 0, 74, 0, 71, 0, 67, 0, 63, 0,
           62, 0, 65, 0, 69, 0, 74, 0, 77, 0, 74, 0, 69, 0, 65, 0],
    bass: [38, 38, 45, 45, 38, 38, 43, 43, 36, 36, 43, 43, 31, 31, 38, 38] },
  /* 5 الجبل - dorian, steady climb, triangle */
  { spb: 0.132, leadWave: 'triangle', bassWave: 'sawtooth', hat: 8,
    lead: [50, 0, 57, 0, 62, 0, 64, 0, 62, 0, 57, 0, 62, 0, 65, 0,
           67, 0, 65, 0, 62, 0, 57, 0, 60, 0, 62, 0, 64, 0, 67, 0],
    bass: [38, 38, 45, 45, 40, 40, 47, 47, 36, 36, 43, 43, 41, 41, 48, 48] },
  /* 6 السماء / القلعة الأخيرة - lydian, fast and airy */
  { spb: 0.108, leadWave: 'sawtooth', bassWave: 'triangle', hat: 4,
    lead: [72, 0, 76, 0, 79, 0, 83, 0, 86, 0, 83, 0, 79, 0, 76, 0,
           74, 0, 78, 0, 81, 0, 84, 0, 88, 0, 84, 0, 81, 0, 78, 0],
    bass: [48, 48, 55, 55, 50, 50, 57, 57, 45, 45, 52, 52, 43, 43, 50, 50] }
];
