// FinderLead — 30 s film as a pure function of time. window.seek(t) places everything; window.cues lists SFX hits.
// One container never cuts: it morphs between states while a cursor clicks the real (captured) buttons.
import { spring, heavy, lerp, clamp, step } from "./lib/motion.js";

const M = await (await fetch("./assets/manifest.json")).json();
const BX = M.boxes;
M.brand = await (await fetch("./assets/brand.json")).json();
const DUR = 30;
const stage = document.getElementById("stage");
const el = (tag, cls, parent = stage) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };
const img = (name, parent, w) => { const i = el("img", "ui", parent); i.src = `./assets/${name}.png`; if (w) i.style.width = w + "px"; return i; };
const place = (e, x, y, s = 1) => { e.style.transform = `translate(${x}px, ${y}px) scale(${s})`; };
const show = (e, on) => { e.style.visibility = on ? "visible" : "hidden"; };
const center = (b) => [b.x + b.w / 2, b.y + b.h / 2];

/* ------------------------------------------------------------------ timeline (seconds, 120 BPM: beat 0.5, bar 2) */
const T = {
  clickField: 0.75, type0: 1.0, clickScan: 2.0, scanIn: 2.15, results: 2.6,
  act1: 4.0, clickCard: 5.75, detail: 6.0, clickEditor: 7.5, editor: 8.0,
  clickBlue: 10.0, wide: 11.0, clickFont: 12.25, pickFont: 13.0, clickPublish: 14.5, share: 15.5, clickCopy: 16.5,
  leads: 17.0, paid: 17.5, s1open: 18.5, s1: 19.0, s2open: 19.5, s2: 20.0, s3open: 20.5, s3: 21.0,
  zoom: 21.5, lockup: 24.0, loop: 28.0, cycle: [25.5, 26.5, 27.25],
};

/* ------------------------------------------------------------------ container rects [x, y, w, h, radius] */
const S0 = 1.6;
const R = {
  bar: [(1920 - 606 * S0) / 2, (1080 - 70 * S0) / 2, 606 * S0, 70 * S0, 26],
  results: [160, 90, 1600, 900, 32],
  resultsSide: [760, 242, 1060, 1060 * 900 / 1600, 28],
  detail: [1000, 82, 705 * 1.1, 817 * 1.1, 28],
  editorSide: [760, 209, 1060, 1060 * 900 / 1440, 24],
  editorWide: [160, 40, 1600, 1000, 28],
  share: [190, 495, 1540, 41 * 2.2, 45],
  leads: [160, 430, 1600, 277 * 1.25, 28],
  lockup: [380, 290, 1160, 1160 * 0.42, 40],
  leadsZoom: [960 - 717 * 1.42, 390, 1280 * 1.42, 277 * 1.42, 32],
};
const RECTS = [[0, R.bar], [T.clickScan, R.results], [T.act1, R.resultsSide], [T.detail, R.detail], [T.editor, R.editorSide],
  [T.wide, R.editorWide], [T.share, R.share], [T.leads, R.leads], [T.zoom, R.leadsZoom, 2.1], [T.lockup, R.lockup], [T.loop, R.bar]];
function rectAt(t) {
  let r = RECTS[0][1];
  for (let i = 1; i < RECTS.length; i++) { const [ti, ri, wn = 10.5] = RECTS[i]; if (t < ti) break; const k = wn < 5 ? spring(t - ti, wn) : heavy(t - ti, wn); r = r.map((v, j) => lerp(v, ri[j], k)); }
  return r;
}

/* ------------------------------------------------------------------ content wipes (masks + short travel, never fades) */
const wipe = (e, t, tin, tout, travel = 28) => {
  const kin = tin == null ? 1 : spring(t - tin, 20), kout = tout == null ? 0 : spring(t - tout, 24);
  const vis = (tin == null || t >= tin) && kout < 0.999;
  show(e, vis);
  e.style.clipPath = `inset(${kout * 100}% 0 ${(1 - kin) * 100}% 0)`;
  return (1 - kin) * travel - kout * travel;
};

/* ------------------------------------------------------------------ stage elements */
const box = el("div", "abs"); box.id = "box";

// group: search → results (design 1600×900)
const gSearch = el("div", "abs", box); Object.assign(gSearch.style, { width: "1600px", height: "900px" });
const BAR_STATES = ["search-empty", ...Array.from({ length: 8 }, (_, i) => `search-type-${String(i + 1).padStart(2, "0")}`)];
const bar = el("div", "abs", gSearch); const barImgs = BAR_STATES.map((n) => { const i = img(n, bar, 606); i.style.position = "absolute"; return i; });
const scanWrap = el("div", "abs clip", gSearch); scanWrap.style.width = "1232px"; scanWrap.style.borderRadius = "24px"; img("scanning", scanWrap, 1232);
const head = el("div", "abs clip", gSearch); head.style.width = "1232px"; img("results-head", head, 1232);
const CARD_H = [138, 161, 161, 138, 138];
const cards = CARD_H.map((h, i) => { const c = el("div", "abs clip", gSearch); Object.assign(c.style, { width: "503px", height: h + "px", borderRadius: "16px" }); img(`card-${i}`, c, 503); return c; });
const PAD = 48, SB = 1.1, SH = 1.15, SC = 1.3;
const yHead = PAD + 70 * SB + 24, gridY = yHead + 76 * SH + 28;
const slots = (() => { const y = [gridY, gridY]; return CARD_H.map((h, i) => { const c = i % 2; const s = { x: PAD + c * (503 * SC + 32), y: y[c] }; y[c] += h * SC + 18; return s; }); })();

// group: lead detail (design 705×817)
const gDetail = el("div", "abs", box); Object.assign(gDetail.style, { width: "705px", height: "817px" }); img("detail-website", gDetail, 705);
// group: editor (design 1440×900) with recolour / font / published layers
const gEditor = el("div", "abs", box); Object.assign(gEditor.style, { width: "1440px", height: "900px" });
const edBase = img("editor", gEditor, 1440);
const edBlue = img("editor-recolor", gEditor, 1440); edBlue.style.position = "absolute"; edBlue.style.left = edBlue.style.top = "0";
const edFont = img("editor-font", gEditor, 1440); edFont.style.position = "absolute"; edFont.style.left = edFont.style.top = "0";
const edPub = img("editor-published", gEditor, 1440); edPub.style.position = "absolute"; edPub.style.left = edPub.style.top = "0";
const fontMenu = el("div", "abs clip", gEditor); img("font-menu", fontMenu, 327); fontMenu.style.borderRadius = "16px";
// group: share link (crop of the real "Website is online" bar)
const gShare = el("div", "abs clip", box); Object.assign(gShare.style, { width: "700px", height: "41px" });
const shareImg = img("editor-published", gShare, 1440); shareImg.style.marginTop = `-${BX["published.bar"].y}px`;
// group: my leads (design 1280×277)
const gLeads = el("div", "abs", box); Object.assign(gLeads.style, { width: "1280px", height: "277px" });
const STAT = ["new", "contacted", "offer", "won"];
const pipes = STAT.map((s) => { const i = img(`pipeline-${s}`, gLeads, 1232); i.style.position = "absolute"; i.style.left = "24px"; i.style.top = "24px"; return i; });
const rows = STAT.map((s) => { const i = img(`lead-${s}`, gLeads, 1232); i.style.position = "absolute"; i.style.left = "24px"; i.style.top = "150px"; return i; });
const statusMenu = el("div", "abs clip"); img("status-menu", statusMenu, 180); statusMenu.style.borderRadius = "16px"; statusMenu.style.zIndex = 5;
// group: lockup
const gLock = el("div", "abs", box); Object.assign(gLock.style, { width: "1000px", height: "420px" });
const { WORDMARK_VIEWBOX, WORDMARK_INK, WORDMARK_GLINT } = M.brand;
gLock.innerHTML = `
  <div class="lk" style="position:absolute;left:0;right:0;top:92px;display:flex;justify-content:center"><div class="m"><svg viewBox="${WORDMARK_VIEWBOX}" style="height:104px;width:auto;display:block"><path d="${WORDMARK_INK}" fill="#0B0B0C" fill-rule="evenodd"/><path d="${WORDMARK_GLINT}" fill="#2B8FE0"/></svg></div></div>
  <div class="lk cap" style="position:absolute;left:0;right:0;top:236px;text-align:center;font-size:44px"><span class="m">Don’t wait for clients.</span> <span class="m rot" style="height:1.15em;vertical-align:bottom;overflow:hidden;position:relative"><span class="rr" style="display:block"><em style="color:#2B8FE0;display:block;width:max-content">Scan for them.</em><em style="color:#2B8FE0;display:block;width:max-content">Build for them.</em><em style="color:#2B8FE0;display:block;width:max-content">Get paid.</em><em style="color:#2B8FE0;display:block;width:max-content">Scan for them.</em></span></span></div>
  <div class="lk" style="position:absolute;left:0;right:0;top:318px;text-align:center;font:500 24px ui-monospace,Menlo,monospace;color:#6B6860"><span class="m">finderlead.vercel.app</span></div>`;
const lockParts = [...gLock.querySelectorAll(".lk")];
lockParts.forEach((p) => { p.style.overflow = "hidden"; p.querySelectorAll(".m").forEach((m) => (m.style.display = "inline-block")); });

// captions on the canvas (left / top), each word rises out of a mask
const caption = (html, x, y, size = 112) => {
  const c = el("div", "abs cap"); c.style.fontSize = size + "px"; c.style.lineHeight = "1.02"; place(c, x, y);
  c.innerHTML = html; const words = [...c.querySelectorAll("i")];
  words.forEach((w) => { const m = document.createElement("span"); m.style.cssText = "display:inline-block;overflow:hidden;vertical-align:bottom;padding:0 .04em .12em"; w.replaceWith(m); m.appendChild(w); w.style.cssText = "display:inline-block;font-style:normal"; });
  return { c, words };
};
const capScan = caption(`<i>Scan</i><br><i>for</i> <i><em style="color:#2B8FE0">them.</em></i>`, 120, 380);
const capBuild = caption(`<i>Build</i><br><i>for</i> <i><em style="color:#2B8FE0">them.</em></i>`, 120, 380);
const capPaid = caption(`<i>Get</i> <i><em style="color:#2B8FE0">paid.</em></i>`, 160, 200, 128);
const words = (cap, t, tin, tout, stepS = 0.25) => cap.words.forEach((w, i) => {
  const kin = spring(t - (tin + i * stepS), 17), kout = spring(t - (tout + i * 0.06), 22);
  w.style.transform = `translateY(${(1 - kin) * 112 - kout * 112}%)`;
  show(cap.c, t >= tin && kout < 0.999);
});

// cursor + click ring
const cur = el("div", "abs"); cur.style.zIndex = 20;
cur.innerHTML = `<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 27 L9.5 21 L14 31.5 L18.5 29.5 L14 19.5 L23 19.5 Z" fill="#0B0B0C" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;
const ring = el("div", "abs"); Object.assign(ring.style, { width: "44px", height: "44px", border: "2px solid #0B0B0C", borderRadius: "50%", zIndex: 19 });

/* ------------------------------------------------------------------ cursor targets (computed from the final rects) */
const inRect = (r, dw, bx) => { const s = r[2] / dw; return [r[0] + (bx.x + bx.w / 2) * s, r[1] + (bx.y + bx.h / 2) * s]; };
const P = {
  start: [1540, 1010],
  field: [R.bar[0] + (BX["bar.location"].x + 40) * S0, R.bar[1] + (BX["bar.location"].y + 12) * S0],
  scan: [R.bar[0] + (BX["bar.scan"].x + 60) * S0, R.bar[1] + (BX["bar.scan"].y + 28) * S0],
  card: (() => { const s = R.resultsSide[2] / 1600; return [R.resultsSide[0] + (slots[0].x + 220 * SC) * s, R.resultsSide[1] + (slots[0].y + 60 * SC) * s]; })(),
  openEditor: inRect(R.detail, 705, BX["detail.openEditor"]),
  blue: inRect(R.editorSide, 1440, BX["editor.blue"]),
  font: inRect(R.editorWide, 1440, BX["editor.font"]),
  grotesk: inRect(R.editorWide, 1440, { x: BX["editor.fontMenu"].x + BX["fontmenu.spaceGrotesk"].x, y: BX["editor.fontMenu"].y + BX["fontmenu.spaceGrotesk"].y, w: BX["fontmenu.spaceGrotesk"].w * 0.5, h: BX["fontmenu.spaceGrotesk"].h }),
  publish: inRect(R.editorWide, 1440, BX["editor.publish"]),
  copy: (() => { const s = R.share[2] / 700, b = BX["published.copy"]; return [R.share[0] + (b.x + b.w / 2) * s, R.share[1] + (b.y - BX["published.bar"].y + b.h / 2) * s]; })(),
  status: inRect(R.leads, 1280, { ...BX["lead.status"], x: BX["lead.status"].x + 24, y: BX["lead.status"].y + 150 }),
  opt: (k) => inRect(R.leads, 1280, { x: 24 + BX["lead.menu"].x + BX[`statusmenu.${k}`].x, y: 150 + BX["lead.menu"].y + BX[`statusmenu.${k}`].y, w: 90, h: BX[`statusmenu.${k}`].h }),
};
// [arrive-by time, x, y]; the cursor leaves the previous point `lead` seconds before arriving
const PATH = [
  [0, ...P.start], [0.62, ...P.field], [1.85, ...P.scan], [2.7, P.scan[0] + 60, P.scan[1] + 160],
  [5.6, ...P.card], [7.35, ...P.openEditor], [9.85, ...P.blue], [12.1, ...P.font], [12.85, ...P.grotesk],
  [14.35, ...P.publish], [16.35, ...P.copy], [18.35, ...P.status], [18.85, ...P.opt("contacted")], [19.35, ...P.status],
  [19.85, ...P.opt("offer")], [20.35, ...P.status], [20.85, ...P.opt("won")], [22.6, ...P.start],
];
const CLICKS = [T.clickField, T.clickScan, T.clickCard, T.clickEditor, T.clickBlue, T.clickFont, T.pickFont, T.clickPublish, T.clickCopy, T.s1open, T.s1, T.s2open, T.s2, T.s3open, T.s3];
function cursorAt(t) {
  let [x, y] = PATH[0].slice(1);
  for (let i = 1; i < PATH.length; i++) {
    const [ta, xa, ya] = PATH[i], dist = Math.hypot(xa - x, ya - y), lead = clamp(0.25 + dist / 2600, 0.3, 0.6);
    if (t < ta - lead) break;
    const k = heavy(t - (ta - lead), 7 / lead, 1.05);
    x = lerp(x, xa, k); y = lerp(y, ya, k);
  }
  return [x, y];
}

/* ------------------------------------------------------------------ SFX cues */
const typedAt = (i) => T.type0 + i * 0.125;
window.cues = [
  ...CLICKS.map((t) => ({ t, s: "click", gain: 0.9 })),
  ...Array.from({ length: 8 }, (_, i) => ({ t: typedAt(i), s: "key", gain: 0.75 })),
  ...[T.clickScan, T.act1, T.detail, T.editor, T.wide, T.share, T.leads, T.lockup, T.loop].map((t) => ({ t, s: "swipe", gain: 0.55 })),
  ...CARD_H.map((_, i) => ({ t: T.results + i * 0.125, s: "slot", gain: 0.65 })),
  ...[T.clickFont, T.s1open, T.s2open, T.s3open].map((t) => ({ t: t + 0.03, s: "pop", gain: 0.5 })),
  { t: T.clickCopy + 0.04, s: "pop", gain: 0.7 }, { t: T.s3 + 0.02, s: "bell", gain: 0.8 },
];

/* ------------------------------------------------------------------ seek */
window.seek = (t) => {
  if (t >= DUR) t -= DUR; // the film loops: seek(30) === seek(0)
  const [x, y, w, h, r] = rectAt(t);
  Object.assign(box.style, { width: w + "px", height: h + "px", borderRadius: r + "px" });
  place(box, x, y);

  // --- search → results group
  const m = heavy(t - T.clickScan, 9), shrink = heavy(t - T.act1, 10.5);
  const gs = lerp(1, R.resultsSide[2] / 1600, shrink);
  const inLoop = t >= T.loop;
  const dyS = inLoop ? wipe(gSearch, t, T.loop + 0.15, null) : wipe(gSearch, t, null, T.detail);
  place(gSearch, 0, dyS, inLoop ? 1 : gs);
  place(bar, lerp(0, PAD, inLoop ? 0 : m), lerp(0, PAD, inLoop ? 0 : m), lerp(S0, SB, inLoop ? 0 : m));
  const typed = step(t, [[0, 0], ...Array.from({ length: 8 }, (_, i) => [typedAt(i), i + 1]), [T.loop, 0]]);
  barImgs.forEach((im, i) => show(im, i === typed));
  const scanK = clamp(spring(t - T.scanIn, 20) - spring(t - T.results, 22));
  scanWrap.style.height = 66 * scanK + "px"; show(scanWrap, !inLoop && t > T.scanIn && scanK > 0.001); place(scanWrap, PAD, yHead, SH);
  const headK = spring(t - T.results, 22); head.style.height = 76 * headK + "px"; show(head, !inLoop && headK > 0.001); place(head, PAD, yHead, SH);
  cards.forEach((c, i) => {
    const k = spring(t - (T.results + i * 0.125), 16);
    show(c, !inLoop && k > 0.001);
    c.style.clipPath = `inset(0 0 ${(1 - k) * 100}% 0 round 16px)`;
    place(c, slots[i].x, slots[i].y + (1 - k) * 60, SC);
  });

  // --- detail
  const dyD = wipe(gDetail, t, T.detail + 0.12, T.editor);
  place(gDetail, 0, dyD, w / 705);

  // --- editor (+ recolour circle, font wipe, menu, publish)
  const dyE = wipe(gEditor, t, T.editor + 0.12, T.share);
  place(gEditor, 0, dyE, w / 1440);
  const blueK = spring(t - T.clickBlue, 9);
  const bc = center(BX["editor.blue"]);
  edBlue.style.clipPath = `circle(${blueK * 1800}px at ${bc[0]}px ${bc[1]}px)`; show(edBlue, t >= T.clickBlue);
  const fontK = spring(t - T.pickFont, 11);
  edFont.style.clipPath = `inset(0 ${(1 - fontK) * 100}% 0 0)`; show(edFont, t >= T.pickFont);
  const pubK = spring(t - (T.clickPublish + 0.08), 14);
  edPub.style.clipPath = `inset(0 0 ${(1 - pubK) * 100}% 0)`; show(edPub, t >= T.clickPublish + 0.08);
  const fmIn = spring(t - (T.clickFont + 0.03), 24), fmOut = spring(t - (T.pickFont + 0.05), 30);
  fontMenu.style.clipPath = `inset(0 0 ${(1 - fmIn + fmOut) * 100}% 0 round 16px)`;
  show(fontMenu, t >= T.clickFont && fmOut < 0.999); place(fontMenu, BX["editor.fontMenu"].x, BX["editor.fontMenu"].y);

  // --- share pill
  const dySh = wipe(gShare, t, T.share + 0.12, T.leads, 10);
  place(gShare, 0, dySh, w / 700);

  // --- leads + status steps
  const dyL = wipe(gLeads, t, T.leads + 0.12, T.lockup);
  place(gLeads, 0, dyL, w / 1280);
  const st = step(t, [[0, 0], [T.s1, 1], [T.s2, 2], [T.s3, 3]]);
  const stK = spring(t - [0, T.s1, T.s2, T.s3][st], 18);
  [pipes, rows].forEach((arr) => arr.forEach((im, i) => {
    show(im, i === st || (i === st - 1 && stK < 1));
    im.style.zIndex = i === st ? 2 : 1;
    if (i === st && st > 0) im.style.clipPath = `inset(0 ${(1 - stK) * 100}% 0 0)`; else im.style.clipPath = "none";
  }));
  const opens = [[T.s1open, T.s1], [T.s2open, T.s2], [T.s3open, T.s3]];
  const o = opens.find(([a, b]) => t >= a && t < b + 0.25);
  if (o) {
    const k = spring(t - (o[0] + 0.03), 24) - spring(t - (o[1] + 0.03), 30);
    show(statusMenu, k > 0.001); statusMenu.style.clipPath = `inset(0 0 ${(1 - clamp(k)) * 100}% 0 round 16px)`;
    const s = w / 1280; place(statusMenu, x + (24 + BX["lead.menu"].x) * s, y + (150 + BX["lead.menu"].y) * s, s);
  } else show(statusMenu, false);

  // --- lockup: wordmark, tagline, url rise in on beats
  const lockVis = t >= T.lockup && t < T.loop + 0.6;
  show(gLock, lockVis); place(gLock, 0, 0, w / 1000);
  lockParts.forEach((p, i) => {
    const kin = spring(t - (T.lockup + 0.25 + i * 0.5), 15), kout = spring(t - (T.loop + i * 0.04), 24);
    p.querySelectorAll(".m").forEach((m, j) => { m.style.transform = `translateY(${(1 - spring(t - (T.lockup + 0.25 + i * 0.5 + j * 0.25), 15)) * 110 - kout * 110}%)`; });
    p.style.visibility = kin > 0.001 && kout < 0.999 ? "visible" : "hidden";
  });

  // tagline cycles through the three acts on the beat (a slot-machine roll, springs only)
  const rr = gLock.querySelector(".rr");
  const roll = T.cycle.reduce((a, c) => a + spring(t - c, 16), 0);
  rr.style.transform = `translateY(${-roll * 100 / 4}%)`;
  const ws = [...rr.children].map((e) => e.scrollWidth), i0 = Math.min(3, Math.floor(roll)), fr = roll - i0;
  gLock.querySelector(".rot").style.width = lerp(ws[i0], ws[Math.min(3, i0 + 1)], fr) + "px";

  // --- captions
  words(capScan, t, T.act1, T.clickEditor + 0.25);
  words(capBuild, t, T.editor, T.wide - 0.25);
  words(capPaid, t, T.paid, T.lockup - 0.25);

  // --- cursor
  const [cx, cy] = cursorAt(t);
  place(cur, cx - 3, cy - 2);
  const last = CLICKS.filter((c) => c <= t).pop();
  const rk = last === undefined ? 1 : clamp((t - last) / 0.28);
  const rs = lerp(1.15, 0.55, rk);
  show(ring, rk < 1); ring.style.opacity = String(1 - rk); place(ring, cx - 22 * rs, cy - 22 * rs, rs);
  cur.style.transform += rk < 0.35 ? " scale(0.92)" : "";
};

window.ready = Promise.all([...document.images].map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => document.fonts.ready);
window.seek(0);
