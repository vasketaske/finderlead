// Original launch track for the FinderLead launch video (no samples). 120 BPM, 40 s.
// node film/audio/launch.mjs -> film/audio/launch.wav
// Map: 0–3 intro pulse · 3–4 riser · 4 DROP · 4–17 groove A · 17–18 riser · 18 DROP · 18–34 groove B (+arp)
//      34–35 riser · 35 FINAL HIT · 35–40 sustained chord + tail.
import { writeWav } from "./wav.mjs";

const SR = 44100, BPM = 120, B = 60 / BPM, DUR = 40, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);      // drums, hits, risers
const BL = new Float32Array(N), BR = new Float32Array(N);    // sustained bed (pads, sub, arp): side-chained
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
const add = (t0, len, fn, pan = 0, gain = 1, bed = false) => {
  const s0 = Math.round(t0 * SR), n = Math.round(len * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  const [OL, OR] = bed ? [BL, BR] : [L, R];
  for (let i = 0; i < n; i++) { const j = s0 + i; if (j < 0 || j >= N) continue; const v = fn(i / SR); OL[j] += v * gl; OR[j] += v * gr; }
};

const DROPS = [4, 18, 35], RISERS = [[3, 4], [17, 18], [34, 35]];
const sec = (t) => (t < 3 ? "intro" : t < 4 ? "rise" : t < 17 ? "A" : t < 18 ? "rise" : t < 34 ? "B" : t < 35 ? "rise" : "end");
// side-chain pump: ducks pads/bass right after each kick
const pump = (t) => { if (t < 4 || (t >= 35)) return 1; const ph = (t % B) / B; return 0.25 + 0.75 * (1 - Math.exp(-ph * 9)); };

// --- voices
const kick = (t) => Math.sin(2 * Math.PI * (48 * t + (110 / 32) * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 6.5) + (t < 0.003 ? rnd() * 0.4 : 0);
const clap = () => { let lp = 0; return (t) => { const n = rnd(); lp += (n - lp) * 0.3; const e = [0, 0.011, 0.022].reduce((a, d) => a + (t >= d ? Math.exp(-(t - d) * 60) : 0), 0) * 0.5 + Math.exp(-t * 16) * 0.6; return (n - lp) * e * 0.5; }; };
const hat = (dec) => { let p = 0; return (t) => { const n = rnd(); const h = n - p; p = n; return h * Math.exp(-t * dec) * 0.2; }; };
const saw = (f, t) => 2 * ((t * f) % 1) - 1;
const supersaw = (m, len, cut = 0.08) => { const f = midi(m), d = [-0.12, -0.05, 0, 0.05, 0.12].map((c) => 2 ** (c / 12)); let lp = 0, lp2 = 0;
  return (t) => { let v = 0; d.forEach((k, i) => (v += saw(f * k, t + i * 0.137))); v /= 5; lp += (v - lp) * cut; lp2 += (lp - lp2) * cut; const a = Math.min(1, t / 0.01), r = Math.min(1, Math.max(0, (len - t) / 0.08)); return lp2 * a * r; }; };
const sub = (m, len) => { const f = midi(m); return (t) => (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (len - t) / 0.03)) * 0.6; };
const arp = (m) => { const f = midi(m); return (t) => (saw(f, t) * 0.4 + Math.sin(2 * Math.PI * f * t) * 0.6) * Math.exp(-t * 11) * 0.22; };
const riser = (len) => { let lp = 0, prev = 0; return (t) => { const k = t / len; const n = rnd(); lp += (n - lp) * (0.02 + 0.5 * k * k); const hp = lp - prev; prev = lp;
  return (hp * 1.2 + Math.sin(2 * Math.PI * (200 + 1800 * k * k) * t) * 0.08) * k * k * 0.9; }; };
const impact = (t) => { const n = rnd(); return (Math.sin(2 * Math.PI * (38 + 80 * Math.exp(-t * 9)) * t) * Math.exp(-t * 2.2) * 1.1 + n * Math.exp(-t * 5) * 0.35); };
const crash = () => { let p = 0; return (t) => { const n = rnd(); const h = n - p; p = n; return h * Math.exp(-t * 1.6) * 0.32; }; };

// Am – F – C – G, one chord per bar (2 s)
const PROG = [[57, 60, 64], [53, 57, 60], [48, 55, 60, 64], [55, 59, 62]];
const ROOT = [45, 41, 48, 43];

for (let b = 0; b < DUR / B; b++) {
  const t = b * B, bar = Math.floor(b / 4), inBar = b % 4, s = sec(t), ch = bar % 4;
  if (s === "intro") {
    // pulse: muted sub on 8ths + 16th ticks; a soft stab on each downbeat (titles punch there)
    for (let e = 0; e < 2; e++) add(t + e * B / 2, B / 2, sub(ROOT[ch] - 12, B / 2 - 0.02), 0, 0.5, true);
    for (let e = 0; e < 4; e++) add(t + e * B / 4, 0.05, hat(90), 0.3, e % 2 ? 0.35 : 0.6);
    add(t, 0.5, supersaw(PROG[ch][0] + 12, 0.45, 0.05), -0.2, 0.25, true);
  } else if (s === "rise") {
    for (let e = 0; e < 4; e++) add(t + e * B / 4, 0.12, clap(), 0, 0.15 + 0.3 * ((t % 1) + e * 0.25));
  } else if (s === "A" || s === "B") {
    add(t, 0.5, kick, 0, 1);
    if (inBar === 1 || inBar === 3) add(t, 0.3, clap(), 0.05, 0.9);
    for (let e = 0; e < 4; e++) add(t + e * B / 4, e === 2 ? 0.14 : 0.05, hat(e === 2 ? 22 : 80), 0.35, e === 2 ? 0.9 : 0.5);
    for (let e = 0; e < 2; e++) add(t + e * B / 2, B / 2, sub(ROOT[ch] + (e ? 12 : 0) - 12, B / 2 - 0.03), 0, 0.85, true);
    if (s === "B") for (let e = 0; e < 4; e++) { const n = PROG[ch][(b * 4 + e) % PROG[ch].length] + 12; add(t + e * B / 4, 0.3, arp(n), (e % 2 ? 0.4 : -0.4), 1, true); }
  }
  // pads: one supersaw chord per bar from the first drop on
  if (inBar === 0 && t >= 4 && t < 35) PROG[ch].forEach((m, i) => add(t, 2.05, supersaw(m, 2.05, s === "B" ? 0.14 : 0.09), (i - 1) * 0.35, 0.3, true));
}
RISERS.forEach(([a, z]) => add(a, z - a, riser(z - a), 0, 0.9));
DROPS.forEach((t) => { add(t, 2.5, impact, 0, 1); add(t, 3, crash(), 0.2, 1); add(t, 0.5, kick, 0, 1); });
// final chord: sustained, filtered open
PROG[0].concat([69, 72]).forEach((m, i) => add(35, 5, supersaw(m, 4.9, 0.06), (i - 2) * 0.3, 0.32, true));
add(35, 5, sub(ROOT[0] - 12, 4.8), 0, 0.8, true);

// side-chain + bus: pump the whole mix except transients is approximated by ducking the sustained bed after the fact
// side-chain only the bed, then sum; an 1/8-beat gap before every drop makes the hit land harder
for (let i = 0; i < N; i++) {
  const t = i / SR, g = pump(t), gap = DROPS.some((d) => t >= d - B / 4 && t < d) ? 0.08 : 1;
  L[i] = (L[i] + BL[i] * g) * gap; R[i] = (R[i] + BR[i] * g) * gap;
}
let peak = 0; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.2); R[i] = Math.tanh(R[i] * 1.2); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
for (let i = 0; i < N; i++) { L[i] *= 0.9 / peak; R[i] *= 0.9 / peak; }
const fadeOut = SR * 2.5; for (let i = 0; i < fadeOut; i++) { const k = i / fadeOut; L[N - 1 - i] *= k; R[N - 1 - i] *= k; }
writeWav("film/audio/launch.wav", [L, R], SR);
console.log("launch.wav 40 s · 120 BPM");
