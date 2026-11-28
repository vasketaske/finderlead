"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/**
 * Declarative scroll animations for everything inside it, driven by data attributes:
 *  data-split="load|scroll"  headline words sharpen out of a blur, one by one
 *  data-reveal               fades/slides up when scrolled into view
 *  data-stagger              its children reveal one after another
 *  data-count="60"           number counts up when visible
 *  data-parallax="0.15"      drifts while scrolling
 *  data-skew                 skews with scroll speed (marquees)
 * Content is fully visible without JavaScript and for people who prefer reduced motion.
 */
export function MotionRoot({ children, deps = [] }: { children: React.ReactNode; deps?: unknown[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root);

      q("[data-split]").forEach((el: HTMLElement) => {
        // Words drift up out of a blur, one after another.
        const split = SplitText.create(el, { type: "words", wordsClass: "sw" });
        gsap.fromTo(split.words, { y: 18, opacity: 0, filter: "blur(14px)" }, {
          y: 0, opacity: 1, filter: "blur(0px)", duration: 1.1, ease: "power3.out", stagger: 0.07,
          delay: el.dataset.split === "load" ? 0.15 : 0,
          scrollTrigger: el.dataset.split === "load" ? undefined : { trigger: el, start: "top 85%" },
        });
      });

      q("[data-reveal]").forEach((el: HTMLElement) => {
        gsap.fromTo(el, { y: 48, opacity: 0, filter: "blur(6px)" }, { y: 0, opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 1, ease: "power3.out", delay: Number(el.dataset.delay ?? 0), scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      q("[data-stagger]").forEach((el: HTMLElement) => {
        gsap.fromTo(el.children, { y: 56, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 85%" } });
      });

      q("[data-count]").forEach((el: HTMLElement) => {
        const to = Number(el.dataset.count);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: to, duration: 1.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" },
          onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString("sr-Latn-RS"); },
        });
      });

      q("[data-parallax]").forEach((el: HTMLElement) => {
        gsap.to(el, { yPercent: -100 * Number(el.dataset.parallax), ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });

      q("[data-skew]").forEach((el: HTMLElement) => {
        const skew = gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3" });
        ScrollTrigger.create({ onUpdate: (self) => skew(gsap.utils.clamp(-12, 12, self.getVelocity() / -250)) });
      });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: deps });

  return <div ref={root}>{children}</div>;
}

/** Pulls its child toward the cursor a little, like a magnet. */
export function Magnetic({ children, strength = 0.3, className = "" }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const move = (e: MouseEvent) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * strength); y((e.clientY - r.top - r.height / 2) * strength); };
    const leave = () => { x(0); y(0); };
    el.addEventListener("mousemove", move); el.addEventListener("mouseleave", leave);
    return () => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); };
  }, { scope: ref });
  return <span ref={ref} className={`inline-block ${className}`}>{children}</span>;
}

/** 3D tilt that follows the cursor. */
export function Tilt({ children, max = 8, className = "" }: { children: React.ReactNode; max?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3" });
    const move = (e: MouseEvent) => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * max * 2); rx(-((e.clientY - r.top) / r.height - 0.5) * max * 2); };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener("mousemove", move); el.addEventListener("mouseleave", leave);
    return () => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); };
  }, { scope: ref });
  return <div ref={ref} className={className} style={{ transformStyle: "preserve-3d" }}>{children}</div>;
}

export { gsap, ScrollTrigger, useGSAP };

/** Fades/slides a page in whenever `k` changes (switching between Dashboard, Dev panel, Podešavanja…). */
export function ViewTransition({ k, children }: { k: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(ref.current, { y: 28, opacity: 0, filter: "blur(8px)" }, { y: 0, opacity: 1, filter: "blur(0px)", clearProps: "filter,transform", duration: 0.6, ease: "power3.out" });
  }, { dependencies: [k], scope: ref });
  return <div ref={ref}>{children}</div>;
}

/** Inertia smooth scrolling (Lenis) kept in sync with ScrollTrigger. Off for reduced motion and touch. */
export function SmoothScroll() {
  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    let stop = () => {};
    let alive = true;
    import("lenis").then(({ default: Lenis }) => {
      if (!alive) return;
      const lenis = new Lenis({ duration: 1.1, smoothWheel: true, prevent: (node: HTMLElement) => !!node.closest?.("[role=dialog], [data-lenis-prevent]") });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      stop = () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { alive = false; stop(); };
  });
  return null;
}
