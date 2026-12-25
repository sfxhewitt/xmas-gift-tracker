// Synthesised game-show sounds and a little carol for the lobby. Everything
// is made in the browser, so there are no sound files to download.
import { store } from './util.js';

let ctx = null, master = null, musicBus = null;
let muted = !!store('qz-muted');
let loop = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.3;
      musicBus.connect(master);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  } catch {}
}

export const audioReady = () => !!ctx && ctx.state === 'running';
export const audioSupported = () => !!(window.AudioContext || window.webkitAudioContext);
export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  store('qz-muted', m ? 1 : null);
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
}

function tone(freq, at, dur, o = {}) {
  if (!audioReady() || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
  if (o.detune) osc.detune.value = o.detune;
  const v = o.vol ?? 0.25, a = o.attack ?? 0.01;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(o.bus || master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

let noiseBuf = null;
function noise(at, dur, o = {}) {
  if (!audioReady() || muted) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf;
  src.loop = true;
  f.type = o.filter || 'bandpass';
  f.Q.value = o.q ?? 1.2;
  f.frequency.setValueAtTime(o.from || 400, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const v = o.vol ?? 0.2;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + (o.attack ?? 0.02));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(o.bus || master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

const N = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI note → Hz
const bell = (at, vol = 0.05, bus) => { noise(at, 0.09, { from: 9000, filter: 'highpass', vol, bus }); tone(N(103), at, 0.12, { type: 'triangle', vol: vol * 0.6, bus }); };

// The quizmaster's voice: one short recording per question, made ahead of
// time. voice/clips.json lists each clip and how long it lasts. Without it
// the quiz simply runs silently, as before.
let clips = {}, voiceSrc = null;
const buffers = new Map();
export async function loadVoice() {
  try { const r = await fetch('voice/clips.json', { cache: 'no-cache' }); if (r.ok) clips = await r.json(); } catch {}
}
export const voiceMs = (id) => (audioReady() && !muted && clips[id]) || 0;
export function preloadVoice(id) {
  if (!ctx || !clips[id]) return null;
  if (!buffers.has(id)) {
    if (buffers.size > 12) buffers.delete(buffers.keys().next().value);
    buffers.set(id, fetch(`voice/${id}.mp3`).then((r) => { if (!r.ok) throw new Error('missing clip'); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, bad) => ctx.decodeAudioData(b, ok, bad))).catch(() => { buffers.delete(id); return null; }));
  }
  return buffers.get(id);
}
export function stopVoice() {
  const v = voiceSrc;
  voiceSrc = null;
  if (v && v.src) { try { v.src.stop(); } catch {} }
  if (musicBus) musicBus.gain.setTargetAtTime(0.3, ctx.currentTime, 0.2);
}
export async function playVoice(id) {
  stopVoice();
  const p = voiceMs(id) && preloadVoice(id);
  if (!p) return;
  const me = (voiceSrc = { src: null });
  const buf = await p;
  if (!buf || voiceSrc !== me) return; // the game has moved on
  me.src = ctx.createBufferSource();
  me.src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = 1.25;
  me.src.connect(g).connect(master);
  musicBus.gain.setTargetAtTime(0.07, ctx.currentTime, 0.08); // music down while the voice talks
  me.src.onended = () => { if (voiceSrc === me) stopVoice(); };
  me.src.start();
}

export const sfx = {
  join() { tone(N(84), 0, 0.12, { type: 'triangle', vol: 0.18 }); tone(N(88), 0.07, 0.12, { type: 'triangle', vol: 0.17 }); tone(N(91), 0.14, 0.22, { type: 'triangle', vol: 0.16 }); bell(0.14, 0.06); },
  lock() { tone(N(79), 0, 0.07, { type: 'square', vol: 0.05 }); tone(N(86), 0.05, 0.1, { type: 'square', vol: 0.04 }); },
  joker() { [72, 76, 79, 84, 88].forEach((n, i) => tone(N(n), i * 0.05, 0.25, { type: 'sawtooth', vol: 0.06 })); },
  round() {
    noise(0, 0.7, { from: 300, to: 5000, vol: 0.14, attack: 0.4 });
    [60, 67, 72, 76].forEach((n, i) => tone(N(n), 0.55 + i * 0.03, 1.2, { type: 'triangle', vol: 0.12, attack: 0.03 }));
    tone(N(36), 0.55, 1.1, { vol: 0.4, slide: N(31) });
    bell(0.55, 0.08); bell(0.8, 0.06); bell(1.05, 0.05);
  },
  open() { noise(0, 0.28, { from: 500, to: 3500, vol: 0.12, attack: 0.15 }); [72, 79].forEach((n, i) => tone(N(n), 0.2 + i * 0.07, 0.3, { type: 'triangle', vol: 0.14 })); },
  tick(hurry) { tone(hurry ? N(88) : N(81), 0, 0.06, { type: 'square', vol: hurry ? 0.09 : 0.05 }); },
  timeup() { noise(0, 0.25, { from: 900, filter: 'lowpass', vol: 0.3 }); tone(N(40), 0, 0.4, { vol: 0.45, slide: N(30) }); tone(N(76), 0.02, 0.15, { type: 'square', vol: 0.06 }); },
  reveal() { [72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.07, 0.6, { type: 'triangle', vol: 0.16 })); noise(0, 0.6, { from: 6000, filter: 'highpass', vol: 0.05 }); bell(0.25, 0.07); },
  nobody() { tone(N(55), 0, 0.3, { type: 'sawtooth', vol: 0.09 }); tone(N(50), 0.22, 0.5, { type: 'sawtooth', vol: 0.09 }); },
  drumroll(dur = 1.5) { for (let t = 0; t < dur; t += 0.045) noise(t, 0.05, { from: 1800, q: 0.7, vol: 0.05 + (t / dur) * 0.12 }); },
  climb() { [60, 64, 67, 72, 76, 79].forEach((n, i) => tone(N(n), i * 0.09, 0.3, { type: 'triangle', vol: 0.11 })); },
  pop() { tone(N(90), 0, 0.09, { type: 'sine', vol: 0.12, slide: N(97) }); },
  place() { tone(N(48), 0, 0.5, { vol: 0.4, slide: N(40) }); [67, 72, 76].forEach((n) => tone(N(n), 0.02, 0.7, { type: 'triangle', vol: 0.09 })); },
  fanfare() {
    const seq = [[67, 0], [72, 0.15], [76, 0.3], [79, 0.45], [84, 0.75]];
    seq.forEach(([n, t]) => { tone(N(n), t, 0.5, { type: 'sawtooth', vol: 0.08 }); tone(N(n - 12), t, 0.5, { type: 'triangle', vol: 0.1 }); });
    [72, 76, 79, 84].forEach((n) => tone(N(n), 0.75, 1.8, { type: 'triangle', vol: 0.08, attack: 0.05 }));
    noise(0.75, 1.6, { from: 8000, filter: 'highpass', vol: 0.05 });
    for (let i = 0; i < 6; i++) bell(0.75 + i * 0.16, 0.06);
  },
};

// 'Jingle Bells' (James Lord Pierpont, 1857, long out of copyright):
// [MIDI note, length in beats] for the chorus, with one bass note per bar.
const CAROL = [
  [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
  [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
  [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
  [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [67, 1], [67, 1], [65, 1], [62, 1], [60, 4],
];
const CAROL_BASS = [48, 48, 48, 48, 53, 48, 50, 55, 48, 48, 48, 48, 53, 48, 55, 48];
const CAROL_EVENTS = (() => {
  const ev = [];
  let b = 0;
  for (const [n, len] of CAROL) { ev.push({ b, n, len, k: 'lead' }); b += len; }
  CAROL_BASS.forEach((n, bar) => { ev.push({ b: bar * 4, n, len: 1.6, k: 'bass' }); ev.push({ b: bar * 4 + 2, n: n + 7, len: 1.6, k: 'bass' }); });
  for (let i = 0; i < b; i++) ev.push({ b: i, k: 'bell', soft: i % 2 === 1 });
  ev.sort((a, c) => a.b - c.b);
  return { ev, beats: b };
})();

// Background music: 'carol' for the lobby and scoreboards, 'think' while a
// question is open, or null for silence.
export function music(kind) {
  if (!ctx || loop?.kind === kind) return;
  if (loop) { clearInterval(loop.timer); loop = null; }
  if (!kind) return;
  if (kind === 'carol') {
    const beat = 60 / 172;
    let i = 0, pass = 0, start = ctx.currentTime + 0.15;
    const sched = () => {
      for (;;) {
        const e = CAROL_EVENTS.ev[i], when = start + e.b * beat;
        if (when > ctx.currentTime + 0.5) break;
        const at = Math.max(0, when - ctx.currentTime);
        // After a long pause (TV went to sleep), skip the notes that were missed.
        if (when < ctx.currentTime - 0.25) { /* missed */ } else if (e.k === 'lead') {
          const up = pass % 2 ? 12 : 0;
          tone(N(e.n + 12 + up), at, e.len * beat * 0.92, { type: 'triangle', vol: 0.2, bus: musicBus });
          tone(N(e.n + up), at, e.len * beat * 0.7, { type: 'square', vol: 0.035, bus: musicBus });
        } else if (e.k === 'bass') tone(N(e.n - 12), at, e.len * beat, { type: 'sine', vol: 0.3, attack: 0.02, bus: musicBus });
        else bell(at, e.soft ? 0.035 : 0.07, musicBus);
        if (++i >= CAROL_EVENTS.ev.length) { i = 0; pass++; start += CAROL_EVENTS.beats * beat; }
      }
    };
    sched();
    loop = { kind, timer: setInterval(sched, 120) };
    return;
  }
  const beat = 60 / 112;
  const chords = [[45, 52], [45, 52], [43, 50], [41, 48]];
  let step = 0, next = ctx.currentTime + 0.1;
  const sched = () => {
    while (next < ctx.currentTime + 0.4) {
      const at = next - ctx.currentTime, ch = chords[Math.floor(step / 8) % chords.length];
      if (step % 2 === 0) tone(N(ch[0] - 12), at, beat * 0.5, { type: 'sine', vol: 0.3, slide: N(ch[0] - 14), bus: musicBus });
      if (step % 4 === 3) tone(N(ch[1] + 12), at, beat * 0.3, { type: 'square', vol: 0.02, bus: musicBus });
      if (step % 4 === 1) bell(at, 0.02, musicBus);
      step++;
      next += beat / 2;
    }
  };
  sched();
  loop = { kind, timer: setInterval(sched, 120) };
}
