"use client";

import { useEffect, useState } from "react";
import { Globe2, Radar, Star } from "lucide-react";
import { t } from "@/lib/i18n";

// viewBox 560×460. Grey pins have a website; blue ones don't (only the lens reveals which).
const HAS_SITE = [[70, 90], [150, 60], [420, 80], [480, 170], [110, 250], [300, 330], [470, 330], [210, 140], [380, 230], [90, 380], [520, 260], [250, 410], [330, 60], [40, 200]];
const NO_SITE: [number, number][] = [[260, 200], [360, 140], [170, 330], [430, 300], [140, 110]];

function MapLayer({ xray }: { xray?: boolean }) {
  const block = xray ? "#191920" : "var(--card)";
  const park = xray ? "#14241a" : "var(--muted)";
  const road = xray ? "#2A2A34" : "var(--bg)";
  return (
    <svg viewBox="0 0 560 460" className="block h-auto w-full" aria-hidden>
      <rect width="560" height="460" fill={xray ? "#0B0B0F" : "var(--muted)"} />
      {Array.from({ length: 6 }).flatMap((_, r) => Array.from({ length: 7 }).map((__, c) => (
        <rect key={`${r}-${c}`} x={14 + c * 80} y={12 + r * 78} width="62" height="58" rx="6" fill={(r * 7 + c) % 6 === 0 ? park : block} />
      )))}
      <path d="M-20 300 C 90 260, 160 360, 280 330 S 470 250, 590 300" stroke={xray ? "#13304d" : "var(--primary-soft)"} strokeWidth="24" fill="none" strokeLinecap="round" />
      <path d="M0 150 H560 M0 228 H560 M240 0 V460 M398 0 V460" stroke={road} strokeWidth="9" />
      <path d="M30 460 L540 20" stroke={road} strokeWidth="7" />
      {HAS_SITE.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="8" fill={xray ? "#22222B" : "var(--card)"} stroke={xray ? "#4A4A57" : "var(--border)"} strokeWidth="2" />
          {xray ? <path d="M-3 0 l2 2.4 4-4.4" stroke="#8A8A98" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <circle r="2.6" fill="var(--muted-fg)" opacity=".5" />}
        </g>
      ))}
      {NO_SITE.map(([x, y], i) => xray ? (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="11" fill="#2B8FE0" opacity=".45" className="pin-ping" />
          <circle r="10" fill="#2B8FE0" stroke="#fff" strokeWidth="3" />
          <circle r="3.4" fill="#fff" />
        </g>
      ) : (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="8" fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
          <circle r="2.6" fill="var(--muted-fg)" opacity=".5" />
        </g>
      ))}
    </svg>
  );
}

function useCounter(to: number, ms = 1600) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return n;
}

/** A magnifier (the logo's lens) sweeps a city map; inside it you see which businesses have no website. */
export function HeroLens() {
  const scanned = useCounter(60, 2200);
  const found = useCounter(14, 2600);
  return (
    <div className="relative mx-auto w-full max-w-[560px]" aria-hidden>
      <div className="relative overflow-hidden rounded-[28px] border border-border bg-card p-2 shadow-float">
        <div className="lens-track relative overflow-hidden rounded-[22px]">
          <MapLayer />
          <div className="lens-reveal absolute inset-0"><MapLayer xray /></div>
          {/* the lens — same shape as the "d" in the logo */}
          <div className="lens-ring pointer-events-none absolute size-[184px] -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-0 rounded-full border-[10px] border-fg shadow-[0_0_0_1px_rgba(255,255,255,.12),0_20px_50px_-10px_rgba(0,0,0,.6)]" />
            <div className="absolute top-[22%] left-[20%] h-[22%] w-[6%] -rotate-[25deg] rounded-full bg-[#2B8FE0]" />
            <div className="absolute top-[86%] left-[86%] h-[14px] w-[86px] origin-left rotate-45 rounded-full bg-fg" />
          </div>
        </div>
      </div>

      <div className="floaty absolute -top-5 left-2 flex items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-float backdrop-blur sm:-left-10">
        <span className="grid size-9 place-items-center rounded-xl bg-fg text-bg"><Radar className="size-5 radar-sweep [animation-duration:2.4s]" /></span>
        <div className="leading-tight">
          <p className="text-[13px] font-bold">{t("Skeniranje: Beograd")}</p>
          <p className="text-xs text-muted-fg tabular-nums">{t("{n} mesta", { n: scanned })} · <span className="font-semibold text-primary">{t("{n} bez sajta", { n: found })}</span></p>
        </div>
      </div>

      <div className="floaty absolute right-2 -bottom-7 w-64 rounded-2xl border border-border bg-card p-4 shadow-float sm:-right-8" style={{ animationDelay: "-3s" }}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary"><Globe2 className="size-3" /> {t("Nema sajt")}</span>
          <span className="font-display text-sm font-extrabold">97<span className="text-muted-fg">/100</span></span>
        </div>
        <p className="mt-2 font-display text-lg font-bold">Kafana Stari Hrast</p>
        <p className="flex items-center gap-1 text-xs text-muted-fg"><Star className="size-3.5 fill-amber-400 text-amber-400" /> 4.7 · {t("{n} recenzija", { n: 412 })}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-[97%] rounded-full bg-fg" /></div>
      </div>
    </div>
  );
}
