// FinderLead launch video — 40 s, Silicon Valley style. Pure function of time: window.seek(t).
// Edit points that matter (the three drops) come from the measured track (audio/launch.wav.beats.json),
// snapped to the beat grid, so picture and music stay locked even if the track changes.
import { spring, heavy, lerp, clamp, inOut } from "../lib/motion.js";

const M = await (await fetch("./assets-dark/manifest.json")).json();
const BX = M.boxes;
const BRAND = await (await fetch("./assets/brand.json")).json();
const BEATS = await (await fetch("./audio/launch.wav.beats.json")).json();
const BEAT = BEATS.beat_seconds;
const snap = (x) => Math.round(x / BEAT) * BEAT;
const [D1, D2, D3] = BEATS.hits.slice(0, 3).map((h) => snap(h + 0.04)); // 4.0, 18.0, 35.0
const DUR = 40;

const stage = document.getElementById("stage");
const VERT = new URLSearchParams(location.search).get("format") === "vertical";
const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080;
const G = VERT ? 0.64 : 1;   // screens are scaled down for the phone frame
const TS = VERT ? 0.62 : 1;  // title size factor
stage.style.width = W + "px"; stage.style.height = H + "px";
const el = (tag, cls, parent = stage, css = "") => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) e.style.cssText = css; parent.appendChild(e); return e; };
const show = (e, on) => { e.style.visibility = on ? "visible" : "hidden"; };
const SRC = (n) => `./assets-dark/${n}.png`;

/* ------------------------------------------------------------------ shots (hard cuts on the beat) */
const shots = [];
const shot = (t0, t1, build) => { const root = el("div", "shot"); shots.push({ t0, t1, root, draw: build(root) }); };

// Title card: words sharpen out of a blur one after another, the block keeps drifting forward.
const words = (txt) => txt.split(" ").map((w) => (w.startsWith("*") ? `<span class="w"><em>${w.replace(/\*/g, "")}</em></span>` : `<span class="w">${w}</span>`)).join(" ");
function title(t0, t1, text, { size = 150, sub = "", subAt = 0.35 } = {}) {
  shot(t0, t1, (root) => {
    const d = el("div", "title", root); d.style.fontSize = size * TS + "px"; d.style.padding = "0 72px"; d.innerHTML = words(text);
    const ws = [...d.querySelectorAll(".w")];
    const s = sub ? el("div", "sub", root, `top:calc(50% + ${size * TS * (VERT ? 1.25 : 0.75)}px);font-size:${VERT ? 32 : 30}px;padding:0 80px`) : null;
    if (s) s.textContent = sub;
    return (lt) => {
      d.style.transform = `translateY(-50%) scale(${1 + lt * 0.025})`;
      ws.forEach((w, i) => { const k = spring(lt - i * 0.055, 24); w.style.transform = `translateY(${(1 - k) * 0.28}em) scale(${lerp(1.12, 1, k)})`; w.style.filter = `blur(${(1 - k) * 16}px)`; w.style.opacity = String(clamp(k * 3)); });
      if (s) { const k = spring(lt - subAt, 18); s.style.opacity = String(k); s.style.transform = `translateY(${(1 - k) * 14}px)`; }
    };
  });
}

// A real UI crop on a floating 3D "screen". crop = [x, y, w, h] in CSS px of the capture; width = on-screen px.
function screen(root, name, crop, width) {
  const [cx, cy, cw, ch] = crop, s = width / cw, iw = M[name]?.w ?? 1440;
  const scr = el("div", "screen", root), face = el("div", "face", scr, `width:${width}px;height:${ch * s}px;position:relative`);
  const im = el("img", "", face, `position:absolute;left:${-cx * s}px;top:${-cy * s}px;width:${iw * s}px;display:block`); im.src = SRC(name);
  return { scr, face, s, w: width, h: ch * s, img: im };
}
// on the phone frame every screen is scaled to fill ~1000 px of width (wide UIs shrink, small crops do not)
const fitG = (scr) => (VERT ? Math.min(1, 1000 / (scr.firstChild?.offsetWidth || 1000)) : 1);
// camera: from → to over the shot with an ease, plus a short "punch" at the cut
function cam(scr, lt, dur, a, b) {
  const k = inOut(clamp(lt / dur)), p = spring(lt, 15);
  const v = (key, d = 0) => lerp(a[key] ?? d, b[key] ?? d, k);
  scr.style.transform = `translate(-50%, -50%) translate3d(${v("x")}px, ${v("y")}px, ${v("z")}px) rotateX(${v("rx")}deg) rotateY(${v("ry")}deg) rotateZ(${v("rz")}deg) scale(${v("s", 1) * fitG(scr) * lerp(0.94, 1, p)})`;
}
// layer swapped inside a face (same crop), revealed with a clip
function layer(sc, name, crop) {
  const [cx, cy] = crop, iw = M[name]?.w ?? 1440;
  const im = el("img", "", sc.face, `position:absolute;left:${-cx * sc.s}px;top:${-cy * sc.s}px;width:${iw * sc.s}px;display:block;visibility:hidden`); im.src = SRC(name);
  return im;
}
const CURSOR_SVG = `<svg width="34" height="38" viewBox="0 0 30 34"><path d="M3 2 L3 27 L9.5 21 L14 31.5 L18.5 29.5 L14 19.5 L23 19.5 Z" fill="#fff" stroke="#0B0B0C" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function pointer(parent) { const c = el("div", "", parent, "position:absolute;left:0;top:0;z-index:5"); c.innerHTML = CURSOR_SVG; return c; }
// cursor path inside a face: pts = [[lt, x, y]], click times flash a slight press
function drive(c, lt, pts, clicks = []) {
  let [x, y] = pts[0].slice(1);
  for (let i = 1; i < pts.length; i++) { const [ta, xa, ya] = pts[i]; if (lt < ta - 0.4) break; const k = heavy(lt - (ta - 0.4), 15, 1.05); x = lerp(x, xa, k); y = lerp(y, ya, k); }
  const press = clicks.some((t) => lt >= t && lt < t + 0.1);
  c.style.transform = `translate(${x - 3}px, ${y - 2}px) scale(${press ? 0.88 : 1})`;
}
const centerOf = (b, s, dx = 0, dy = 0) => [(b.x + b.w / 2 - dx) * s, (b.y + b.h / 2 - dy) * s];

/* ------------------------------------------------------------------ 0–D1: cold open */
title(0, 1, "Every city.");
title(1, 2, "Thousands of businesses.", { size: 128 });
title(2, 2.5, "Most of them");
title(2.5, 3, "have *no* *website.*");
shot(3, D1, (root) => {
  const sc = screen(root, "hero-lens", [0, 0, M["hero-lens"].w, M["hero-lens"].h], 860);
  const t = el("div", "sub", root, "bottom:120px;font:700 54px Outfit;color:#F5F5F7;letter-spacing:-.02em"); t.textContent = "Until now.";
  return (lt) => { cam(sc.scr, lt, 1, { rx: 26, ry: -22, z: -260, s: 0.92 }, { rx: 10, ry: -6, z: 0, s: 1.02 }); const k = spring(lt - 0.5, 20); t.style.opacity = String(k); t.style.filter = `blur(${(1 - k) * 10}px)`; };
});

/* ------------------------------------------------------------------ D1: logo drop */
shot(D1, 6, (root) => {
  const w = el("div", "", root, "position:absolute;left:50%;top:50%");
  w.innerHTML = `<svg viewBox="${BRAND.WORDMARK_VIEWBOX}" style="width:${VERT ? 900 : 1120}px;display:block"><path d="${BRAND.WORDMARK_INK}" fill="#F5F5F7" fill-rule="evenodd"/><path d="${BRAND.WORDMARK_GLINT}" fill="#2B8FE0"/></svg>`;
  const sub = el("div", "sub", root, `top:calc(50% + ${VERT ? 130 : 170}px);font-size:34px;padding:0 90px`);
  sub.innerHTML = `Find businesses without a website. <span style="color:#F5F5F7">Before anyone else.</span>`;
  return (lt) => {
    const k = heavy(lt, 12);
    w.style.transform = `translate(-50%, -62%) scale(${lerp(1.35, 1, k) + lt * 0.015})`; w.style.filter = `blur(${(1 - k) * 18}px)`;
    const ks = spring(lt - 1.0, 16); sub.style.opacity = String(ks); sub.style.transform = `translateY(${(1 - ks) * 16}px)`;
  };
});

/* ------------------------------------------------------------------ Scan */
title(6, 7, "Scan *any* city.", { sub: "41 categories. Any town on Google Maps." });
shot(7, 10, (root) => {
  // a dark results canvas (1600×900) built from real captures, on a tilted screen
  const scr = el("div", "screen", root), face = el("div", "face", scr, "width:1600px;height:900px;position:relative;background:#07070A");
  const put = (name, w, css = "") => { const i = el("img", "", face, `position:absolute;left:0;top:0;width:${w}px;transform-origin:0 0;${css}`); i.src = SRC(name); return i; };
  const BARS = ["search-empty", ...Array.from({ length: 8 }, (_, i) => `search-type-${String(i + 1).padStart(2, "0")}`)].map((n) => put(n, 606));
  const scanImg = el("div", "", face, "position:absolute;left:0;top:0;width:1232px;overflow:hidden;transform-origin:0 0;border-radius:22px"); const si = el("img", "", scanImg, "width:1232px;display:block"); si.src = SRC("scanning");
  const head = el("div", "", face, "position:absolute;left:0;top:0;width:1232px;overflow:hidden;transform-origin:0 0"); const hi = el("img", "", head, "width:1232px;display:block"); hi.src = SRC("results-head");
  const H = [138, 161, 161, 138, 138], SC = 1.3, PAD = 48, yHead = PAD + 77 + 24, gridY = yHead + 87 + 28;
  const slots = (() => { const y = [gridY, gridY]; return H.map((h, i) => { const c = i % 2; const s = { x: PAD + c * (503 * SC + 32), y: y[c] }; y[c] += h * SC + 18; return s; }); })();
  const cards = H.map((h, i) => { const d = el("div", "", face, `position:absolute;left:0;top:0;width:503px;height:${h}px;overflow:hidden;border-radius:16px;transform-origin:0 0`); const im = el("img", "", d, "width:503px;display:block"); im.src = SRC(`card-${i}`); return d; });
  const c = pointer(face);
  const S0 = 1.6, B0 = [(1600 - 606 * S0) / 2, (900 - 70 * S0) / 2];
  const field = [B0[0] + (BX["bar.location"].x + 40) * S0, B0[1] + (BX["bar.location"].y + 12) * S0];
  const scan = [B0[0] + (BX["bar.scan"].x + 60) * S0, B0[1] + (BX["bar.scan"].y + 28) * S0];
  const tScan = 1.5;
  return (lt) => {
    const m = heavy(lt - tScan, 9), pull = heavy(lt - tScan, 6);
    cam(scr, lt, 3, { rx: 14, ry: 12, z: 0, s: 1 }, { rx: 8, ry: -8, z: 0, s: 1 });
    face.style.transformOrigin = "50% 50%"; face.style.transform = `scale(${lerp(VERT ? 1.55 : 1.5, VERT ? 1.0 : 0.9, pull)})`;
    const typed = Math.max(0, Math.min(8, Math.floor((lt - 0.25) / 0.125) + 1));
    BARS.forEach((b, i) => { show(b, i === typed); b.style.transform = `translate(${lerp(B0[0], PAD, m)}px, ${lerp(B0[1], PAD, m)}px) scale(${lerp(S0, 1.1, m)})`; });
    const sk = clamp(spring(lt - tScan - 0.1, 22) - spring(lt - tScan - 0.55, 24));
    scanImg.style.height = 66 * sk + "px"; show(scanImg, sk > 0.001); scanImg.style.transform = `translate(${PAD}px, ${yHead}px) scale(1.15)`;
    const hk = spring(lt - tScan - 0.55, 22); head.style.height = 76 * hk + "px"; show(head, hk > 0.001); head.style.transform = `translate(${PAD}px, ${yHead}px) scale(1.15)`;
    cards.forEach((d, i) => { const k = spring(lt - (tScan + 0.6 + i * 0.125), 16); show(d, k > 0.001); d.style.clipPath = `inset(0 0 ${(1 - k) * 100}% 0 round 16px)`; d.style.transform = `translate(${slots[i].x}px, ${slots[i].y + (1 - k) * 70}px) scale(${SC})`; });
    drive(c, lt, [[0, 1500, 860], [0.2, ...field], [1.3, ...scan], [2.6, scan[0] + 40, scan[1] + 260]], [0.2, tScan]);
  };
});

/* ------------------------------------------------------------------ Only without a website */
title(10, 11, "Only the ones *without* *a* *website.*", { size: 116 });
shot(11, 12.5, (root) => {
  const sc = screen(root, "results-head", [820, 0, 412, 76], 1320);
  return (lt) => cam(sc.scr, lt, 1.5, { rx: -14, ry: -18, z: -80, s: 0.95 }, { rx: -4, ry: 6, z: 60, s: 1.04 });
});
shot(12.5, 14, (root) => {
  const sc = screen(root, "card-0", [0, 0, 503, 138], 1360);
  return (lt) => cam(sc.scr, lt, 1.5, { rx: 16, ry: 20, z: 0, s: 0.95, y: 20 }, { rx: 6, ry: -10, z: 80, s: 1.02, y: -10 });
});

/* ------------------------------------------------------------------ Ranked */
title(14, 15, "Ranked by who's *ready* *to* *buy.*", { size: 116 });
// Leaderboard: the five real result cards land in score order with big rank numbers, then the camera drives into #1.
shot(15, 17, (root) => {
  const HC = [138, 161, 161, 138, 138], SCL = VERT ? 1.72 : 1.1, GAP = VERT ? 26 : 16;
  const total = HC.reduce((a, h) => a + h * SCL, 0) + GAP * 4;
  const rankW = VERT ? 120 : 170, cardW = 503 * SCL, left = (W - rankW - cardW) / 2;
  const top = (H - total) / 2;
  const stack = el("div", "", root, `position:absolute;inset:0;transform-style:preserve-3d;transform-origin:${left + rankW + cardW / 2}px ${top + 60}px`);
  let y = top;
  const rows = HC.map((h, i) => {
    const row = el("div", "", stack, `position:absolute;left:0;top:0;transform-origin:0 0`);
    const rank = el("div", "", row, `position:absolute;left:${left}px;top:${y + h * SCL / 2}px;transform:translateY(-50%);font:800 ${VERT ? 92 : 112}px/1 Outfit;letter-spacing:-.04em;color:#F5F5F7`);
    rank.innerHTML = `<span style="color:#5AAEF3;font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;font-size:.62em;margin-right:.04em">#</span>${i + 1}`;
    const card = el("div", "", row, `position:absolute;left:${left + rankW}px;top:${y}px;width:${cardW}px;height:${h * SCL}px;border-radius:${16 * SCL}px;overflow:hidden;box-shadow:0 30px 80px -30px rgba(0,0,0,.9)`);
    const im = el("img", "", card, `width:${cardW}px;display:block`); im.src = SRC(`card-${i}`);
    const dim = el("div", "", card, "position:absolute;inset:0;background:#050507"); 
    const r = { row, rank, card, dim, y, h: h * SCL };
    y += h * SCL + GAP;
    return r;
  });
  return (lt) => {
    const focus = heavy(lt - 1.25, 7);
    const tilt = inOut(clamp(lt / 2));
    // the #1 row travels to the centre of the frame while the camera pushes in on it
    const ox = left + (rankW + cardW) / 2, oy = rows[0].y + rows[0].h / 2;
    stack.style.transformOrigin = `${ox}px ${oy}px`;
    stack.style.transform = `perspective(2200px) translate(${(W / 2 - ox) * focus}px, ${(H / 2 - oy) * focus}px) rotateX(${lerp(14, 6, tilt)}deg) rotateY(${lerp(VERT ? 0 : -16, VERT ? 0 : -6, tilt)}deg) translateZ(${lerp(-80, 0, tilt)}px) scale(${lerp(1, VERT ? 1.08 : 1.42, focus)})`;
    rows.forEach((r, i) => {
      const k = spring(lt - i * 0.25, 18);
      r.row.style.display = lt >= i * 0.25 ? "block" : "none";
      r.card.style.transform = `translateX(${(1 - k) * 260}px)`; r.card.style.filter = `blur(${(1 - k) * 10}px)`;
      const kr = spring(lt - i * 0.25 - 0.08, 22);
      r.rank.style.transform = `translateY(-50%) scale(${lerp(1.5, 1, kr)})`; r.rank.style.opacity = String(clamp(kr * 2));
      r.dim.style.opacity = String(i === 0 ? 0 : focus * 0.7);
      r.rank.style.color = i === 0 ? "#F5F5F7" : `rgba(245,245,247,${1 - focus * 0.7})`;
    });
  };
});
// "Why this is a good lead": the real panel opens line by line on 8th notes.
shot(17, D2, (root) => {
  const b = BX["detail.why"]; const sc = screen(root, "detail", [b.x, b.y, VERT ? 545 : b.w, b.h], VERT ? 1560 : 1400);
  const lines = [44, 70, 96, 122, 160].map((y) => y / b.h);
  return (lt) => {
    cam(sc.scr, lt, 1, { rx: 16, ry: 0, z: -100, s: 0.96 }, { rx: 5, ry: 0, z: 40, s: 1.0 });
    const n = Math.min(4, Math.floor(lt / 0.2)), k = spring(lt - n * 0.2, 26);
    const prev = n === 0 ? 0 : lines[n - 1], cur = lines[n];
    sc.face.style.clipPath = `inset(0 0 ${(1 - lerp(prev, cur, k)) * 100}% 0 round 22px)`;
  };
});

/* ------------------------------------------------------------------ D2: build */
title(D2, D2 + 0.5, "A website.");
title(D2 + 0.5, D2 + 1, "In *one* *click.*");
shot(D2 + 1, 22, (root) => {
  const det = screen(root, "detail-website", [0, 0, 705, 817], 760);
  const ed = screen(root, "editor", [0, 0, 1440, 900], 1480);
  const cd = pointer(det.face);
  const oe = centerOf(BX["detail.openEditor"], det.s);
  return (lt) => {
    const onEditor = lt >= 1.5;
    show(det.scr, !onEditor); show(ed.scr, onEditor);
    if (!onEditor) { cam(det.scr, lt, 1.5, { rx: 14, ry: 22, z: -100, s: 0.95 }, { rx: 6, ry: 8, z: 0, s: 1.0 }); drive(cd, lt, [[0, 600, 760], [0.9, ...oe]], [1.0]); }
    else cam(ed.scr, lt - 1.5, 1.5, { rx: 22, ry: -16, z: -200, s: 0.86 }, { rx: 6, ry: -4, z: 0, s: 0.98 });
  };
});

/* ------------------------------------------------------------------ Make it theirs */
title(22, 23, "Make it *theirs.*", { sub: "Colors, fonts, text and sections. No code." });
shot(23, 26, (root) => {
  const sc = screen(root, "editor", [0, 0, 1440, 900], 1480);
  const blue = layer(sc, "editor-recolor", [0, 0]); const font = layer(sc, "editor-font", [0, 0]);
  const c = pointer(sc.face);
  const sw = centerOf(BX["editor.blue"], sc.s), fc = centerOf(BX["editor.font"], sc.s);
  const pv = BX["editor.preview"];
  return (lt) => {
    const zoom = heavy(lt - 2.0, 6);
    const fx = (pv.x + pv.w * 0.32) * sc.s, fy = (pv.y + pv.h * 0.42) * sc.s;
    cam(sc.scr, lt, 2, { rx: 8, ry: -6, z: 0, s: 0.98 }, { rx: 0, ry: 0, z: 0, s: 1.0 });
    sc.face.style.transformOrigin = `${fx}px ${fy}px`;
    sc.face.style.transform = `scale(${lerp(1, VERT ? 1.45 : 2.1, zoom)})`;
    const kb = spring(lt - 0.5, 9); show(blue, lt >= 0.5); blue.style.clipPath = `circle(${kb * 2200}px at ${sw[0]}px ${sw[1]}px)`;
    const kf = spring(lt - 1.5, 11); show(font, lt >= 1.5); font.style.clipPath = `inset(0 ${(1 - kf) * 100}% 0 0)`;
    drive(c, lt, [[0, 900, 700], [0.4, ...sw], [1.4, ...fc], [2.2, fc[0] + 200, fc[1] + 120]], [0.5, 1.5]);
  };
});

/* ------------------------------------------------------------------ Publish / Share */
title(26, 26.5, "Publish.");
shot(26.5, 27, (root) => {
  // header buttons: click "Publish website" → the success band slides in under them (no link in this crop)
  const sc = screen(root, "editor-published", [1122, 0, 318, 110], 1400);
  const before = layer(sc, "editor-font", [1122, 0]); show(before, true);
  const c = pointer(sc.face); const pb = centerOf(BX["editor.publish"], sc.s, 1122, 0);
  return (lt) => {
    cam(sc.scr, lt, 0.5, { rx: 10, ry: -8, z: -40, s: 0.97 }, { rx: 3, ry: 2, z: 20, s: 1 });
    const k = spring(lt - 0.18, 20); before.style.clipPath = `inset(${k * 100}% 0 0 0)`;
    drive(c, lt, [[0, pb[0] + 160, pb[1] + 140], [0.15, ...pb]], [0.15]);
  };
});
title(27, 27.5, "Share.");
shot(27.5, 28.5, (root) => {
  // only "Copy link · Open" from the real success bar (the link itself stays off screen)
  const pb = BX["published.bar"]; const sc = screen(root, "editor-published", [582, pb.y, 136, pb.h], 1100);
  sc.face.style.borderRadius = "999px";
  const c = pointer(sc.face); const cp = centerOf(BX["published.copy"], sc.s, 582, pb.y);
  return (lt) => { cam(sc.scr, lt, 1, { rx: 10, ry: -14, z: -60, s: 0.96 }, { rx: 2, ry: 4, z: 30, s: 1.01 }); drive(c, lt, [[0, cp[0] + 260, cp[1] + 200], [0.4, ...cp]], [0.5]); };
});

/* ------------------------------------------------------------------ Hand it to your AI */
title(28.5, 29.5, "Or hand it to *your* *AI.*", { sub: "A ready prompt for Claude Code, Cursor, v0, Lovable or Bolt." });
shot(29.5, 32, (root) => {
  const b = BX["detail.prompt"]; const sc = screen(root, "detail-website", [b.x, b.y, b.w, b.h], 1420);
  return (lt) => cam(sc.scr, lt, 2.5, { rx: 20, ry: 18, z: -160, s: 0.92 }, { rx: 6, ry: -8, z: 40, s: 1.0 });
});

/* ------------------------------------------------------------------ Track every deal */
title(32, 33, "Track *every* *deal.*", { sub: "From first call to paying client." });
shot(33, D3, (root) => {
  const scr = el("div", "screen", root), face = el("div", "face", scr, "width:1280px;height:277px;position:relative;background:#07070A");
  const ST = ["new", "contacted", "offer", "won"];
  const pipes = ST.map((s) => { const i = el("img", "", face, "position:absolute;left:24px;top:24px;width:1232px;visibility:hidden"); i.src = SRC(`pipeline-${s}`); return i; });
  const rows = ST.map((s) => { const i = el("img", "", face, "position:absolute;left:24px;top:150px;width:1232px;visibility:hidden"); i.src = SRC(`lead-${s}`); return i; });
  return (lt) => {
    cam(scr, lt, 2, { rx: 18, ry: -14, z: -100, s: VERT ? 0.92 : 1.18 }, { rx: 6, ry: 6, z: 40, s: VERT ? 1.0 : 1.32 });
    const st = Math.min(3, Math.max(0, Math.floor(lt / 0.5)));
    const k = spring(lt - st * 0.5, 18);
    [pipes, rows].forEach((arr) => arr.forEach((im, i) => { show(im, i === st || (i === st - 1 && k < 1)); im.style.zIndex = i === st ? 2 : 1; im.style.clipPath = i === st && st > 0 ? `inset(0 ${(1 - k) * 100}% 0 0)` : "none"; }));
  };
});

/* ------------------------------------------------------------------ D3: outro */
shot(D3, DUR, (root) => {
  const w = el("div", "", root, "position:absolute;left:50%;top:50%");
  w.innerHTML = `<svg viewBox="${BRAND.WORDMARK_VIEWBOX}" style="width:${VERT ? 860 : 980}px;display:block"><path d="${BRAND.WORDMARK_INK}" fill="#F5F5F7" fill-rule="evenodd"/><path d="${BRAND.WORDMARK_GLINT}" fill="#2B8FE0"/></svg>`;
  const line = el("div", "title", root, `top:calc(50% + ${VERT ? 150 : 120}px);font-size:${VERT ? 60 : 64}px;padding:0 70px`); line.innerHTML = words("Don’t wait for clients. *Scan* *for* *them.*");
  const lw = [...line.querySelectorAll(".w")];
  const url = el("div", "sub", root, `top:calc(50% + ${VERT ? 300 : 230}px);font:500 30px Inter,sans-serif;color:#9B9BA8`); url.innerHTML = `Free to start. <span style="color:#F5F5F7">Available now.</span>`;
  return (lt) => {
    const k = heavy(lt, 11);
    w.style.transform = `translate(-50%, -78%) scale(${lerp(1.25, 1, k) + lt * 0.01})`; w.style.filter = `blur(${(1 - k) * 16}px)`;
    lw.forEach((x, i) => { const kk = spring(lt - 1.0 - (i > 3 ? 0.5 : 0) - i * 0.07, 22); x.style.transform = `translateY(${(1 - kk) * 0.3}em)`; x.style.filter = `blur(${(1 - kk) * 12}px)`; x.style.opacity = String(clamp(kk * 3)); });
    const ku = spring(lt - 2.5, 16); url.style.opacity = String(ku); url.style.transform = `translateY(${(1 - ku) * 12}px)`;
    root.style.opacity = String(1 - clamp((lt - (DUR - D3 - 0.6)) / 0.5)); // final half-second to black with the music tail
  };
});

/* ------------------------------------------------------------------ sound effects (music carries the rest) */
window.cues = [
  ...Array.from({ length: 8 }, (_, i) => ({ t: 7 + 0.25 + i * 0.125, s: "key", gain: 0.6 })),
  { t: 7.2, s: "click", gain: 0.6 }, { t: 8.5, s: "click", gain: 0.8 },
  ...Array.from({ length: 5 }, (_, i) => ({ t: 8.5 + 0.6 + i * 0.125, s: "slot", gain: 0.45 })),
  { t: D2 + 2.0, s: "click", gain: 0.7 }, { t: 23.5, s: "click", gain: 0.7 }, { t: 24.5, s: "click", gain: 0.7 },
  { t: 28.0, s: "click", gain: 0.7 }, { t: 28.04, s: "pop", gain: 0.6 }, { t: 26.65, s: "click", gain: 0.7 },
  ...Array.from({ length: 5 }, (_, i) => ({ t: 15 + i * 0.25, s: "slot", gain: 0.5 })),
  { t: 33.5, s: "pop", gain: 0.4 }, { t: 34.0, s: "pop", gain: 0.4 }, { t: 34.5, s: "bell", gain: 0.55 },
];

window.seek = (t) => {
  // shots are switched with display (a child set to visibility:visible would otherwise leak through a hidden parent)
  for (const s of shots) { const on = t >= s.t0 && t < s.t1; s.root.style.display = on ? "block" : "none"; s.root.style.visibility = "visible"; if (on) s.draw(t - s.t0); }
};
window.ready = Promise.all([...document.images].map((i) => (i.complete ? 1 : new Promise((r) => (i.onload = i.onerror = r))))).then(() => document.fonts.ready);
window.seek(0);
