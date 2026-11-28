"use client";

import { useEffect, useRef, useState } from "react";
import { Accent } from "./Accent";
import { ArrowUpRight, Plus } from "lucide-react";
import { DEMO } from "@/lib/demo-data";
import { buildSite } from "@/lib/site-template";
import { Modal } from "./ui";
import { Tilt } from "./motion";
import { t, getLang } from "@/lib/i18n";

/** Replaces the generic eyebrow: the product's own 3-step loop, lit up one step at a time. */
export function StepLoop() {
  const steps = [t("Skeniraj"), t("Pronađi"), t("Prodaj")];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % steps.length), 1800);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-label={t("Kako FinderLead radi")}>
      {steps.map((s, k) => (
        <li key={s} className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-2 text-sm font-extrabold tracking-[.16em] uppercase transition-colors duration-500 ${k === i ? "text-fg" : "text-muted-fg/70"}`}>
            <span className={`grid size-6 place-items-center rounded-md font-display text-xs transition-all duration-500 ${k === i ? "bg-primary text-white shadow-[0_0_0_4px_var(--ring)]" : "bg-muted text-muted-fg"}`}>{k + 1}</span>
            {t(s)}
          </span>
          {k < steps.length - 1 && (
            <span aria-hidden className="relative h-px w-10 overflow-hidden bg-border sm:w-16">
              <span className={`absolute inset-y-0 left-0 bg-primary transition-[width] duration-[1600ms] ease-linear ${k < i ? "w-full" : "w-0"}`} />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

const EXAMPLES = ["demo-1", "demo-2", "demo-3", "demo-4"].map((id) => DEMO.find((d) => d.id === id)!);

function Thumb({ html, title }: { html: string; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative aspect-[4/3] overflow-hidden bg-white">
      <iframe title={title} srcDoc={html} tabIndex={-1} aria-hidden loading="lazy" className="pointer-events-none absolute top-0 left-0 origin-top-left border-0" style={{ width: 1280, height: 960, transform: `scale(${scale})` }} />
    </div>
  );
}

/** Real output of the site generator for four example businesses. */
export function Examples() {
  const [open, setOpen] = useState<string | null>(null);
  const sites = EXAMPLES.map((b) => ({ b, html: buildSite(b) }));
  const cur = sites.find((s) => s.b.id === open);
  return (
    <section id="primeri" className="scroll-mt-24 border-t border-border bg-card/55">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p data-reveal><span className="eyebrow">{t("Primeri sajtova")}</span></p>
            <h2 key={getLang()} className="mt-2 text-4xl font-extrabold sm:text-6xl" data-split="scroll"><Accent text={t("Svaka delatnost dobija svoj izgled.")} last={2} /></h2>
          </div>
          <p className="max-w-sm text-muted-fg">{t("Ovo su pravi rezultati generatora: boje, fontovi i usluge se biraju po delatnosti, a tekst dolazi iz recenzija i podataka sa mape.")}</p>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {sites.map(({ b, html }) => (
            <li key={b.id}>
              <Tilt><button onClick={() => setOpen(b.id)} className="group block w-full cursor-pointer overflow-hidden rounded-2xl border border-border bg-bg text-left shadow-soft transition duration-300 hover:-translate-y-1.5 hover:border-fg/30 hover:shadow-float">
                <div className="flex items-center gap-1.5 border-b border-border bg-card px-3 py-2.5" aria-hidden>
                  <span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" /><span className="size-2.5 rounded-full bg-border" />
                  <span className="ml-2 truncate rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-fg">{b.category.toLowerCase()}</span>
                </div>
                <Thumb html={html} title={t("Primer sajta: {name}", { name: b.name })} />
                <div className="flex items-center justify-between gap-3 border-t border-border bg-card p-4">
                  <div className="min-w-0">
                    <p className="truncate font-display font-bold">{b.name}</p>
                    <p className="text-sm text-muted-fg">{t(b.category)}</p>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted transition group-hover:bg-fg group-hover:text-bg"><ArrowUpRight className="size-5" aria-hidden /></span>
                </div>
              </button></Tilt>
            </li>
          ))}
        </ul>
      </div>
      {cur && (
        <Modal size="full" title={t("Primer: {name}", { name: cur.b.name })} onClose={() => setOpen(null)}>
          <iframe title={t("Pregled sajta {name}", { name: cur.b.name })} srcDoc={cur.html} className="h-full min-h-[70vh] w-full rounded-2xl border border-border bg-white" />
        </Modal>
      )}
    </section>
  );
}

const FAQ = [
  ["Odakle dolaze podaci o biznisima?", "Direktno sa Google Maps, preko zvaničnog Google Places API-ja. Naziv, adresa, telefon, ocena, recenzije, radno vreme i fotografije su isti kao na mapi u trenutku pretrage."],
  ["Da li pretraga ostaje u gradu koji izaberem?", "Da. Prvo pronalazimo granice grada ili kraja koji upišeš, a zatim tražimo samo unutar njih. Ako upišeš Beograd, ne dobijaš Kragujevac."],
  ["Kako znate da biznis nema sajt?", "Google za svaki biznis čuva polje za website. Prikazujemo samo one kod kojih je to polje prazno, a zatvorene trajno preskačemo."],
  ["Šta je lead skor?", "Broj od 0 do 100. Raste sa brojem recenzija i ocenom, a manji je ako biznis nema telefon. Visok skor znači aktivan biznis sa zadovoljnim mušterijama, kome sajt donosi najviše."],
  ["Da li mogu da prodam sajt koji napravim?", "Da. Sajt je običan HTML fajl koji preuzmeš ili kopiraš, pošalješ vlasniku kao predlog i postaviš na bilo koji hosting kad se dogovorite."],
  ["Šta mi treba za pravo skeniranje?", "Google Maps API ključ sa uključenim Places API (New). Google daje mesečni besplatni kredit, pa za normalan rad obično nema troška. Uputstvo je u README fajlu projekta."],
] as const;

export function Faq() {
  return (
    <section id="pitanja" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p data-reveal><span className="eyebrow">{t("Pitanja")}</span></p>
          <h2 key={getLang()} className="mt-2 text-4xl font-extrabold sm:text-6xl" data-split="scroll"><Accent text={t("Sve što te zanima pre prve pretrage.")} last={2} /></h2>
        </div>
        <div className="divide-y divide-border border-y border-border" data-stagger>
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
                {t(q)}
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border transition duration-300 group-open:rotate-45 group-open:bg-fg group-open:text-bg"><Plus className="size-4" aria-hidden /></span>
              </summary>
              <p className="pr-12 pb-5 leading-relaxed text-muted-fg">{t(a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
