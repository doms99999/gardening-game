// The glasshouse soundscape, synthesised with WebAudio — no audio files, so
// the game stays text-only. A soft thock for planting, filtered noise for
// watering, a two-note chime for harvest, a small arpeggio for coins, and a
// bell when the day turns. The context opens on the first click or keypress,
// as browsers require.

/** Every sound the game can ask for, by name. */
export const SOUND_NAMES = ['plant', 'water', 'harvest', 'compost', 'coin', 'buy', 'order', 'refill', 'deny', 'shoo', 'dayBell', 'yearEnd'];

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

function tone(freq, { type = 'sine', dur = 0.15, gain = 0.16, slideTo = null, delay = 0 } = {}) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst({ dur = 0.3, gain = 0.12, from = 900, to = 2400, delay = 0 } = {}) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const t0 = audio.currentTime + delay;
  const length = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = audio.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  source.connect(filter).connect(amp).connect(audio.destination);
  source.start(t0);
}

const SOUNDS = {
  plant() {
    tone(190, { type: 'triangle', dur: 0.1, gain: 0.2, slideTo: 95 });
  },
  water() {
    noiseBurst({ dur: 0.42, gain: 0.13, from: 700, to: 2600 });
  },
  refill() {
    noiseBurst({ dur: 0.3, gain: 0.11, from: 500, to: 1500 });
    tone(320, { dur: 0.12, gain: 0.07, slideTo: 420, delay: 0.1 });
  },
  harvest() {
    tone(659, { dur: 0.14, gain: 0.15 });
    tone(880, { dur: 0.2, gain: 0.15, delay: 0.09 });
  },
  compost() {
    noiseBurst({ dur: 0.22, gain: 0.09, from: 300, to: 700 });
  },
  coin() {
    tone(880, { dur: 0.09, gain: 0.13 });
    tone(1175, { dur: 0.09, gain: 0.13, delay: 0.06 });
    tone(1568, { dur: 0.16, gain: 0.13, delay: 0.12 });
  },
  order() {
    tone(523, { dur: 0.12, gain: 0.15 });
    tone(659, { dur: 0.12, gain: 0.15, delay: 0.1 });
    tone(784, { dur: 0.22, gain: 0.16, delay: 0.2 });
  },
  buy() {
    tone(520, { type: 'triangle', dur: 0.1, gain: 0.13, slideTo: 660 });
  },
  deny() {
    tone(150, { type: 'square', dur: 0.09, gain: 0.07 });
  },
  shoo() {
    noiseBurst({ dur: 0.18, gain: 0.1, from: 1800, to: 500 });
    tone(720, { dur: 0.08, gain: 0.06, slideTo: 980, delay: 0.05 });
  },
  dayBell() {
    tone(523, { dur: 0.5, gain: 0.13 });
    tone(784, { dur: 0.6, gain: 0.09, delay: 0.12 });
  },
  yearEnd() {
    tone(392, { dur: 0.2, gain: 0.14 });
    tone(523, { dur: 0.2, gain: 0.14, delay: 0.16 });
    tone(659, { dur: 0.34, gain: 0.15, delay: 0.32 });
  },
};

/** Play one named effect; unknown names stay silent. */
export function playSound(name) {
  const sound = SOUNDS[name];
  if (sound) sound();
}
