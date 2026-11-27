"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Logo, LogoMark } from "./Logo";

/** First visit in a session: the masked F appears, the wordmark wipes in, then the curtain lifts (~1.4 s). */
export function Preloader() {
  const [show, setShow] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("fl-intro") === "1"; sessionStorage.setItem("fl-intro", "1"); } catch {}
    if (!seen && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setShow(true);
  }, []);

  useEffect(() => {
    if (!show || !root.current) return;
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ onComplete: () => setShow(false) });
    tl.fromTo(q("[data-mark]"), { scale: 0.4, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.55, ease: "back.out(1.8)" })
      .to(q("[data-mark]"), { opacity: 0, scale: 0.8, duration: 0.25 }, "+=0.1")
      .fromTo(q("[data-word]"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: "power3.inOut" }, "<")
      .fromTo(q("[data-line]"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power3.inOut" }, "<0.1")
      .to(root.current, { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, "+=0.15");
    return () => { tl.kill(); };
  }, [show]);

  if (!show) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center bg-[#07070A] text-white" aria-hidden>
      <div className="relative grid place-items-center">
        <span data-mark className="absolute"><LogoMark size={88} /></span>
        <span data-word className="block"><Logo height={56} /></span>
        <span data-line className="mt-6 block h-0.5 w-40 origin-left rounded-full bg-[#2B8FE0]" />
      </div>
    </div>
  );
}

/** Thin progress line at the very top while scrolling the page. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => { raf = 0; const h = document.documentElement.scrollHeight - innerHeight; if (bar.current) bar.current.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={bar} aria-hidden className="fixed inset-x-0 top-0 z-[45] h-[2px] origin-left bg-gradient-to-r from-[#2B8FE0] to-[#5AAEF3]" style={{ transform: "scaleX(0)" }} />;
}
