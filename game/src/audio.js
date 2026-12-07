// Lantern Cup — tiny synthesized sounds via WebAudio. No audio files: every
// whistle, kick and cheer is an oscillator or filtered noise, made on the fly.
export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, duration, type = 'sine', volume = 0.12, when = 0) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume = 0.1, when = 0) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    setEnabled(value) {
      enabled = value;
    },
    isEnabled() {
      return enabled;
    },
    kick() {
      tone(140, 0.09, 'triangle', 0.16);
      noise(0.06, 0.08);
    },
    whistle(long = false) {
      tone(2350, long ? 0.7 : 0.25, 'square', 0.05);
      tone(2350, long ? 0.7 : 0.25, 'square', 0.05, long ? 0.8 : 0.3);
    },
    goalCheer() {
      noise(1.4, 0.16);
      tone(523, 0.35, 'sine', 0.1);
      tone(659, 0.35, 'sine', 0.1, 0.12);
      tone(784, 0.6, 'sine', 0.12, 0.24);
    },
    click() {
      tone(660, 0.05, 'sine', 0.06);
    },
  };
}
