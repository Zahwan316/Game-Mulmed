export class SoundLab {
  constructor(muted = false) {
    this.muted = muted;
    this.context = null;
    this.master = null;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.32, this.context.currentTime, 0.02);
    }
  }

  ensure() {
    if (this.muted) return null;
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  tone({
    frequency = 440,
    duration = 0.08,
    type = "sine",
    gain = 0.18,
    start = 0,
    slide = null,
  } = {}) {
    const context = this.ensure();
    if (!context) return;
    const now = context.currentTime + start;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide !== null) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slide), now + duration);
    }
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  noise(duration = 0.18, gain = 0.12) {
    const context = this.ensure();
    if (!context) return;
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.8;
    envelope.gain.value = gain;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start();
  }

  click() {
    this.tone({ frequency: 540, duration: 0.045, type: "triangle", gain: 0.08 });
  }

  select() {
    this.tone({ frequency: 620, duration: 0.06, type: "triangle", gain: 0.1 });
    this.tone({ frequency: 830, duration: 0.07, type: "triangle", gain: 0.07, start: 0.05 });
  }

  type() {
    this.tone({ frequency: 760, duration: 0.025, type: "square", gain: 0.018 });
  }

  strip() {
    this.noise(0.24, 0.08);
    this.tone({ frequency: 180, duration: 0.18, type: "sawtooth", gain: 0.06, slide: 100 });
  }

  crimp() {
    this.noise(0.14, 0.13);
    this.tone({ frequency: 110, duration: 0.12, type: "square", gain: 0.12, slide: 60 });
  }

  beep(pin, tone = "good") {
    const base = tone === "good" ? 560 : 260;
    this.tone({
      frequency: base + pin * 55,
      duration: 0.08,
      type: tone === "good" ? "sine" : "sawtooth",
      gain: tone === "good" ? 0.12 : 0.1,
    });
  }

  success() {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      this.tone({ frequency, duration: 0.16, type: "triangle", gain: 0.11, start: index * 0.09 });
    });
  }

  error() {
    this.tone({ frequency: 220, duration: 0.22, type: "sawtooth", gain: 0.1, slide: 120 });
  }

  unlock() {
    this.tone({ frequency: 392, duration: 0.1, type: "triangle", gain: 0.09 });
    this.tone({ frequency: 523, duration: 0.14, type: "triangle", gain: 0.1, start: 0.08 });
    this.tone({ frequency: 659, duration: 0.18, type: "triangle", gain: 0.11, start: 0.16 });
  }
}
