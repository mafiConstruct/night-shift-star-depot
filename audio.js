// Generative WebAudio: night-seeded pad loop + arpeggio, plus SFX. No assets.
export class DepotAudio {
  constructor() { this.ctx = null; this.muted = false; this.timer = null; }
  ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
  startMusic(seed) {
    this.ensure();
    this.stopMusic();
    let s = seed >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const scales = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 3, 7, 8, 10]];
    const scale = scales[Math.floor(rnd() * 3)];
    const base = 110 * Math.pow(2, Math.floor(rnd() * 3) / 12);
    const note = i => base * Math.pow(2, scale[i % scale.length] / 12 + (i >= scale.length ? 1 : 0));
    let step = 0;
    const padGain = this.ctx.createGain(); padGain.gain.value = 0.06; padGain.connect(this.master);
    const arpGain = this.ctx.createGain(); arpGain.gain.value = 0.09; arpGain.connect(this.master);
    const padOsc = [0, 2, 4].map(i => {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = note(i) / 2;
      o.connect(padGain); o.start(); return o;
    });
    this.timer = setInterval(() => {
      if (this.muted) return;
      const t = this.ctx.currentTime;
      if (step % 8 === 0) {
        padOsc.forEach((o, i) => o.frequency.linearRampToValueAtTime(note(i + Math.floor(rnd() * 2)) / 2, t + 2.5));
      }
      const o = this.ctx.createOscillator(); o.type = 'triangle';
      o.frequency.value = note(Math.floor(rnd() * 7)) * 2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      o.connect(g); g.connect(arpGain);
      o.start(t); o.stop(t + 1.7);
      step++;
    }, 480);
    this.padOsc = padOsc;
  }
  stopMusic() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.padOsc) { this.padOsc.forEach(o => { try { o.stop(); } catch (e) {} }); this.padOsc = null; }
  }
  blip(freq, dur = 0.08, type = 'square', vol = 0.12) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  pick() { this.blip(660, 0.06, 'triangle'); }
  rotate() { this.blip(520, 0.05, 'triangle'); }
  flip() { this.blip(440, 0.05, 'triangle'); }
  bad() { this.blip(160, 0.15, 'sawtooth', 0.06); }
  place() { this.blip(880, 0.09, 'sine'); this.blip(1320, 0.12, 'sine', 0.06); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.25, 'sine', 0.1), i * 120)); }
}
