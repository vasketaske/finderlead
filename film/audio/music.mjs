// Original 120 BPM track for the FinderLead film, synthesized from scratch (no samples).
// node film/audio/music.mjs  ->  film/audio/music.wav (44.1 kHz, 16-bit stereo, 45.0 s)
import fs from "fs";
import { writeWav } from "./wav.mjs";

const SR = 44100, BPM = 120, BEAT = 60 / BPM, DUR = 30;
const N = Math.round(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);

// deterministic noise
let seed = 1234567;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

const add = (t0, fn, len, pan = 0, gain = 1) => {
  const s0 = Math.round(t0 * SR), n = Math.round(len * SR);
  const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < n && s0 + i < N; i++) { if (s0 + i < 0) continue; const v = fn(i / SR, i); L[s0 + i] += v * gl; R[s0 + i] += v * gr; }
};
const midi = (m) => 440 * 2 ** ((m - 69) / 12);

// Song map (seconds): 0–2 intro (pad + hats = typing grid), drop 1.5–2.0, 2–23.5 full groove,
// drop 23.5–24.0, 24–28 lockup (pad + downbeat kicks), 28–30 back to the intro texture so the loop is seamless.
const section = (t) => (t < 2 ? "intro" : t < 23.5 ? "groove" : t < 24 ? "drop" : t < 28 ? "lockup" : "intro");
const dropped = (t) => (t >= 1.5 && t < 2) || (t >= 23.5 && t < 24);

// --- instruments ---
const kick = (t) => {
  const f = 45 + 90 * Math.exp(-t * 30);
  const ph = 2 * Math.PI * (45 * t + (90 / 30) * (1 - Math.exp(-t * 30)));
  return Math.sin(ph) * Math.exp(-t * 7) * 0.95 + (t < 0.004 ? rnd() * 0.3 : 0) * (f > 0 ? 1 : 1);
};
const hat = (open = false) => { let prev = 0; return (t) => { const n = rnd(); const hp = n - prev; prev = n; return hp * Math.exp(-t * (open ? 18 : 70)) * 0.22; }; };
const clap = () => { let lp = 0; return (t) => { const n = rnd(); lp += (n - lp) * 0.35; const env = Math.exp(-t * 22) * (t < 0.012 ? 0.6 : 1); return (n - lp) * env * 0.35; }; };
const pluck = (m, len) => { // filtered saw with a quick filter envelope
  const f = midi(m); let lp = 0;
  return (t) => { const saw = 2 * ((t * f) % 1) - 1; const cut = 0.04 + 0.25 * Math.exp(-t * 14); lp += (saw - lp) * cut; return lp * Math.min(1, t / 0.004) * Math.exp(-t * 3.2) * (t > len - 0.02 ? Math.max(0, (len - t) / 0.02) : 1) * 0.55; };
};
const padVoice = (m, len) => {
  const f = midi(m), det = [0.997, 1, 1.003]; let lp = 0;
  return (t) => { let v = 0; for (const d of det) v += Math.sin(2 * Math.PI * f * d * t) * 0.6 + (2 * ((t * f * d) % 1) - 1) * 0.12; lp += (v - lp) * 0.08;
    const a = Math.min(1, t / 0.35), r = Math.min(1, Math.max(0, (len - t) / 0.4)); return lp * a * r * 0.07; };
};
const keyPluck = (m) => { const f = midi(m); return (t) => (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * 9) * 0.12; };

// Two-chord loop per 2 bars: Fmaj9 (bar A) → Am7 (bar B), warm and open.
const CHORDS = [[53, 57, 60, 64, 67], [57, 60, 64, 67, 71]];
const ROOTS = [41, 45];
const BASSLINE = [0, 0, 12, 0, 7, 0, 12, 10]; // 8th-note offsets from root

for (let beat = 0; beat < DUR / BEAT; beat++) {
  const t = beat * BEAT, bar = Math.floor(beat / 4), inBar = beat % 4, sec = section(t);
  const chord = (bar % 2);
  // pad: one chord per bar
  if (inBar === 0) CHORDS[chord].forEach((m, i) => add(t, padVoice(m, 2 * 4 * BEAT / 2), 4 * BEAT + 0.3, (i - 2) * 0.25));
  if (dropped(t)) continue;
  if (sec === "groove") {
    add(t, kick, 0.45, 0, inBar % 2 === 0 ? 1 : 0.8);
    if (inBar === 1 || inBar === 3) add(t, clap(), 0.25, 0.1, 0.9);
    for (let e = 0; e < 2; e++) {
      const te = t + e * BEAT / 2, step = (inBar * 2 + e);
      add(te, hat(step % 4 === 3), step % 4 === 3 ? 0.18 : 0.06, 0.35, step % 2 ? 1 : 0.7);
      add(te, pluck(ROOTS[chord] + BASSLINE[step], BEAT / 2), BEAT / 2, -0.05, 1);
    }
    // a little melodic sparkle every other bar on the "and" of 4
    if (inBar === 3 && bar % 2 === 1) add(t + BEAT / 2, keyPluck(CHORDS[chord][4] + 12), 0.5, -0.4);
  } else if (sec === "intro") {
    for (let e = 0; e < 2; e++) add(t + e * BEAT / 2, hat(false), 0.06, 0.35, 0.55); // 8th hats = typing grid
    if (inBar === 0) add(t, pluck(ROOTS[chord], BEAT * 2), BEAT * 2, 0, 0.6);
  } else if (sec === "lockup") {
    if (inBar === 0) { add(t, kick, 0.6, 0, 1); add(t, pluck(ROOTS[chord], BEAT * 3), BEAT * 3, 0, 0.8); }
    add(t, hat(false), 0.06, 0.35, 0.35);
  }
}

// gentle master: soft clip + normalize to -1 dBFS
let peak = 0;
for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.1); R[i] = Math.tanh(R[i] * 1.1); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const g = 0.89 / peak;
for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g; }
// 20 ms fades so the loop point has no click
const fade = Math.round(SR * 0.02);
for (let i = 0; i < fade; i++) { const k = i / fade; L[i] *= k; R[i] *= k; L[N - 1 - i] *= k; R[N - 1 - i] *= k; }

fs.mkdirSync("film/audio", { recursive: true });
writeWav("film/audio/music.wav", [L, R], SR);
console.log(`music.wav  ${DUR}s  ${BPM} BPM`);
