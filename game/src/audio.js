// audio.js — every sound is synthesized with WebAudio: no audio files.
// Short blips for planting, watering, harvesting and coins, plus a
// gentle pentatonic music loop from one oscillator. M toggles mute.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    musicTimer: null,
    musicStep: 0,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, duration, type, volume, when = 0) {
      if (this.muted || !this.ctx) return;
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    },
    plant() { this.ensure(); this.tone(320, 0.12, 'triangle', 0.18); this.tone(480, 0.1, 'triangle', 0.12, 0.05); },
    water() {
      this.ensure();
      this.tone(900, 0.08, 'sine', 0.08);
      this.tone(700, 0.08, 'sine', 0.08, 0.07);
      this.tone(500, 0.1, 'sine', 0.08, 0.14);
    },
    harvest() { this.ensure(); this.tone(660, 0.1, 'triangle', 0.2); this.tone(880, 0.16, 'triangle', 0.2, 0.07); },
    coin() { this.ensure(); this.tone(1320, 0.09, 'sine', 0.14); this.tone(1760, 0.14, 'sine', 0.12, 0.06); },
    error() { this.ensure(); this.tone(160, 0.15, 'square', 0.1); },
    crow() { this.ensure(); this.tone(420, 0.09, 'sawtooth', 0.1); this.tone(380, 0.09, 'sawtooth', 0.1, 0.1); },
    shoo() { this.ensure(); this.tone(980, 0.08, 'square', 0.1); this.tone(1240, 0.12, 'square', 0.1, 0.07); },
    endDay() {
      this.ensure();
      [523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.14, i * 0.09));
    },
    // A slow pentatonic walk: C D E G A, one soft note every 0.45 s.
    startMusic() {
      this.ensure();
      if (this.musicTimer || !this.ctx) return;
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx) return;
        const f = notes[this.musicStep % notes.length];
        this.tone(f, 0.4, 'sine', 0.05);
        this.musicStep++;
      }, 450);
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
  return audio;
}
