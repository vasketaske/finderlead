"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkCheck, BookmarkPlus, Check, Clock, Copy, Download, ExternalLink, Flame, Loader2, Lock, MapPin,
  Phone, Sparkles, Star, Wand2,
} from "lucide-react";
import { InitialsTile, Modal, ScoreRing, Stars } from "./ui";
import { SiteEditor } from "./SiteEditor";
import { LogoMark } from "./Logo";
import { leadScore, type BusinessDetails } from "@/lib/types";
import { buildAgentPrompt } from "@/lib/prompt";
import { buildSite } from "@/lib/site-template";
import { useAuth } from "@/lib/client";
import { t } from "@/lib/i18n";

type Tab = "overview" | "reviews" | "build";

export function DetailPanel({ id, city }: { id: string; city?: string }) {
  const { user, requireAuth, isSaved, saveLead, plan, openUpgrade } = useAuth();
  const planRef = useRef(plan);
  planRef.current = plan;
  const [editor, setEditor] = useState(false);
  // Runs after sign-in too, so it reads the plan through a ref instead of this render's value.
  const openEditor = () => requireAuth(() => (planRef.current.siteBuilder ? setEditor(true) : openUpgrade(t("Pravi i objavljuj sajtove uz Pro plan"))));
  const [d, setD] = useState<BusinessDetails | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [modal, setModal] = useState<null | { kind: "site" | "prompt"; html?: string }>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setD(null); setErr(null); setTab("overview");
    fetch(`/api/details?id=${encodeURIComponent(id)}${city ? `&city=${encodeURIComponent(city)}` : ""}`).then(async (r) => {
      const j = await r.json();
      if (!alive) return;
      if (!r.ok) setErr(j.error ?? t("Greška")); else setD(j);
    }).catch((e) => alive && setErr(String(e)));
    return () => { alive = false; };
  }, [id, city]);

  useEffect(() => { fetch("/api/generate").then((r) => r.json()).then((j) => setAiEnabled(j.enabled)).catch(() => {}); }, []);

  const [thumbScale, setThumbScale] = useState(0.42);
  const thumbRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = thumbRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setThumbScale(e.contentRect.width / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  });

  const site = useMemo(() => (d ? buildSite(d) : ""), [d]);
  const prompt = useMemo(() => (d ? buildAgentPrompt(d) : ""), [d]);

  if (err) return <div role="alert" className="rounded-3xl border border-danger/30 bg-danger-soft p-6 text-danger">{err}</div>;
  if (!d) return <DetailSkeleton />;

  const score = leadScore(d);
  const saved = isSaved(d.id);

  async function copy(text: string, key: string) {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1800); } catch { setCopied(null); }
  }

  async function aiGenerate() {
    setAiLoading(true); setAiErr(null);
    try {
      const r = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setModal({ kind: "site", html: j.html });
    } catch (e) { setAiErr((e as Error).message); } finally { setAiLoading(false); }
  }

  const reasons = [
    d.reviewCount && d.reviewCount >= 50 ? t("{n} recenzija: ljudi ga traže i ostavljaju utiske", { n: d.reviewCount }) : null,
    d.rating && d.rating >= 4.5 ? t("Ocena {r}: zadovoljni gosti su gotov materijal za sajt", { r: d.rating }) : null,
    d.phone ? t("Ima telefon: možeš da ga pozoveš već danas") : t("Nema telefon na mapi: poseti ih lično"),
    t("Nema sajt: konkurencija sa sajtom mu uzima klijente"),
  ].filter(Boolean) as string[];

  return (
    <article className="rise overflow-hidden rounded-3xl border border-border bg-card shadow-soft" aria-label={t("Detalji: {v}", { v: d.name })}>
      {/* header */}
      <div className="relative overflow-hidden bg-[#0B0B0C] px-5 pt-5 pb-6 text-white sm:px-6">
        {d.photos[0] ? <img src={d.photos[0]} alt="" className="absolute inset-0 size-full object-cover opacity-40" /> : <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.06)]" />}
        <div aria-hidden className="absolute -top-20 -right-16 size-64 rounded-full bg-[#2B8FE0]/40 blur-3xl" />
        <LogoMark size={150} className="pointer-events-none absolute -right-4 -bottom-10 text-white/[.06]" />
        <div className="relative flex items-start gap-4">
          <InitialsTile name={d.name} seed={d.category} size={56} className="ring-4 ring-white/10" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white/70">{d.category}</p>
            <h2 className="text-3xl font-extrabold leading-tight">{d.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              {d.rating != null && <span className="inline-flex items-center gap-1.5"><Star className="size-4 fill-amber-400 text-amber-400" aria-hidden /><b>{d.rating}</b><span className="text-white/70">· {t("{n} recenzija", { n: d.reviewCount ?? 0 })}</span></span>}
              {d.openNow != null && <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${d.openNow ? "bg-success/25 text-green-200" : "bg-white/15 text-white/80"}`}>{d.openNow ? t("Otvoreno") : t("Zatvoreno")}</span>}
              {d.priceLevel && <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-bold">{d.priceLevel}</span>}
            </div>
          </div>
          <div className="rounded-2xl bg-white p-1 text-black [--muted:#EDEDEF] [--fg:#0B0B0C]"><ScoreRing score={score} size={52} /></div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <button onClick={() => requireAuth(() => saveLead(d))} disabled={saved}
            className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${saved ? "bg-white/15 text-white" : "bg-white text-ink hover:bg-white/90"}`}>
            {saved ? <BookmarkCheck className="size-4" aria-hidden /> : <BookmarkPlus className="size-4" aria-hidden />} {saved ? t("Sačuvano u lidove") : t("Sačuvaj lid")}
          </button>
          {d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/15"><Phone className="size-4" aria-hidden /> {d.phone}</a>}
          {d.mapsUrl && <a href={d.mapsUrl} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/15"><ExternalLink className="size-4" aria-hidden /> Maps</a>}
        </div>
      </div>

      {/* tabs */}
      <div className="sticky top-0 z-10 flex gap-1 border-b border-border bg-card px-3 pt-2" role="tablist">
        {([["overview", t("Pregled")], ["reviews", t("Recenzije ({n})", { n: d.reviews.length })], ["build", t("Sajt i prompt")]] as [Tab, string][]).map(([tabId, label]) => (
          <button key={tabId} role="tab" aria-selected={tab === tabId} onClick={() => setTab(tabId)}
            className={`relative h-11 cursor-pointer px-3 text-sm font-semibold transition ${tab === tabId ? "text-primary" : "text-muted-fg hover:text-fg"}`}>
            {label}
            {tabId === "build" && <span className="ml-1.5 rounded-full bg-fg px-1.5 py-0.5 text-[10px] font-bold text-bg">AI</span>}
            <span className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full transition ${tab === tabId ? "bg-primary" : "bg-transparent"}`} />
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6">
        {tab === "overview" && (
          <div className="rise space-y-6">
            <div className="rounded-2xl border border-primary/25 bg-primary-soft p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-primary"><Flame className="size-4" aria-hidden /> {t("Zašto je ovo dobar lid")}</p>
              <ul className="space-y-1.5 text-sm">{reasons.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />{r}</li>)}</ul>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info icon={<MapPin className="size-4" />} label="Adresa">{d.address}</Info>
              <Info icon={<Phone className="size-4" />} label="Telefon">{d.phone ?? t("Nije naveden")}</Info>
            </dl>
            {d.summary && <p className="text-[15px] leading-relaxed text-muted-fg">{d.summary}</p>}
            {d.amenities && d.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">{d.amenities.map((a) => <span key={a} className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-semibold">{a}</span>)}</div>
            )}
            {d.hours && d.hours.length > 0 && (
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><Clock className="size-4 text-primary" aria-hidden /> {t("Radno vreme")}</h3>
                <ul className="divide-y divide-border rounded-2xl border border-border text-sm">
                  {d.hours.map((h) => { const [day, ...rest] = h.split(":"); return <li key={h} className="flex justify-between gap-4 px-4 py-2.5"><span className="text-muted-fg">{day}</span><span className="font-semibold tabular-nums">{rest.join(":").trim()}</span></li>; })}
                </ul>
              </section>
            )}
            {d.photos.length > 1 && (
              <div className="grid grid-cols-4 gap-2">{d.photos.slice(1, 9).map((p) => <img key={p} src={p} alt={t("Fotografija – {name}", { name: d.name })} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />)}</div>
            )}
          </div>
        )}

        {tab === "reviews" && (
          <div className="rise">
            {d.reviews.length === 0 ? <p className="text-sm text-muted-fg">{t("Nema dostupnih recenzija.")}</p> : (
              <ul className="space-y-3">
                {d.reviews.map((r, i) => (
                  <li key={i} className="rounded-2xl border border-border p-4">
                    <div className="flex items-center gap-3">
                      <InitialsTile name={r.author} seed={r.author} size={36} className="rounded-full" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{r.author}</p>
                        <div className="flex items-center gap-2"><Stars value={r.rating} size={12} /><span className="text-xs text-muted-fg">{r.time}</span></div>
                      </div>
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed">{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "build" && (
          <div className="rise space-y-4">
            {!user && (
              <div className="flex items-start gap-3 rounded-2xl bg-primary-soft p-4 text-sm">
                <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <p><b>{t("Potreban je nalog.")}</b> {t("Napravi besplatan nalog da kopiraš AI prompt i sačuvaš ovaj biznis. Sajt i objava su u Pro planu.")}</p>
              </div>
            )}
            {/* site card */}
            <div className="overflow-hidden rounded-2xl border border-border">
              <div ref={thumbRef} className="relative h-56 overflow-hidden border-b border-border bg-bg">
                <iframe title={t("Minijatura sajta {v}", { v: d.name })} srcDoc={site} tabIndex={-1} aria-hidden className={`pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white ${plan.siteBuilder ? "" : "blur-[3px]"}`} style={{ width: 1280, height: 900, transform: `scale(${thumbScale})` }} />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent" />
                {!plan.siteBuilder && <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-fg px-3 py-1 text-xs font-bold text-bg"><Lock className="size-3.5" aria-hidden /> Pro</span>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{t("Gotov sajt + vizuelni editor")}</p>
                  <p className="text-sm text-muted-fg">{t("Menjaj boje, tekst i sekcije, pa ga objavi online jednim klikom.")}</p>
                </div>
                <button onClick={openEditor} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 font-semibold">
                  {plan.siteBuilder || !user ? <Wand2 className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />} {plan.siteBuilder || !user ? t("Otvori editor") : t("Otključaj u Pro")}
                </button>
              </div>
            </div>
            {/* prompt card */}
            <div className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">{t("Prompt za AI agenta")}</p>
                  <p className="text-sm text-muted-fg">{t("Za Claude Code, Cursor, v0, Lovable ili Bolt.")}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => requireAuth(() => setModal({ kind: "prompt" }))} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted">{t("Prikaži")}</button>
                  <button onClick={() => requireAuth(() => copy(prompt, "prompt"))} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold">
                    {copied === "prompt" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied === "prompt" ? t("Kopirano") : t("Kopiraj")}
                  </button>
                </div>
              </div>
              <pre className="mt-3 max-h-28 overflow-hidden rounded-xl bg-bg p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-fg [mask-image:linear-gradient(180deg,#000_40%,transparent)]">{prompt.slice(0, 420)}</pre>
            </div>
            {aiEnabled && (
              <button onClick={() => requireAuth(aiGenerate)} disabled={aiLoading} className="btn-primary inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 font-semibold disabled:cursor-wait">
                {aiLoading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
                {aiLoading ? t("Claude pravi unikatan sajt (do 2 min)…") : t("Generiši unikatan sajt sa Claude AI")}
              </button>
            )}
            {aiErr && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{aiErr}</p>}
          </div>
        )}
      </div>

      {editor && <SiteEditor d={d} onClose={() => setEditor(false)} />}
      {modal && (
        <Modal size="full" title={modal.kind === "site" ? t("Sajt: {name}", { name: d.name }) : t("Prompt za AI agenta")} onClose={() => setModal(null)}
          actions={modal.kind === "site" ? (
            <>
              <button onClick={() => copy(modal.html!, "html")} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted sm:px-4">
                {copied === "html" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}<span className="hidden sm:inline">{copied === "html" ? t("Kopirano") : t("Kopiraj HTML")}</span>
              </button>
              <button onClick={() => download(`${slug(d.name)}.html`, modal.html!)} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold sm:px-4">
                <Download className="size-4" aria-hidden /><span className="hidden sm:inline">{t("Preuzmi HTML")}</span>
              </button>
            </>
          ) : (
            <button onClick={() => copy(prompt, "prompt")} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold">
              {copied === "prompt" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied === "prompt" ? t("Kopirano") : t("Kopiraj prompt")}
            </button>
          )}>
          {modal.kind === "site"
            ? <iframe title={t("Pregled sajta {v}", { v: d.name })} srcDoc={modal.html} className="h-full min-h-[70vh] w-full rounded-2xl border border-border bg-white" />
            : <pre className="min-h-full overflow-auto rounded-2xl bg-[#0B0B0C] p-5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-slate-100">{prompt}</pre>}
        </Modal>
      )}
    </article>
  );
}

function Info({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-bg p-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-card text-primary shadow-soft" aria-hidden>{icon}</span>
      <div className="min-w-0"><dt className="text-xs font-semibold text-muted-fg">{t(label)}</dt><dd className="font-semibold">{children}</dd></div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card" aria-busy="true" aria-label={t("Učitavanje detalja")}>
      <div className="h-44 animate-pulse bg-[#0B0B0C]" />
      <div className="space-y-3 p-6">{[70, 50, 90, 60].map((w) => <div key={w} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />)}</div>
    </div>
  );
}

function slug(s: string) {
  return s.toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/html" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
