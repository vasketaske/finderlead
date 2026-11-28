// Synthesized UI sounds for the film (no samples). node film/audio/sfx.mjs -> film/audio/sfx/*.wav
// Also exports render(cues) to mix a cue list onto the timeline (used by the final mix).
import fs from "fs";
import { writeWav } from "./wav.mjs";

export const SR = 44100;
let seed = 99;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const make = (len, fn) => { const n = Math.round(len * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = fn(i / SR); return a; };

export const SOUNDS = {
  // soft key tick: short filtered noise + tiny body
  key: () => { let lp = 0; return make(0.05, (t) => { const n = rnd(); lp += (n - lp) * 0.5; return ((n - lp) * 0.5 + Math.sin(2 * Math.PI * 1800 * t) * 0.15) * Math.exp(-t * 120) * 0.5; }); },
  // cursor click: two quick transients
  click: () => make(0.07, (t) => (Math.sin(2 * Math.PI * 2600 * t) * Math.exp(-t * 200) + (t > 0.018 ? Math.sin(2 * Math.PI * 1900 * t) * Math.exp(-(t - 0.018) * 260) * 0.6 : 0)) * 0.45),
  // card lands in its slot: low thud + short tick
  slot: () => make(0.16, (t) => (Math.sin(2 * Math.PI * (140 - 60 * t) * t) * Math.exp(-t * 28) * 0.55 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 300) * 0.15)),
  // paper swipe for container morphs: band-limited noise sweep
  swipe: () => { let lp = 0, prev = 0; return make(0.32, (t) => { const n = rnd(); const c = 0.05 + 0.4 * Math.sin(Math.PI * t / 0.32); lp += (n - lp) * c; const hp = lp - prev; prev = lp; return hp * Math.sin(Math.PI * t / 0.32) ** 2 * 0.9; }); },
  // soft pop for copy / select
  pop: () => make(0.09, (t) => Math.sin(2 * Math.PI * (600 + 900 * Math.exp(-t * 60)) * t) * Math.exp(-t * 45) * 0.4),
  // bell for "Client won": two inharmonic partials, long tail
  bell: () => make(1.6, (t) => (Math.sin(2 * Math.PI * 1318.5 * t) * 0.5 + Math.sin(2 * Math.PI * 1318.5 * 2.76 * t) * 0.18 + Math.sin(2 * Math.PI * 659.25 * t) * 0.3) * Math.exp(-t * 2.6) * 0.35),
};

/** Mix cues [{t, s, gain}] into a stereo buffer of `dur` seconds. */
export function render(cues, dur) {
  const n = Math.round(dur * SR), L = new Float32Array(n), R = new Float32Array(n);
  const cache = {};
  for (const { t, s, gain = 1, pan = 0 } of cues) {
    const snd = (cache[s] ??= SOUNDS[s]());
    const s0 = Math.round(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < snd.length && s0 + i < n; i++) if (s0 + i >= 0) { L[s0 + i] += snd[i] * gl; R[s0 + i] += snd[i] * gr; }
  }
  return [L, R];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync("film/audio/sfx", { recursive: true });
  for (const [k, f] of Object.entries(SOUNDS)) { const a = f(); writeWav(`film/audio/sfx/${k}.wav`, [a, a], SR); console.log("sfx", k, (a.length / SR).toFixed(2) + "s"); }
}
