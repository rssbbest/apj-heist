// Original procedural effects. No external assets, music or network requests.
export class Foley {
  constructor() {
    this.muted = false;
    this.warning = 0;
    this.pulse = 0;
    this.step = 0;
  }
  enable() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext());
        this.bus = c.createGain();
        this.bus.gain.value = 0.68;
        const limiter = c.createDynamicsCompressor();
        this.bus.connect(limiter);
        limiter.connect(c.destination);
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch {
      this.muted = true;
    }
  }
  mute(value) {
    this.muted = value;
    if (this.bus)
      this.bus.gain.setTargetAtTime(
        value ? 0 : 0.68,
        this.ctx.currentTime,
        0.015,
      );
    if (!value) this.enable();
  }
  // Pitch envelopes and filtered noise use the audio clock, independent of FPS.
  hit(start, end, length, gain, delay = 0, type = "sine", rise = 0.007) {
    if (this.muted || !this.ctx) return;
    const c = this.ctx,
      t = c.currentTime + delay,
      amp = c.createGain();
    let source, frequency;
    if (type === "noise") {
      source = c.createBufferSource();
      source.buffer = this.noise;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      frequency = f.frequency;
      f.Q.value = 1.8;
      source.connect(f);
      f.connect(amp);
    } else {
      source = c.createOscillator();
      source.type = type;
      frequency = source.frequency;
      source.connect(amp);
    }
    frequency.setValueAtTime(start, t);
    frequency.exponentialRampToValueAtTime(end, t + length);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + rise);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    amp.connect(this.bus);
    source.start(t);
    source.stop(t + length + 0.01);
  }
  play(name) {
    if (name === "alert") {
      this.hit(170, 830, 0.42, 0.15, 0, "triangle", 0.14);
      this.hit(185, 891, 0.48, 0.11, 0.018, "sine", 0.15);
      this.hit(410, 1300, 0.35, 0.075, 0.03, "noise", 0.12);
    } else if (name === "plane")
      this.hit(3400, 380, 0.62, 0.36, 0, "noise", 0.13);
    else if (name === "paper") {
      this.hit(3800, 1200, 0.17, 0.3, 0, "noise");
      this.hit(2400, 4600, 0.14, 0.2, 0.095, "noise");
    } else if (name === "seat") {
      this.hit(260, 104, 0.32, 0.105, 0, "triangle");
      this.hit(646, 260, 0.29, 0.15, 0.02, "noise");
    } else if (name === "door") {
      this.hit(126, 55, 0.24, 0.25);
      this.hit(1450, 320, 0.24, 0.28, 0, "noise");
    }
  }
  update(s, dt) {
    if (!this.ctx || this.muted) return;
    if (s.mode !== "play") {
      this.seen = false;
      return;
    }
    this.warning -= dt;
    this.pulse -= dt;
    this.step -= dt;
    if (s.seen && !this.seen && this.warning <= 0) {
      this.play("alert");
      this.warning = 1.1;
    }
    this.seen = !!s.seen;
    if (s.alarm > 0.12 && this.pulse <= 0) {
      const v = 0.18 + 0.18 * s.alarm;
      this.hit(117, 48, 0.195, v);
      this.hit(95, 44, 0.2, v * 0.78, 0.143);
      this.pulse = 0.86 - 0.48 * s.alarm;
    }
    if (s.walking && this.step <= 0) {
      const stair = s.room < 0 && Math.abs(s.x) < 6;
      this.hit(stair ? 222 : 148, 65, 0.098, 0.089);
      this.hit(stair ? 1980 : 1020, 332, 0.12, 0.108, 0, "noise");
      if (stair) this.hit(511, 404, 0.15, 0.035, 0.032, "triangle");
      this.step = stair ? 0.181 : 0.239;
    }
  }
}
