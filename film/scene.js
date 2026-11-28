// The film as a pure function of time. window.seek(t) places everything; window.cues lists the SFX hits.
// Session 1 implements the hook (0–6 s). Later beats are added on the same container.
import { spring, heavy, lerp, clamp, step, cursor, ramp } from "./lib/motion.js";

const A = (n) => `./assets/${n}.png`;
const stage = document.getElementById("stage");
const el = (tag, cls, parent = stage) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };
const img = (name, parent, w) => { const i = el("img", "ui", parent); i.src = A(name); if (w) i.style.width = w + "px"; return i; };
const place = (e, x, y, s = 1, extra = "") => { e.style.transform = `translate(${x}px, ${y}px) scale(${s})${extra}`; };

// ---- sizes of the captures (CSS px at 1x; files are 2x) ----
const SZ = { bar: [606, 70], head: [1232, 76], card: [[503, 138], [503, 161], [503, 161], [503, 138], [503, 138]], scan: [1232, 66] };

// ---- the one container ----
const box = el("div", "abs", stage); box.id = "box";

// search bar (typing states are separate captures; we show one at a time)
const BAR_STATES = ["search-empty", ...Array.from({ length: 8 }, (_, i) => `search-type-${String(i + 1).padStart(2, "0")}`)];
const bar = el("div", "abs", box);
const barImgs = BAR_STATES.map((n) => { const i = img(n, bar, SZ.bar[0]); i.style.position = "absolute"; return i; });

// scanning strip (top of the real scanning state) and results header
const scanWrap = el("div", "abs clip", box); scanWrap.style.width = SZ.scan[0] + "px"; scanWrap.style.borderRadius = "24px";
img("scanning", scanWrap, SZ.scan[0]);
const head = el("div", "abs clip", box); img("results-head", head, SZ.head[0]); head.style.width = SZ.head[0] + "px"; head.style.height = SZ.head[1] + "px";

// five real result cards
const cards = SZ.card.map(([w, h], i) => { const c = el("div", "abs clip", box); c.style.width = w + "px"; c.style.height = h + "px"; c.style.borderRadius = "16px"; img(`card-${i}`, c, w); return c; });

// cursor (system arrow)
const cur = el("div", "abs", stage);
cur.innerHTML = `<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 27 L9.5 21 L14 31.5 L18.5 29.5 L14 19.5 L23 19.5 Z" fill="#0B0B0C" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;
cur.style.zIndex = 10;
const ring = el("div", "abs", stage); // click feedback: a quick shrinking outline (no glow)
Object.assign(ring.style, { width: "44px", height: "44px", border: "2px solid #0B0B0C", borderRadius: "50%", zIndex: 9 });

// ---- timeline ----
const T = { click1: 1.5, type0: 2.0, scan: 4.0, scanDone: 4.75, cards0: 4.75 };
const S0 = 1.6;                                  // search bar scale while it is the whole container
const BAR0 = { x: (1920 - SZ.bar[0] * S0) / 2, y: (1080 - SZ.bar[1] * S0) / 2 };
const FRAME = { x: 160, y: 90, w: 1600, h: 900 }; // results container
const PAD = 48, SB = 1.1, SH = 1.15, SC = 1.3;

// card grid inside the frame: two columns
const colX = [FRAME.x + PAD, 0];
colX[1] = colX[0] + SZ.card[0][0] * SC + 32;
const gridY = FRAME.y + PAD + SZ.bar[1] * SB + 24 + SZ.head[1] * SH + 28;
const slots = (() => { const y = [gridY, gridY]; return SZ.card.map(([, h], i) => { const c = i % 2; const s = { x: colX[c], y: y[c] }; y[c] += h * SC + 18; return s; }); })();

const typed = (t) => step(t, [[0, 0], ...Array.from({ length: 8 }, (_, i) => [T.type0 + i * 0.25, i + 1])]);

window.cues = [
  { t: T.click1, s: "click" },
  ...Array.from({ length: 8 }, (_, i) => ({ t: T.type0 + i * 0.25, s: "key", gain: 0.8 })),
  { t: T.scan, s: "click" }, { t: T.scan, s: "swipe", gain: 0.7 },
  ...SZ.card.map((_, i) => ({ t: T.cards0 + i * 0.125, s: "slot", gain: 0.7 })),
];

window.seek = (t) => {
  // container morph: search bar → results frame (overdamped, lands on the downbeat at 4.0)
  const m = heavy(t - T.scan, 9);
  const bx = lerp(BAR0.x, FRAME.x, m), by = lerp(BAR0.y, FRAME.y, m);
  const bw = lerp(SZ.bar[0] * S0, FRAME.w, m), bh = lerp(SZ.bar[1] * S0, FRAME.h, m);
  Object.assign(box.style, { width: bw + "px", height: bh + "px", borderRadius: lerp(24, 32, m) + "px" });
  place(box, bx, by);

  // the search bar rides along into the top-left of the frame
  const sb = lerp(S0, SB, m);
  place(bar, lerp(0, PAD, m), lerp(0, PAD, m), sb);
  const k = typed(t);
  barImgs.forEach((im, i) => (im.style.visibility = i === k ? "visible" : "hidden"));

  // scanning strip wipes in under the bar, then the results header replaces it (vertical wipe, no fades)
  const yHead = PAD + SZ.bar[1] * SB + 24;
  const scanIn = spring(t - (T.scan + 0.15), 20), scanOut = spring(t - T.scanDone, 22);
  scanWrap.style.height = SZ.scan[1] * clamp(scanIn - scanOut) + "px";
  scanWrap.style.visibility = t > T.scan ? "visible" : "hidden";
  place(scanWrap, PAD, yHead, SH);
  const headIn = spring(t - T.scanDone, 22);
  head.style.height = SZ.head[1] * headIn + "px";
  place(head, PAD, yHead + SZ.scan[1] * SH * (1 - headIn) * 0, SH);

  // five cards build at the same time, staggered on 16ths: each wipes open while sliding into its slot
  cards.forEach((c, i) => {
    const k2 = spring(t - (T.cards0 + i * 0.125), 16);
    const [w, h] = SZ.card[i];
    c.style.visibility = k2 > 0 ? "visible" : "hidden";
    c.style.clipPath = `inset(0 0 ${(1 - k2) * 100}% 0 round 16px)`;
    place(c, slots[i].x - FRAME.x, slots[i].y - FRAME.y + (1 - k2) * 60, SC);
    c.style.width = w + "px"; c.style.height = h + "px";
  });

  // cursor: field → (type) → Scan button → first card
  const fieldX = BAR0.x + 260 * S0, fieldY = BAR0.y + 44 * S0, btnX = BAR0.x + 560 * S0, btnY = BAR0.y + 36 * S0;
  const card0 = { x: lerp(BAR0.x, FRAME.x, 1) + 0 + slots[0].x - FRAME.x + 200 * SC, y: slots[0].y + 50 * SC };
  const c = cursor(t, [[0, 1540, 1010], [0.55, fieldX, fieldY, 0.95], [2.9, fieldX + 40, fieldY + 30], [3.45, btnX, btnY, 0.55], [5.6, card0.x, card0.y]]);
  place(cur, c.x - 3, c.y - 2);
  // click feedback ring: 0.25 s shrinking outline at each click
  const clicks = [T.click1, T.scan];
  const lastClick = clicks.filter((x) => x <= t).pop();
  const rk = lastClick === undefined ? 1 : ramp(t, lastClick, 0.25);
  ring.style.visibility = rk < 1 ? "visible" : "hidden";
  ring.style.opacity = 1 - rk;
  place(ring, c.x - 22, c.y - 22, lerp(1.2, 0.6, rk));
};

// wait for every image before the renderer starts
window.ready = Promise.all([...document.images].map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => document.fonts.ready);
window.seek(0);
