"use client";

import { useRef } from "react";
import { Accent } from "./Accent";
import { ArrowRight, Check, Globe, Lock, Radar, Star } from "lucide-react";
import { Logo, LogoMark } from "./Logo";
import { Magnetic, gsap, useGSAP } from "./motion";
import { t, getLang } from "@/lib/i18n";

const scrollToSearch = () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(() => document.querySelector<HTMLInputElement>('form[role=search] input')?.focus({ preventScroll: true }), 700);
};

/* ---------------- numbers band: counters with small live charts ---------------- */
function StatViz({ kind }: { kind: number }) {
  if (kind === 0) return ( // sparkline that draws itself
    <svg viewBox="0 0 200 48" className="mt-5 h-12 w-full max-w-[240px] overflow-visible" aria-hidden>
      <defs><linearGradient id="sfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5AAEF3" stopOpacity=".35" /><stop offset="1" stopColor="#5AAEF3" stopOpacity="0" /></linearGradient></defs>
      <path data-sv-fill d="M0 40 L20 36 L40 38 L60 30 L80 32 L100 24 L120 26 L140 17 L160 19 L180 10 L200 6 L200 48 L0 48Z" fill="url(#sfill)" />
      <path data-sv-line d="M0 40 L20 36 L40 38 L60 30 L80 32 L100 24 L120 26 L140 17 L160 19 L180 10 L200 6" fill="none" stroke="#5AAEF3" strokeWidth="2" strokeLinejoin="round" pathLength={1} strokeDasharray="1" />
      <circle data-sv-dot cx="200" cy="6" r="3.5" fill="#fff" />
    </svg>
  );
  if (kind === 1) return ( // segments lighting up one by one
    <div className="mt-5 flex h-12 max-w-[240px] items-end gap-1.5" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => <span key={i} data-sv-seg className="flex-1 rounded-[4px] bg-white/10" style={{ height: `${45 + ((i * 37) % 55)}%` }} />)}
    </div>
  );
  if (kind === 2) return ( // progress bar
    <div className="mt-8 h-2 max-w-[240px] overflow-hidden rounded-full bg-white/10" aria-hidden>
      <div data-sv-bar className="h-full origin-left rounded-full bg-gradient-to-r from-[#2B8FE0] to-[#9fd4ff] shadow-[0_0_16px_#5AAEF3]" />
    </div>
  );
  return ( // ring
    <svg viewBox="0 0 48 48" className="mt-4 size-14 -rotate-90" aria-hidden>
      <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" />
      <circle data-sv-ring cx="24" cy="24" r="20" fill="none" stroke="#5AAEF3" strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray="1" />
    </svg>
  );
}

export function StatsBand() {
  const ref = useRef<HTMLElement>(null);
  const stats = [
    { n: 60, suffix: "", tag: t("po skenu"), label: t("mesta pregledamo u jednom skenu") },
    { n: 12, suffix: "", tag: t("delatnosti"), label: t("delatnosti, od kafana do advokata") },
    { n: 1, suffix: t(" klik"), tag: t("do sajta"), label: t("od biznisa do gotovog sajta") },
    { n: 0, suffix: t(" linija"), tag: t("koda"), label: t("koda koje moraš da napišeš") },
  ];
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const st = { trigger: ref.current, start: "top 75%" };
      const q = gsap.utils.selector(ref);
      gsap.fromTo(q("[data-sv-line]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", scrollTrigger: st });
      gsap.fromTo(q("[data-sv-fill]"), { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.8, scrollTrigger: st });
      gsap.fromTo(q("[data-sv-dot]"), { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.5, delay: 1.7, ease: "back.out(3)", scrollTrigger: st });
      gsap.to(q("[data-sv-seg]"), { backgroundColor: "#5AAEF3", boxShadow: "0 0 12px rgba(90,174,243,.6)", duration: 0.25, stagger: 0.09, delay: 0.2, scrollTrigger: st });
      gsap.fromTo(q("[data-sv-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: "power3.inOut", delay: 0.3, scrollTrigger: st });
      gsap.fromTo(q("[data-sv-ring]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", delay: 0.4, scrollTrigger: st });
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set(ref.current!.querySelectorAll("[data-sv-line],[data-sv-ring]"), { strokeDashoffset: 0 });
      gsap.set(ref.current!.querySelectorAll("[data-sv-seg]"), { backgroundColor: "#5AAEF3" });
    });
    return () => mm.revert();
  }, { scope: ref });
  return (
    <section ref={ref} className="relative overflow-hidden border-b border-border bg-[#0B0B0C] text-white">
      <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.05)]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-x-8 gap-y-12 px-4 py-20 sm:grid-cols-2 sm:px-6 lg:grid-cols-4" data-stagger>
        {stats.map((s, i) => (
          <div key={s.label} className="border-t border-white/10 pt-6">
            <p className="font-mono text-xs text-white/45">{s.tag}</p>
            <p className="mt-2 font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
              <span data-count={s.n}>{s.n}</span><span className="text-[#5AAEF3]">{s.suffix}</span>
            </p>
            <p className="mt-2 max-w-[26ch] font-mono text-xs leading-relaxed text-white/45">{s.label}</p>
            <StatViz kind={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- pinned horizontal "how it works" ---------------- */
function ScanMock() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[380px]">
      <div className="absolute inset-0 rounded-full border border-border bg-card shadow-float" />
      <div className="absolute inset-[14%] rounded-full border border-border" />
      <div className="absolute inset-[30%] rounded-full border border-border" />
      <div className="radar-sweep absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(43,143,224,.45), transparent 70deg)" }} />
      {[[28, 30], [66, 22], [74, 64], [36, 72], [52, 46]].map(([x, y], i) => (
        <span key={i} className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2B8FE0] ring-4 ring-[#2B8FE0]/25" style={{ left: `${x}%`, top: `${y}%` }}>
          <span className="absolute inset-0 animate-ping rounded-full bg-[#2B8FE0]/60" style={{ animationDelay: `${i * 0.3}s` }} />
        </span>
      ))}
      <div className="absolute -bottom-4 left-1/2 w-64 -translate-x-1/2 rounded-2xl border border-border bg-card p-3.5 shadow-float">
        <p className="text-sm font-bold">Skeniram Stomatolozi · Beograd</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="scanbar h-full w-1/3 rounded-full bg-[#2B8FE0]" /></div>
      </div>
    </div>
  );
}

function LeadsMock() {
  const rows = [["Dr Sveta Marković", "4.9", "410", 99], ["SP Dent", "4.9", "265", 97], ["Zubar Mitar M.", "4.7", "66", 82]] as const;
  return (
    <div className="mx-auto w-full max-w-[420px] space-y-3">
      {rows.map(([n, r, c, s], i) => (
        <div key={n} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft" style={{ transform: `translateX(${i * 14}px)` }}>
          <span className="grid size-11 place-items-center rounded-xl bg-fg font-display text-sm font-bold text-bg">{n.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{n}</p>
            <p className="flex items-center gap-1 text-xs text-muted-fg"><Star className="size-3.5 fill-amber-400 text-amber-400" />{r} · {c} · <span className="font-bold text-primary">{t("Nema sajt")}</span></p>
          </div>
          <span className="grid size-11 place-items-center rounded-full border-[3px] border-fg font-display text-xs font-extrabold">{s}</span>
        </div>
      ))}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4" style={{ transform: "translateX(42px)" }}>
        <div className="blur-[5px]"><p className="font-bold">{t("Skriveni biznis")}</p><p className="text-xs text-muted-fg">★ 4.8 · 120</p></div>
        <span className="absolute inset-y-0 right-3 my-auto inline-flex h-9 items-center gap-1.5 rounded-xl bg-fg px-3 text-xs font-bold text-bg"><Lock className="size-3.5" /> Pro</span>
      </div>
    </div>
  );
}

function SiteMock() {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-float">
        <div className="flex items-center gap-1.5 border-b border-border px-3 py-2.5">
          <span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" />
          <span className="ml-2 truncate rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-fg">finderlead/s/osmeh-81bb</span>
        </div>
        <div className="relative h-56 bg-gradient-to-br from-[#0E7490] to-[#083344] p-6 text-white">
          <p className="text-xs opacity-80">★★★★★ 4.8 · 233 recenzije</p>
          <p className="mt-3 font-display text-3xl leading-tight font-extrabold">Osmeh koji<br />traje ceo život</p>
          <span className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0E7490]">{t("Pozovi")}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-lg bg-muted" />)}</div>
      </div>
      <div className="relative -mt-6 ml-auto w-fit rounded-2xl border border-success/30 bg-card px-4 py-3 shadow-float">
        <p className="flex items-center gap-2 text-sm font-bold"><span className="grid size-6 place-items-center rounded-full bg-success text-white"><Check className="size-3.5" /></span> {t("Sajt je online")}</p>
      </div>
    </div>
  );
}

export function HowItWorksPinned() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const steps = [
    { icon: Radar, t: t("Skeniraj kraj"), d: t("Izaberi delatnost i grad. FinderLead pregleda do 60 biznisa sa Google Maps, samo u tom gradu i samo te delatnosti."), mock: <ScanMock /> },
    { icon: Star, t: t("Izaberi mete"), d: t("Ostaju samo oni bez sajta, rangirani po skoru. Više recenzija i bolja ocena znače klijenta koji ima novca i razloga da kupi."), mock: <LeadsMock /> },
    { icon: Globe, t: t("Objavi im sajt"), d: t("Jednim klikom gotov sajt sa njihovim podacima. Doteraj ga u editoru, objavi i pošalji vlasniku link pre prvog poziva."), mock: <SiteMock /> },
  ];

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current!;
      const distance = () => el.scrollWidth - window.innerWidth;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section.current, pin: true, scrub: 0.8, start: "top top", end: () => `+=${distance()}`, invalidateOnRefresh: true },
      });
      tl.to(el, { x: () => -distance(), ease: "none" }, 0).fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0);
    });
    return () => mm.revert();
  }, { scope: section });

  // The outer div is owned by React; GSAP wraps only the inner section in its pin spacer,
  // so React can still insert siblings (e.g. search results) before this block.
  return (
    <div>
    <section id="kako-radi" ref={section} className="relative overflow-hidden border-b border-border lg:h-screen">
      <div aria-hidden className="gridlines pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,#000,transparent)]" />
      <div className="relative mx-auto flex max-w-7xl items-end justify-between gap-6 px-4 pt-24 sm:px-6 lg:pt-28">
        <div>
          <p data-reveal><span className="eyebrow">{t("Kako radi")}</span></p>
          <h2 key={getLang()} className="mt-2 text-4xl font-extrabold sm:text-6xl" data-split="scroll"><Accent text={t("Od mape do klijenta.")} /></h2>
        </div>
        <div className="hidden w-48 lg:block">
          <div className="h-1 overflow-hidden rounded-full bg-muted"><div ref={bar} className="h-full origin-left rounded-full bg-fg" /></div>
          <p className="mt-2 text-right text-xs font-semibold text-muted-fg">{t("Skroluj")}</p>
        </div>
      </div>
      <div ref={track} className="relative flex flex-col gap-6 px-4 py-12 sm:px-6 lg:w-max lg:flex-row lg:gap-8 lg:py-14 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
        {steps.map(({ icon: Icon, t, d, mock }, i) => (
          <article key={t} className="grid w-full items-center gap-10 rounded-[32px] border border-border bg-card p-7 shadow-soft sm:p-10 lg:h-[calc(100vh-15rem)] lg:min-h-[460px] lg:w-[min(78vw,1080px)] lg:grid-cols-[1fr_1.1fr]">
            <div>
              <div className="flex items-center gap-4">
                <span className="font-display text-7xl leading-none font-extrabold text-muted sm:text-8xl" aria-hidden>0{i + 1}</span>
                <span className="grid size-12 place-items-center rounded-2xl bg-fg text-bg"><Icon className="size-6" aria-hidden /></span>
              </div>
              <h3 className="mt-6 text-3xl font-extrabold sm:text-4xl">{t}</h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-muted-fg">{d}</p>
            </div>
            <div className="py-4">{mock}</div>
          </article>
        ))}
        <div className="hidden w-[10vw] shrink-0 lg:block" aria-hidden />
      </div>
    </section>
    </div>
  );
}

/* ---------------- statement card: full-bleed panel shrinks into a card while the words light up ---------------- */
export function Manifesto() {
  const section = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const lead = t("Najbolji klijent je onaj koga konkurencija");
  const tail = t("još nije našla.");

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const words = gsap.utils.toArray<HTMLElement>("[data-mw]", section.current);
      const tl = gsap.timeline({ scrollTrigger: { trigger: section.current, pin: true, scrub: 0.7, start: "top top", end: "+=150%" } });
      tl.fromTo(card.current, { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: "inset(13% 9% 13% 9% round 44px)", ease: "power2.inOut", duration: 1 }, 0)
        .fromTo(words, { opacity: 0.14, filter: "blur(10px)", y: 12 }, { opacity: 1, filter: "blur(0px)", y: 0, stagger: 0.09, ease: "power1.out", duration: 0.4 }, 0.1)
        .fromTo(mark.current, { scale: 0.4, rotate: -25, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: "back.out(2.2)", duration: 0.4 }, 0.75);
    });
    mm.add("(prefers-reduced-motion: reduce)", () => { gsap.set(card.current, { clipPath: "inset(6% 4% 6% 4% round 36px)" }); });
    return () => mm.revert();
  }, { scope: section });

  const word = (w: string, i: number, serif = false) => <span key={i} data-mw className={`inline-block ${serif ? "accent-serif text-white/85" : ""}`}>{w}&nbsp;</span>;
  return (
    <div>
      <section ref={section} className="relative h-[100svh] overflow-hidden" aria-label={`${lead} ${tail}`}>
        <div ref={card} className="absolute inset-0 grid place-items-center overflow-hidden bg-[#2B8FE0] text-white" style={{ clipPath: "inset(0% 0% 0% 0% round 0px)" }}>
          <div aria-hidden className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1px)] [background-size:22px_22px]" />
          <div aria-hidden className="absolute -top-1/3 left-1/2 size-[70vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,.28),transparent_60%)]" />
          <div className="relative max-w-[min(68rem,80vw)] px-6 text-center">
            <p aria-hidden className="font-display text-[clamp(2rem,5.4vw,5.2rem)] leading-[1.02] font-extrabold tracking-tight">
              {lead.split(" ").map((w, i) => word(w, i))}
              {tail.split(" ").map((w, i) => word(w, 100 + i, true))}
            </p>
            <div ref={mark} className="mx-auto mt-10 grid size-16 place-items-center rounded-2xl bg-[#0B0B0C] text-white shadow-[0_20px_50px_-15px_rgba(0,0,0,.6)] sm:size-20"><LogoMark size={36} /></div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------------- final call to action ---------------- */
export function FinalCta() {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} className="relative overflow-hidden bg-[#0B0B0C] text-white"
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--cx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--cy", `${e.clientY - r.top}px`); }}>
      <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.06)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(500px circle at var(--cx, 70%) var(--cy, 30%), rgba(43,143,224,.28), transparent 60%)" }} />
      <div aria-hidden className="pointer-events-none absolute -right-20 -bottom-28 text-white/[.05]" data-parallax="0.25"><LogoMark size={520} /></div>
      <div className="relative mx-auto max-w-7xl px-4 py-32 sm:px-6 sm:py-40">
        <h2 key={getLang()} className="max-w-4xl text-5xl leading-[0.95] font-extrabold sm:text-8xl" data-split="scroll"><Accent text={t("Sledeći klijent je već na mapi.")} last={2} /></h2>
        <p className="mt-6 max-w-xl text-lg text-white/65" data-reveal>{t("Samo još ne zna da mu treba sajt. Skeniraj svoj grad za 10 sekundi i pošalji mu ga pre svih ostalih.")}</p>
        <div className="mt-10" data-reveal data-delay="0.15">
          <Magnetic strength={0.35}>
            <button onClick={scrollToSearch} className="group inline-flex h-16 cursor-pointer items-center gap-3 rounded-full bg-white px-9 font-display text-lg font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_20px_60px_-12px_rgba(90,174,243,.8)]">
              {t("Skeniraj besplatno")} <ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden />
            </button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

/* ---------------- footer ---------------- */
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const LEGAL_LINKS: [string, string][] = [["/pricing", "Cenovnik"], ["/terms", "Uslovi korišćenja"], ["/privacy", "Politika privatnosti"], ["/refund", "Povraćaj novca"]];

export function BigFooter({ onNav }: { onNav: (id: string) => void }) {
  const links: [string, string][] = [["pretraga", t("Pretraga")], ["kako-radi", t("Kako radi")], ["primeri", t("Primeri sajtova")], ["cene", t("Cene")], ["pitanja", t("Pitanja")]];
  return (
    <footer className="relative z-[1] overflow-hidden border-t border-border bg-card/80">
      {/* big wordmark sits behind the footer text as a watermark */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-[58%] opacity-[.07]">
        <div className="mx-auto max-w-7xl px-4 text-fg sm:px-6"><Logo fluid /></div>
      </div>
      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 pt-24 pb-14 sm:px-6 sm:pt-32 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo height={34} className="text-fg" />
          <p className="mt-4 max-w-sm text-muted-fg">{t("Pronalazi lokalne biznise bez sajta na Google Maps i pravi im sajt za par sekundi.")}</p>
        </div>
        <nav aria-label={t("Footer")}>
          <p className="text-xs font-bold tracking-[.14em] text-muted-fg uppercase">{t("Proizvod")}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:block sm:space-y-2.5">
            {links.map(([id, label]) => <li key={id}><button onClick={() => onNav(id)} className="cursor-pointer font-medium hover:text-primary">{t(label)}</button></li>)}
          </ul>
        </nav>
        <div>
          <p className="text-xs font-bold tracking-[.14em] text-muted-fg uppercase">{t("Podaci")}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted-fg">{t("Biznisi, ocene i radno vreme dolaze iz Google Maps Platform u trenutku pretrage.")}</p>
        </div>
        <nav aria-label={t("Pravno i kontakt")}>
          <p className="text-xs font-bold tracking-[.14em] text-muted-fg uppercase">{t("Pravno i kontakt")}</p>
          <ul className="mt-4 space-y-2.5">
            {LEGAL_LINKS.map(([href, label]) => <li key={href}><a href={href} className="font-medium hover:text-primary">{t(label)}</a></li>)}
            {CONTACT_EMAIL && <li><a href={`mailto:${CONTACT_EMAIL}`} className="font-medium hover:text-primary">{CONTACT_EMAIL}</a></li>}
          </ul>
        </nav>
      </div>
      <div className="relative z-10 border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-muted-fg sm:px-6">© {new Date().getFullYear()} FinderLead</p>
      </div>
    </footer>
  );
}
