// Synthesised chess sounds via WebAudio. No audio files needed.
let ctx = null;
let enabled = true;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setSoundEnabled(value) { enabled = Boolean(value); }

function tone({ freq = 320, dur = 0.08, type = 'sine', gain = 0.16, delay = 0, sweep = null }) {
  const ac = audio();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (sweep) osc.frequency.exponentialRampToValueAtTime(Math.max(40, sweep), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function click({ gain = 0.18, freq = 180, delay = 0 } = {}) {
  const ac = audio();
  if (!ac || !enabled) return;
  const length = Math.floor(ac.sampleRate * 0.03);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1.2;
  const amp = ac.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ac.destination);
  source.start(ac.currentTime + delay);
}

export function playSound(name) {
  if (!enabled) return;
  switch (name) {
    case 'move':
      click({ gain: 0.16, freq: 220 });
      tone({ freq: 170, dur: 0.045, type: 'triangle', gain: 0.05 });
      break;
    case 'capture':
      click({ gain: 0.24, freq: 150 });
      tone({ freq: 110, dur: 0.08, type: 'triangle', gain: 0.09, sweep: 70 });
      break;
    case 'castle':
      click({ gain: 0.15, freq: 210 });
      click({ gain: 0.14, freq: 180, delay: 0.08 });
      break;
    case 'check':
      tone({ freq: 660, dur: 0.09, type: 'triangle', gain: 0.1 });
      tone({ freq: 880, dur: 0.12, type: 'triangle', gain: 0.08, delay: 0.09 });
      break;
    case 'promote':
      tone({ freq: 523, dur: 0.1, gain: 0.09 });
      tone({ freq: 659, dur: 0.1, gain: 0.09, delay: 0.08 });
      tone({ freq: 784, dur: 0.16, gain: 0.09, delay: 0.16 });
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.18, gain: 0.09, delay: i * 0.1 }));
      break;
    case 'lose':
      [392, 330, 262].forEach((f, i) => tone({ freq: f, dur: 0.22, gain: 0.08, delay: i * 0.13, type: 'triangle' }));
      break;
    case 'draw':
      [440, 440].forEach((f, i) => tone({ freq: f, dur: 0.16, gain: 0.07, delay: i * 0.18, type: 'triangle' }));
      break;
    case 'click':
      click({ gain: 0.08, freq: 300 });
      break;
    case 'hint':
      tone({ freq: 740, dur: 0.08, gain: 0.06 });
      tone({ freq: 988, dur: 0.12, gain: 0.06, delay: 0.07 });
      break;
    case 'error':
      tone({ freq: 180, dur: 0.1, type: 'square', gain: 0.05 });
      break;
    default:
      click({ gain: 0.1 });
  }
}

export function warmAudio() {
  audio();
}
