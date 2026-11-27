"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Crown, Gift as GiftIcon, Sparkles } from "lucide-react";
import gsap from "gsap";
import { useAuth } from "@/lib/client";
import { PLANS } from "@/lib/plans";
import type { Gift } from "@/lib/types";

const CONFETTI = ["#2B8FE0", "#5AAEF3", "#FFFFFF", "#F59E0B", "#22C55E", "#EC4899"];
const durationText = (days: number | null) =>
  days === null ? "zauvek" : days % 365 === 0 ? `${days / 365} ${days === 365 ? "godinu" : "godine"}` : days % 30 === 0 ? `${days / 30} ${days === 30 ? "mesec" : "meseca"}` : `${days} dana`;

/** Shows unopened gifted memberships: a wrapped box that opens with confetti and names who sent what. */
export function GiftModal() {
  const { user, refreshUser } = useAuth();
  const [gift, setGift] = useState<Gift | null>(null);
  const [opened, setOpened] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const lid = useRef<HTMLDivElement>(null);
  const burst = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) { setGift(null); return; }
    fetch("/api/gifts").then((r) => r.json()).then((j) => setGift((j.gifts as Gift[] ?? []).find((g) => !g.seenAt) ?? null)).catch(() => {});
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!gift || !box.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tl = gsap.timeline();
    tl.fromTo(box.current, { y: 60, scale: 0.6, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "back.out(1.7)" })
      .to(box.current, { rotate: -4, duration: 0.12, yoyo: true, repeat: 5, ease: "sine.inOut" }, "+=0.2");
    return () => { tl.kill(); };
  }, [gift]);

  if (!gift) return null;
  const plan = PLANS[gift.plan] ?? PLANS.pro;

  function open() {
    setOpened(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    requestAnimationFrame(() => {
      gsap.to(lid.current, { y: -120, rotate: -18, opacity: 0, duration: 0.6, ease: "power3.out" });
      gsap.to(box.current, { scale: 0.85, opacity: 0, delay: 0.25, duration: 0.4 });
      const pieces = burst.current?.children ?? [];
      gsap.fromTo(pieces, { x: 0, y: 0, opacity: 1, rotate: 0 }, {
        x: () => gsap.utils.random(-320, 320), y: () => gsap.utils.random(-300, 160), rotate: () => gsap.utils.random(-540, 540),
        opacity: 0, duration: () => gsap.utils.random(1.1, 1.8), ease: "power3.out", stagger: 0.004,
      });
      gsap.fromTo(card.current, { y: 40, scale: 0.9, opacity: 0 }, { y: 0, scale: 1, opacity: 1, delay: 0.35, duration: 0.7, ease: "back.out(1.5)" });
    });
  }

  async function done() {
    const id = gift!.id;
    setGift(null); setOpened(false);
    await fetch("/api/gifts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});
    await refreshUser();
  }

  return createPortal(
    <div className="fade fixed inset-0 z-[70] grid place-items-center overflow-hidden bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Dobio si poklon">
      <div aria-hidden className="aurora pointer-events-none absolute top-1/3 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-[#2B8FE0]/30 blur-[110px]" />
      <div ref={burst} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
        {Array.from({ length: 70 }, (_, i) => (
          <span key={i} className="absolute block opacity-0" style={{ width: i % 3 ? 8 : 12, height: i % 3 ? 14 : 8, background: CONFETTI[i % CONFETTI.length], borderRadius: i % 4 ? 2 : 99 }} />
        ))}
      </div>

      {!opened ? (
        <div className="relative flex flex-col items-center text-center text-white">
          <p className="text-sm font-bold tracking-[.16em] text-[#5AAEF3] uppercase">Poklon za tebe</p>
          <h2 className="mt-2 max-w-md text-3xl font-extrabold sm:text-4xl">{gift.fromName} ti je poslao poklon</h2>
          <div ref={box} className="relative mt-20 mb-8 size-44 cursor-pointer" onClick={open}>
            <div ref={lid} className="absolute -top-3 -left-3 z-10 h-12 w-[calc(100%+1.5rem)] rounded-xl bg-[#2B8FE0] shadow-lg">
              <div className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 bg-white/90" />
              <div className="absolute -top-8 left-1/2 flex -translate-x-1/2 gap-0">
                <span className="block size-10 -rotate-45 rounded-[60%_10%] border-[6px] border-white/90" />
                <span className="block size-10 rotate-45 rounded-[10%_60%] border-[6px] border-white/90" />
              </div>
            </div>
            <div className="absolute inset-x-0 top-7 bottom-0 rounded-2xl bg-gradient-to-b from-[#1A74CC] to-[#0E3F70] shadow-[0_30px_80px_-20px_rgba(43,143,224,.8)]">
              <div className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 bg-white/90" />
            </div>
          </div>
          <button onClick={open} className="inline-flex h-14 cursor-pointer items-center gap-2 rounded-full bg-white px-8 font-display text-lg font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_16px_50px_-10px_rgba(90,174,243,.8)]">
            <GiftIcon className="size-5" aria-hidden /> Otvori poklon
          </button>
        </div>
      ) : (
        <div ref={card} className="relative w-full max-w-md overflow-hidden rounded-[28px] bg-[#0B0B0C] p-8 text-center text-white ring-anim">
          <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.06)]" />
          <div className="relative">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-black">{gift.plan === "ultra" ? <Crown className="size-8" /> : <Sparkles className="size-8" />}</span>
            <p className="mt-5 text-sm font-semibold text-white/60">Od: <b className="text-white">{gift.fromName}</b></p>
            <h2 className="mt-2 text-4xl font-extrabold">{plan.name} plan</h2>
            <p className="mt-1 text-lg text-[#5AAEF3]">na {durationText(gift.days)}</p>
            {gift.message && <blockquote className="mx-auto mt-5 max-w-sm rounded-2xl bg-white/[.06] px-5 py-4 text-[15px] leading-relaxed text-white/85">„{gift.message}“</blockquote>}
            <ul className="mx-auto mt-6 max-w-xs space-y-1.5 text-left text-sm text-white/75">
              {plan.features.slice(0, 4).map((f) => <li key={f} className="flex gap-2"><span className="text-[#5AAEF3]">✓</span>{f}</li>)}
            </ul>
            <button onClick={done} className="mt-8 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-white font-display font-bold text-black">Super, hvala!</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
