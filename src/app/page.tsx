"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, ChevronDown, Info, Loader2, MapPin, Search } from "lucide-react";
import { AuthProvider, useAuth } from "@/lib/client";
import { Navbar, type View } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";
import { HeroLens } from "@/components/HeroLens";
import { LockedCard, ResultCard } from "@/components/ResultCard";
import { PricingSection, UpgradeModal } from "@/components/Pricing";
import { BigFooter, FinalCta, HowItWorksPinned, StatsBand } from "@/components/Landing";
import { MotionRoot, ScrollTrigger, SmoothScroll, Tilt, ViewTransition } from "@/components/motion";
import { DetailPanel } from "@/components/DetailPanel";
import { AdminView, DashboardView } from "@/components/Dashboard";
import { GiftModal } from "@/components/GiftModal";
import { PromoLinkDialog } from "@/components/Promo";
import { UpdateToast } from "@/components/UpdateToast";
import { Preloader, ScrollProgress } from "@/components/Preloader";
import { SettingsView, type SettingsTab } from "@/components/Settings";
import { LogoMark } from "@/components/Logo";
import { CATEGORIES } from "@/lib/categories";
import { Examples, Faq, StepLoop } from "@/components/Sections";
import type { Business, SearchResponse } from "@/lib/types";
import { leadScore } from "@/lib/types";
import { LangProvider, t, t as tr, useLang, getLang } from "@/lib/i18n";

const QUICK = ["Restorani", "Frizerski saloni", "Auto servisi", "Stomatolozi", "Teretane"];
type SortKey = "score" | "reviews" | "rating";

export default function Page() {
  return (
    <LangProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </LangProvider>
  );
}

function App() {
  const { lang } = useLang(); // re-render the whole app when the language changes
  const [view, setView] = useState<View>("search");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("profil");
  const openSettings = (t: SettingsTab) => { setSettingsTab(t); setView("settings"); window.scrollTo({ top: 0 }); };
  return (
    <MotionRoot deps={[view, lang]}>
    <div className="flex min-h-dvh flex-col">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top,0px)] bg-bg" />
      <SmoothScroll />
      <Preloader />
      <ScrollProgress />
      <Navbar view={view} setView={setView} openSettings={openSettings} />
      <div className="flex-1">
        {view === "search" ? <SearchView /> : (
          <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <ViewTransition k={view + (view === "settings" ? settingsTab : "")}>
              {view === "admin" ? <AdminView /> : view === "settings" ? <SettingsView tab={settingsTab} setTab={setSettingsTab} /> : <DashboardView onSearch={() => setView("search")} />}
            </ViewTransition>
          </main>
        )}
      </div>
      <BigFooter onNav={(id) => { setView("search"); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 80); }} />
      <AuthModal />
      <UpgradeModal />
      <GiftModal />
      <PromoLinkDialog />
      <UpdateToast />
    </div>
    </MotionRoot>
  );
}

function useCountUp(value: number, ms = 900) {
  const [n, setN] = useState(value);
  const prev = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    const from = prev.current; prev.current = value;
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setN(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return n;
}

function SearchView() {
  const [category, setCategory] = useState<string>(CATEGORIES[0].label);
  const [city, setCity] = useState("Beograd");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [lastQuery, setLastQuery] = useState({ category: "", city: "" });
  const [sort, setSort] = useState<SortKey>("score");
  const [minReviews, setMinReviews] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const results = useMemo(() => {
    const all = data?.results ?? [];
    const list = all.filter((b) => !b.locked && (b.reviewCount ?? 0) >= minReviews);
    const key = (b: Business) => sort === "score" ? leadScore(b) : sort === "reviews" ? b.reviewCount ?? 0 : b.rating ?? 0;
    return [...[...list].sort((a, b) => key(b) - key(a)), ...all.filter((b) => b.locked)];
  }, [data, sort, minReviews]);

  async function scan(e?: React.FormEvent) {
    e?.preventDefault();
    if (!city.trim()) { setError(t("Upiši grad ili kraj koji želiš da skeniraš.")); return; }
    setLoading(true); setError(null); setSelectedId(null); setData(null);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    try {
      const res = await fetch("/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, city }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? t("Pretraga nije uspela. Pokušaj ponovo."));
      setData(json);
      setLastQuery({ category, city });
      if (json.results?.[0] && window.innerWidth >= 1024) setSelectedId(json.results[0].id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const showResults = loading || data || error;
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 120); return () => clearTimeout(t); }, [showResults, data]);

  return (
    <>
      {/* HERO */}
      <section id="pretraga" className="relative -mt-20 overflow-hidden pt-20">
        <div aria-hidden className="gridlines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_30%_0%,#000_30%,transparent)]" />
        <div aria-hidden className="aurora pointer-events-none absolute top-1/3 -left-40 size-[480px] rounded-full bg-fg/[.06] blur-[110px]" />
        <div aria-hidden className="aurora pointer-events-none absolute -top-48 right-[-15%] size-[720px] rounded-full bg-accent/15 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pt-14 pb-24 sm:px-6 lg:grid-cols-[1.08fr_1fr] lg:pt-20">
          <div className="min-w-0">
            <div className="rise"><StepLoop /></div>
            <h1 key={getLang()} className="mt-6 text-[2.9rem] leading-[0.98] font-extrabold sm:text-7xl" data-split="load">
              {t("Nađi biznise")} <span className="text-primary">{t("bez sajta.").replace(" ", "\u00a0")}</span><br />{t("Pre konkurencije.")}
            </h1>
            <p className="rise mt-6 max-w-xl text-lg leading-relaxed text-muted-fg" style={{ animationDelay: ".35s" }}>
              {t("FinderLead skenira Google Maps, pronalazi biznise koji nemaju website i od njihovih recenzija pravi gotov sajt ili prompt za tvog AI agenta.")}
            </p>

            {/* Search — joined control group (21st.dev "Search Bar with Category Filter") */}
            <form onSubmit={scan} role="search" aria-label={t("Skeniranje Google Maps")} className="rise mt-9 max-w-2xl" style={{ animationDelay: ".45s" }}>
              <div className="flex flex-col rounded-2xl border border-border bg-card p-1.5 shadow-float focus-within:border-accent/60 focus-within:shadow-[var(--glow)] sm:flex-row sm:items-stretch">
                <label className="relative flex cursor-pointer flex-col justify-center rounded-xl px-4 py-2 transition hover:bg-muted sm:w-56">
                  <span className="text-[11px] font-bold tracking-[.14em] text-muted-fg uppercase">{t("Delatnost")}</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="cursor-pointer appearance-none bg-transparent pr-6 text-[15px] font-bold outline-none">
                    {CATEGORIES.map((c) => <option key={c.label} value={c.label}>{t(c.label)}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 bottom-3 size-4 text-muted-fg" aria-hidden />
                </label>
                <span aria-hidden className="mx-1 my-2 hidden w-px bg-border sm:block" />
                <label className="flex flex-1 cursor-text flex-col justify-center rounded-xl px-4 py-2 transition hover:bg-muted">
                  <span className="text-[11px] font-bold tracking-[.14em] text-muted-fg uppercase">{t("Lokacija")}</span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                    <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t("Grad, opština ili kraj")} className="w-full bg-transparent text-[15px] font-bold outline-none placeholder:font-medium placeholder:text-muted-fg" />
                  </span>
                </label>
                <button type="submit" disabled={loading} className="btn-primary mt-1.5 inline-flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl px-7 font-display text-base font-bold disabled:cursor-wait sm:mt-0">
                  {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Search className="size-5" aria-hidden />}
                  {loading ? t("Skeniram…") : t("Skeniraj")}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-fg">{t("Brzo:")}</span>
                {QUICK.map((q) => (
                  <button key={q} type="button" onClick={() => setCategory(q)} aria-pressed={category === q}
                    className={`h-9 cursor-pointer rounded-full border px-3.5 text-sm font-semibold transition ${category === q ? "border-fg bg-fg text-bg" : "border-border bg-card hover:border-fg/40"}`}>{t(q)}</button>
                ))}
              </div>
            </form>
          </div>
          <div className="rise hidden px-8 sm:block lg:px-0" style={{ animationDelay: ".2s" }} data-parallax="0.08"><Tilt max={6}><HeroLens /></Tilt></div>
        </div>
      </section>

      <Marquee />
      <StatsBand />

      {/* RESULTS */}
      {showResults && (
        <section ref={resultsRef} className="scroll-mt-24 bg-bg" aria-label={t("Rezultati")}>
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            {error && <div role="alert" className="mb-6 rounded-2xl border border-danger/30 bg-danger-soft px-5 py-4 text-sm text-danger"><b>{t("Pretraga nije uspela.")}</b> {t(error)}</div>}
            {loading && <ScanningState category={category} city={city} />}
            {data && <Results data={data} q={lastQuery} results={results} sort={sort} setSort={setSort} minReviews={minReviews} setMinReviews={setMinReviews} selectedId={selectedId} setSelectedId={setSelectedId} />}
          </div>
        </section>
      )}

      <HowItWorksPinned />
      <Examples />
      <PricingSection />
      <FinalCta />
      <Faq />

      {selectedId && (
        <div className="fade fixed inset-0 z-40 flex items-end bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setSelectedId(null)}>
          <div className="pop max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-bg p-2 pb-[max(8px,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-border" aria-hidden />
            <DetailPanel id={selectedId} city={lastQuery.city} />
            <button onClick={() => setSelectedId(null)} className="mt-2 h-12 w-full cursor-pointer rounded-2xl bg-card font-semibold">{t("Zatvori")}</button>
          </div>
        </div>
      )}
    </>
  );
}

function Results({ data, q, results, sort, setSort, minReviews, setMinReviews, selectedId, setSelectedId }: {
  data: SearchResponse; q: { category: string; city: string }; results: Business[]; sort: SortKey; setSort: (s: SortKey) => void;
  minReviews: number; setMinReviews: (n: number) => void; selectedId: string | null; setSelectedId: (id: string) => void;
}) {
  const { openUpgrade } = useAuth();
  const unlock = () => openUpgrade(t("Otključaj još {n} {w} iz ovog skena", { n: data.lockedCount, w: t(data.lockedCount === 1 ? t("lid") : t("lidova")) }));
  return (
    <>
      <div className="rise mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm font-bold tracking-[.14em] text-primary uppercase">{t(q.category)} · {q.city}</p>
          <h2 className="mt-1 text-4xl font-extrabold sm:text-5xl"><span className="tabular-nums">{data.results.length}</span> {t("bez sajta")}</h2>
        </div>
        <div className="flex gap-2">
          <Stat label="skenirano" value={data.scanned} />
          <Stat label="bez sajta" value={data.results.length} tone="primary" />
          <Stat label="vrući lidovi" value={data.results.filter((b) => leadScore(b) >= 70).length} tone="ink" />
        </div>
      </div>
      {data.lockedCount > 0 && <LockBanner shown={data.results.length - data.lockedCount} total={data.results.length} plan={data.plan} />}
      {data.mode === "demo" && (
        <p className="mb-6 flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-soft">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span><b>{t("Demo režim:")}</b> {t("ovo su primeri, ne prave firme. Prave biznise sa Google Maps dobijaš kad pokreneš aplikaciju sa svojim")} <code className="rounded bg-muted px-1.5 py-0.5 text-xs">GOOGLE_MAPS_API_KEY</code> (vidi README).</span>
        </p>
      )}

      {data.results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <Search className="mx-auto size-8 text-muted-fg" aria-hidden />
          <p className="mt-3 font-display text-xl font-bold">{t("Nema biznisa bez sajta za „{c}“ u {city}", { c: t(q.category), city: q.city })}</p>
          <p className="mx-auto mt-1 max-w-md text-muted-fg">{data.mode === "demo" ? t("Demo podaci imaju samo po nekoliko primera. Sa pravim Google ključem pretražuje se cela mapa.") : t("Svi pronađeni već imaju sajt. Probaj susedni kraj ili drugu delatnost.")}</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 shadow-soft">
                <ArrowUpDown className="size-4 text-muted-fg" aria-hidden />
                <span className="sr-only">{t("Sortiraj")}</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="cursor-pointer bg-transparent font-semibold outline-none">
                  <option value="score">{t("Najbolji lidovi")}</option>
                  <option value="reviews">{t("Najviše recenzija")}</option>
                  <option value="rating">{t("Najbolja ocena")}</option>
                </select>
              </label>
              <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 shadow-soft">
                <span className="text-muted-fg">{t("Min. recenzija")}</span>
                <select value={minReviews} onChange={(e) => setMinReviews(Number(e.target.value))} className="cursor-pointer bg-transparent font-semibold outline-none">
                  {[0, 10, 50, 100].map((n) => <option key={n} value={n}>{n}+</option>)}
                </select>
              </label>
            </div>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-muted-fg">{t("Nijedan ne prolazi filter. Smanji minimum recenzija.")}</div>
            ) : (
              <ul className="space-y-3" aria-label={t("Biznisi bez sajta")}>
                {results.map((b, i) => (
                  <li key={b.id} className="rise" style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
                    {b.locked ? <LockedCard b={b} onUnlock={() => unlock()} /> : <ResultCard b={b} active={b.id === selectedId} onSelect={() => setSelectedId(b.id)} />}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="hidden min-w-0 lg:block">
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-auto rounded-3xl">
              {selectedId ? <DetailPanel id={selectedId} city={q.city} /> : (
                <div className="grid h-80 place-items-center rounded-3xl border border-dashed border-border bg-card text-center text-muted-fg">
                  <div><Search className="mx-auto mb-2 size-8" aria-hidden />{t("Izaberi biznis sa liste")}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "primary" | "ink" }) {
  const n = useCountUp(value);
  const box = tone === "ink" ? "bg-fg text-bg border-fg" : "bg-card border-border";
  return (
    <div className={`min-w-26 rounded-2xl border px-4 py-3 shadow-soft ${box}`}>
      <div className={`font-display text-3xl leading-none font-extrabold tabular-nums ${tone === "primary" ? "text-primary" : ""}`}>{n}</div>
      <div className={`mt-1 text-xs font-semibold ${tone === "ink" ? "opacity-70" : "text-muted-fg"}`}>{t(label)}</div>
    </div>
  );
}

function ScanningState({ category, city }: { category: string; city: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="rise">
      <div className="mb-8 flex items-center gap-5 rounded-3xl bg-ink p-6 text-on-ink">
        <div className="relative grid size-16 shrink-0 place-items-center rounded-full border border-white/15">
          <div className="radar-sweep absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(90,174,243,.65), transparent 80deg)" }} />
          <div className="absolute inset-[30%] rounded-full border border-white/20" />
          <span className="relative size-2 rounded-full bg-[#5AAEF3]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold">{t("Skeniram „{c}“ u {city}…", { c: t(category), city })}</p>
          <p className="text-sm text-white/60">{t("Proveravam koji biznisi nemaju website.")}</p>
          <div className="mt-3 h-1 max-w-md overflow-hidden rounded-full bg-white/10"><div className="scanbar h-full w-1/3 rounded-full bg-[#5AAEF3]" /></div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[5fr_7fr]">
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-card" style={{ animationDelay: `${i * 120}ms` }} />)}</div>
        <div className="hidden h-[420px] animate-pulse rounded-3xl bg-card lg:block" />
      </div>
    </div>
  );
}

function Marquee() {
  const items = CATEGORIES.map((c) => c.label);
  return (
    <div className="relative overflow-hidden border-y border-border bg-card py-5" aria-hidden>
      <div data-skew><div className="marquee flex w-max gap-10 whitespace-nowrap">
        {[...items, ...items].map((t, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-2xl font-extrabold tracking-tight text-fg/85 sm:text-3xl">
            {tr(t)}<LogoMark size={22} className="text-primary" />
          </span>
        ))}
      </div></div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-card" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-card" />
    </div>
  );
}

function LockBanner({ shown, total, plan }: { shown: number; total: number; plan: string }) {
  const { openUpgrade } = useAuth();
  return (
    <div className="rise mb-6 flex flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl bg-[#0B0B0C] p-5 text-white sm:flex-row sm:items-center">
      <div className="flex items-center gap-4">
        <div className="relative grid size-12 shrink-0 place-items-center rounded-xl bg-white/10">
          <span className="font-display text-lg font-extrabold">{shown}/{total}</span>
        </div>
        <div>
          <p className="font-display text-lg font-bold">{t("Vidiš {shown} od {total} biznisa bez sajta", { shown, total })}</p>
          <p className="text-sm text-white/65">{plan === "free" ? t("Free plan otključava 3 lida po skenu. Pro otključava 20, Ultra sve.") : t("Pro plan otključava 20 lidova po skenu. Ultra otključava sve.")}</p>
        </div>
      </div>
      <button onClick={() => openUpgrade(t("Otključaj svih {n} lidova", { n: total }))} className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 font-display font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_12px_36px_-10px_rgba(90,174,243,.7)]">
        {t("Nadogradi plan")}
      </button>
    </div>
  );
}
