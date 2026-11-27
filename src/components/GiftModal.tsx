"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Crown, Gift as GiftIcon, Sparkles } from "lucide-react";
import gsap from "gsap";
import { initials, useAuth } from "@/lib/client";
import { PLANS, liveFeatures } from "@/lib/plans";
import type { Gift } from "@/lib/types";
import { getLang, t } from "@/lib/i18n";

const COLORS = ["#2B8FE0", "#5AAEF3", "#FFFFFF", "#9FD0FF", "#F5C451", "#7CE3B5", "#FF8FB1"];
const DAY = 86_400_000;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const durationWords = (days: number) =>
  days % 365 === 0 ? (days === 365 ? t("godinu dana") : t("{n} godine", { n: days / 365 })) : days % 30 === 0 ? (days === 30 ? t("mesec dana") : t("{n} meseca", { n: days / 30 })) : t("{n} dana", { n: days });

/* ---------- tiny canvas confetti with gravity ---------- */
type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; shape: 0 | 1 | 2; t: number; life: number };
function useConfetti() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const raf = useRef(0);

  const loop = () => {
    const cv = canvas.current; if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.current = parts.current.filter((p) => p.t < p.life && p.y < window.innerHeight + 40);
    for (const p of parts.current) {
      p.t++; p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx + Math.sin(p.t / 9) * 0.6; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.c;
      if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (p.shape === 2 ? Math.abs(Math.cos(p.t / 6)) : 1));
      ctx.restore();
    }
    raf.current = parts.current.length ? requestAnimationFrame(loop) : 0;
  };

  /** Fire `n` pieces from (x, y) at `angle` degrees (−90 = straight up) with some spread. */
  const fire = (x: number, y: number, n: number, angle: number, spread: number, speed: number) => {
    const cv = canvas.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== innerWidth * dpr) { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
    for (let i = 0; i < n; i++) {
      const a = ((angle + (Math.random() - 0.5) * spread) * Math.PI) / 180;
      const v = speed * (0.55 + Math.random() * 0.6);
      parts.current.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, c: COLORS[i % COLORS.length], shape: (i % 3) as 0 | 1 | 2, t: 0, life: 150 + Math.random() * 80,
      });
    }
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { canvas, fire };
}

/** Unopened gifted membership: a spotlit gift box that shakes, bursts open with light and confetti, and reveals who sent what. */
export function GiftModal() {
  const { user, refreshUser } = useAuth();
  const [gift, setGift] = useState<Gift | null>(null);
  const [stage, setStage] = useState<"closed" | "opening" | "open">("closed");
  const [daysShown, setDaysShown] = useState(0);
  const { canvas, fire } = useConfetti();
  const box = useRef<HTMLDivElement>(null);
  const lid = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const rays = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const idle = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    if (!user) { setGift(null); return; }
    fetch("/api/gifts").then((r) => r.json()).then((j) => setGift(((j.gifts as Gift[]) ?? []).find((g) => !g.seenAt) ?? null)).catch(() => {});
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A redeemed promo code creates a gift; look again when told to.
  useEffect(() => {
    const check = () => fetch("/api/gifts").then((r) => r.json()).then((j) => setGift(((j.gifts as Gift[]) ?? []).find((g) => !g.seenAt) ?? null)).catch(() => {});
    window.addEventListener("finderlead:gifts", check);
    return () => window.removeEventListener("finderlead:gifts", check);
  }, []);

  // entrance + idle float
  useEffect(() => {
    if (!gift || stage !== "closed" || !box.current || reduced()) return;
    const tl = gsap.timeline();
    tl.fromTo(box.current, { y: 120, scale: 0.4, rotate: -12, opacity: 0 }, { y: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.9, ease: "back.out(1.6)" })
      .fromTo("[data-gift-intro]", { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: "power3.out" }, 0.15);
    idle.current = gsap.to(box.current, { y: -12, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.9 });
    return () => { tl.kill(); idle.current?.kill(); };
  }, [gift, stage]);

  // reveal card
  useEffect(() => {
    if (stage !== "open" || !gift) return;
    const total = gift.days ?? 0;
    if (reduced() || !card.current) { setDaysShown(total); return; }
    gsap.fromTo(card.current, { rotateY: -95, scale: 0.75, opacity: 0, transformPerspective: 1200 }, { rotateY: 0, scale: 1, opacity: 1, duration: 1.1, ease: "back.out(1.3)" });
    gsap.fromTo("[data-gift-icon]", { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 1, delay: 0.35, ease: "elastic.out(1, 0.45)" });
    gsap.fromTo("[data-gift-item]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.55, stagger: 0.07, ease: "power3.out" });
    const o = { v: 0 };
    gsap.to(o, { v: total, duration: 1.4, delay: 0.5, ease: "power2.out", onUpdate: () => setDaysShown(Math.round(o.v)) });
  }, [stage, gift]);

  if (!gift) return null;
  const plan = PLANS[gift.plan] ?? PLANS.pro;
  const live = liveFeatures(plan);
  const giftFeatures = live.slice(0, Math.min(6, live.length - (live.length % 2)));
  const PlanIcon = gift.plan === "ultra" ? Crown : Sparkles;
  const until = gift.days ? new Date(new Date(gift.createdAt).getTime() + gift.days * DAY).toLocaleDateString(getLang() === "en" ? "en-GB" : "sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" }).replace(/\.$/, "") : null;

  function open() {
    if (stage !== "closed") return;
    if (reduced()) { setStage("open"); return; }
    setStage("opening");
    idle.current?.kill();
    const r = box.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tl = gsap.timeline();
    [5, 9, 14].forEach((amp, i) => {
      tl.to(box.current, { rotate: amp, duration: 0.07, ease: "sine.inOut" })
        .to(box.current, { rotate: -amp, duration: 0.07, ease: "sine.inOut", repeat: 3, yoyo: true })
        .to(box.current, { rotate: 0, scale: 1 + i * 0.04, duration: 0.08 })
        .to(glow.current, { opacity: 0.35 + i * 0.3, scale: 1 + i * 0.25, duration: 0.15 }, "<");
    });
    tl.to(flash.current, { opacity: 0.9, duration: 0.08 })
      .add(() => {
        fire(cx, cy, 170, -90, 140, 17);
        fire(0, innerHeight, 110, -58, 26, 26);
        fire(innerWidth, innerHeight, 110, -122, 26, 26);
        setTimeout(() => { fire(innerWidth * 0.2, innerHeight, 70, -70, 30, 22); fire(innerWidth * 0.8, innerHeight, 70, -110, 30, 22); }, 450);
      })
      .to(lid.current, { y: -320, x: 90, rotate: 38, opacity: 0, duration: 0.8, ease: "power3.out" }, "<")
      .to(body.current, { y: 60, scale: 0.6, opacity: 0, duration: 0.5, ease: "power2.in" }, "<0.05")
      .to(flash.current, { opacity: 0, duration: 0.6, ease: "power2.out" }, "<")
      .fromTo(rays.current, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: "power3.out" }, "<")
      .add(() => setStage("open"), "<0.15");
  }

  async function done() {
    const id = gift!.id;
    setGift(null); setStage("closed");
    await fetch("/api/gifts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});
    await refreshUser();
  }

  return createPortal(
    <div className="fade fixed inset-0 z-[70] grid place-items-center overflow-hidden bg-black/85 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={t("Dobio si poklon")}
      onKeyDown={(e) => { if (e.key === "Enter" && stage === "closed") open(); }}>
      {/* spotlight from above */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[120vh] w-[70vw] -translate-x-1/2 opacity-70" style={{ background: "conic-gradient(from 180deg at 50% 0%, transparent 160deg, rgba(90,174,243,.16) 175deg, rgba(255,255,255,.10) 180deg, rgba(90,174,243,.16) 185deg, transparent 200deg)" }} />
      <div aria-hidden className="aurora pointer-events-none absolute top-1/2 left-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2B8FE0]/25 blur-[120px]" />
      {/* rising sparkles */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-full">
        {Array.from({ length: 26 }, (_, i) => (
          <span key={i} className="sparkle absolute bottom-0 block rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, width: 2 + (i % 3), height: 2 + (i % 3), animationDuration: `${6 + (i % 5)}s`, animationDelay: `${-(i * 0.7) % 7}s`, boxShadow: "0 0 8px 2px rgba(90,174,243,.8)" }} />
        ))}
      </div>
      <div ref={rays} aria-hidden className="gift-rays pointer-events-none absolute top-1/2 left-1/2 size-[1400px] opacity-0" style={{ transform: "translate(-50%, -50%)" }} />
      <div ref={flash} aria-hidden className="pointer-events-none absolute inset-0 bg-white opacity-0" />
      <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[2] h-full w-full" />

      {stage !== "open" ? (
        <div className="relative z-[1] flex flex-col items-center text-center text-white">
          <span data-gift-intro className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1.5 pr-4 pl-1.5 text-sm ring-1 ring-white/15">
            <span className="grid size-7 place-items-center rounded-full bg-white font-display text-xs font-bold text-black">{initials(gift.fromName)}</span>
            <span>{t("Od")} <b>{gift.fromName}</b></span>
          </span>
          <h2 data-gift-intro className="mt-5 max-w-md text-4xl font-extrabold sm:text-5xl">{t("Stigao ti je poklon")}</h2>
          <p data-gift-intro className="mt-2 text-white/60">{t("Klikni na kutiju da ga otvoriš")}</p>

          <div ref={box} className="group relative mt-24 mb-10 size-52 cursor-pointer select-none" onClick={open} role="button" tabIndex={0} aria-label={t("Otvori poklon")} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); open(); } }}>
            <span aria-hidden className="hint-ring absolute inset-0 rounded-[2rem] border-2 border-[#5AAEF3]/60" />
            <div ref={glow} aria-hidden className="absolute inset-[-30%] rounded-full bg-[#5AAEF3] opacity-0 blur-3xl" />
            {/* lid + bow */}
            <div ref={lid} className="absolute -top-2 -left-4 z-10 h-14 w-[calc(100%+2rem)] rounded-2xl bg-gradient-to-b from-[#5AAEF3] to-[#2B8FE0] shadow-[0_10px_30px_-10px_rgba(0,0,0,.6)]">
              <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-gradient-to-b from-white to-[#dbeeff]" />
              <div className="absolute -top-11 left-1/2 flex -translate-x-1/2 items-end">
                <span className="block h-12 w-14 origin-bottom-right -rotate-[28deg] rounded-[60%_40%_10%_60%] border-[7px] border-white bg-white/10" />
                <span className="z-10 -mx-2 mb-0.5 block size-5 rounded-full bg-white shadow" />
                <span className="block h-12 w-14 origin-bottom-left rotate-[28deg] rounded-[40%_60%_60%_10%] border-[7px] border-white bg-white/10" />
              </div>
            </div>
            {/* body */}
            <div ref={body} className="absolute inset-x-0 top-10 bottom-0 overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-[#1A74CC] via-[#135EA8] to-[#0B3A6B] shadow-[0_40px_90px_-20px_rgba(43,143,224,.9)] transition-transform duration-300 group-hover:-rotate-2">
              <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-gradient-to-b from-white to-[#cfe6ff]" />
              <div className="absolute inset-x-0 top-0 h-6 bg-black/20" />
              <div aria-hidden className="box-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            </div>
          </div>

          <button data-gift-intro onClick={open} disabled={stage === "opening"} className="inline-flex h-14 cursor-pointer items-center gap-2 rounded-full bg-white px-9 font-display text-lg font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_16px_50px_-10px_rgba(90,174,243,.8)] disabled:opacity-0">
            <GiftIcon className="size-5" aria-hidden /> {t("Otvori poklon")}
          </button>
          <button data-gift-intro onClick={() => setGift(null)} className={`mt-4 cursor-pointer text-sm text-white/50 hover:text-white ${stage === "opening" ? "opacity-0" : ""}`}>{t("Otvoriću kasnije")}</button>
        </div>
      ) : (
        <div ref={card} className="ring-anim relative z-[1] max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[32px] bg-[#0B0B0C] text-white shadow-[0_40px_120px_-30px_rgba(43,143,224,.7)]">
          <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.05)]" />
          <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-[#2B8FE0]/40 blur-3xl" />
          <div className="relative px-7 pt-9 pb-7 text-center sm:px-10">
            <span data-gift-icon className="mx-auto grid size-20 place-items-center rounded-3xl bg-white text-black shadow-[0_0_60px_-5px_rgba(90,174,243,.9)]"><PlanIcon className="size-10" aria-hidden /></span>
            <p data-gift-item className="mt-6 text-sm font-bold tracking-[.18em] text-[#5AAEF3] uppercase">{t("Dobio si")}</p>
            <h2 data-gift-item className="shimmer-text mt-1 font-display text-6xl leading-none font-extrabold sm:text-7xl">{plan.name}</h2>
            <p data-gift-item className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-base font-semibold ring-1 ring-white/15">
              {gift.days === null ? <>{t("zauvek · bez roka trajanja")}</> : gift.days === 1 ? <>{t("24 sata · besplatno")}</> : <><span className="tabular-nums">{daysShown}</span> {gift.days % 30 === 0 || gift.days % 365 === 0 ? t("dana ({d})", { d: durationWords(gift.days) }) : t("dana")}</>}
            </p>

            {gift.message ? (
              <figure data-gift-item className="mx-auto mt-7 max-w-sm">
                <blockquote className="font-hand text-[1.9rem] leading-snug text-white/95">„{gift.message}“</blockquote>
                <figcaption className="font-hand mt-1 text-2xl text-[#5AAEF3]">— {gift.fromName}</figcaption>
              </figure>
            ) : (
              <p data-gift-item className="font-hand mt-7 text-3xl text-white/90">{t("Poklon od {name}", { name: gift.fromName })}</p>
            )}

            <ul className="mt-7 grid gap-2 text-left text-sm sm:grid-cols-2">
              {giftFeatures.map((f) => (
                <li data-gift-item key={f} className="flex items-start gap-2 rounded-xl bg-white/[.05] px-3 py-2.5 ring-1 ring-white/10">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#5AAEF3]" aria-hidden />{t(f)}
                </li>
              ))}
            </ul>

            <button data-gift-item onClick={done} className="mt-8 inline-flex h-14 w-full cursor-pointer items-center justify-center rounded-2xl bg-white font-display text-lg font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_16px_50px_-10px_rgba(90,174,243,.8)]">
              {t("Počni da koristiš {plan}", { plan: plan.name })}
            </button>
            {until && <p data-gift-item className="mt-3 text-xs text-white/45">{t("Važi do {date}", { date: until })}</p>}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
