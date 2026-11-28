"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Select } from "./Select";
import { createPortal } from "react-dom";
import { Check, Copy, Download, ExternalLink, Globe, Loader2, Monitor, MousePointerClick, Plus, RotateCcw, Smartphone, Trash2, X } from "lucide-react";
import { buildSite, defaultSiteOptions, SITE_FONTS, type SiteOptions } from "@/lib/site-template";
import type { BusinessDetails } from "@/lib/types";
import { useAuth } from "@/lib/client";
import { t } from "@/lib/i18n";

const SWATCHES = ["#B45309", "#BE185D", "#DC2626", "#0E7490", "#7C3AED", "#2563EB", "#15803D", "#111827"];
const SECTIONS: [keyof SiteOptions["show"], string][] = [["services", t("Usluge")], ["reviews", t("Recenzije")], ["gallery", t("Galerija")], ["hours", t("Radno vreme i mapa")], ["contact", t("Poziv na kraju")]];

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Visual editor: change colors, font, texts and sections, edit text directly on the page, then download or publish. */
export function SiteEditor({ d, onClose }: { d: BusinessDetails; onClose: () => void }) {
  const { plan, openUpgrade } = useAuth();
  const initial = useMemo(() => defaultSiteOptions(d), [d]);
  const [o, setO] = useState<SiteOptions>(initial);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [inline, setInline] = useState(false);
  const [inlineDirty, setInlineDirty] = useState(false);
  const [pane, setPane] = useState<"edit" | "preview">("preview");
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string; upgrade?: boolean } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const debounced = useDebounced(o, 250);
  const html = useMemo(() => buildSite(d, debounced), [d, debounced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  // Panel edits rebuild the page, which replaces any direct text edits.
  const set = (patch: Partial<SiteOptions>) => { setO((x) => ({ ...x, ...patch })); setInlineDirty(false); };

  function applyInline() {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.designMode = inline ? "on" : "off";
    doc.querySelectorAll(".reveal").forEach((el) => el.classList.add("on"));
    doc.addEventListener("input", () => setInlineDirty(true));
    doc.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => { if (doc.designMode === "on") e.preventDefault(); }));
  }
  useEffect(applyInline, [inline]);

  /** The page as it is now, including direct text edits. */
  function currentHtml() {
    const doc = frame.current?.contentDocument;
    if (inlineDirty && doc) {
      const wasOn = doc.designMode === "on";
      doc.designMode = "off";
      const out = "<!doctype html>\n" + doc.documentElement.outerHTML;
      if (wasOn) doc.designMode = "on";
      return out;
    }
    return buildSite(d, o);
  }

  async function copyHtml() {
    try { await navigator.clipboard.writeText(currentHtml()); setMsg({ kind: "ok", text: t("HTML je kopiran.") }); } catch { setMsg({ kind: "err", text: t("Kopiranje nije uspelo. Koristi Preuzmi.") }); }
  }
  function download() {
    const slug = d.name.toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const url = URL.createObjectURL(new Blob([currentHtml()], { type: "text/html" }));
    Object.assign(document.createElement("a"), { href: url, download: `${slug || "sajt"}.html` }).click();
    URL.revokeObjectURL(url);
  }
  async function publish() {
    if (plan.publishedSites === 0) { openUpgrade(t("Objavi sajt online uz Pro plan")); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ placeId: d.id, name: d.name, html: currentHtml() }) });
      const j = await r.json();
      if (!r.ok) { setMsg({ kind: "err", text: j.error ?? t("Objava nije uspela."), upgrade: j.upgrade }); return; }
      setPublished(`${window.location.origin}${j.url}`);
    } catch { setMsg({ kind: "err", text: t("Objava nije uspela. Proveri internet i pokušaj ponovo.") }); }
    finally { setBusy(false); }
  }

  const field = "w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]";

  return createPortal(
    <div className="fade fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={t("Editor sajta: {v}", { v: d.name })}>
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2.5 sm:px-4">
        <button onClick={onClose} className="grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-muted" aria-label={t("Zatvori editor")}><X className="size-5" /></button>
        <div className="mr-auto min-w-0">
          <p className="text-xs font-semibold text-muted-fg">{t("Editor sajta")}</p>
          <p className="truncate font-display font-bold">{d.name}</p>
        </div>
        <div className="flex rounded-xl bg-muted p-1 lg:hidden" role="tablist">
          {(["edit", "preview"] as const).map((p) => (
            <button key={p} role="tab" aria-selected={pane === p} onClick={() => setPane(p)} className={`h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold ${pane === p ? "bg-card shadow-soft" : "text-muted-fg"}`}>{p === "edit" ? "Uredi" : t("Pregled")}</button>
          ))}
        </div>
        <div className="hidden rounded-xl bg-muted p-1 sm:flex">
          {([["desktop", Monitor], ["mobile", Smartphone]] as const).map(([k, Icon]) => (
            <button key={k} onClick={() => setDevice(k)} aria-pressed={device === k} className={`grid size-9 cursor-pointer place-items-center rounded-lg ${device === k ? "bg-card shadow-soft" : "text-muted-fg"}`} aria-label={k === "desktop" ? t("Računar") : t("Telefon")}><Icon className="size-4" /></button>
          ))}
        </div>
        <button onClick={() => setInline((v) => !v)} aria-pressed={inline} className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${inline ? "bg-primary text-white" : "border border-border hover:bg-muted"}`}>
          <MousePointerClick className="size-4" aria-hidden /><span className="hidden md:inline">{inline ? t("Klikni tekst i piši") : t("Uredi tekst na stranici")}</span>
        </button>
        <button onClick={copyHtml} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted" aria-label={t("Kopiraj HTML")}><Copy className="size-4" /><span className="hidden xl:inline">{t("Kopiraj")}</span></button>
        <button onClick={download} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted" aria-label={t("Preuzmi HTML")}><Download className="size-4" /><span className="hidden xl:inline">{t("Preuzmi")}</span></button>
        <button onClick={publish} disabled={busy} className="btn-primary inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-bold disabled:cursor-wait">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Globe className="size-4" aria-hidden />}{published ? t("Objavi izmene") : t("Objavi sajt")}
        </button>
      </div>

      {(published || msg) && (
        <div className={`flex flex-wrap items-center gap-3 border-b px-4 py-2.5 text-sm ${msg?.kind === "err" ? "border-danger/30 bg-danger-soft text-danger" : "border-success/30 bg-success-soft"}`} role="status">
          {msg?.kind === "err" ? (
            <>
              <span>{msg.text}</span>
              {msg.upgrade && <button onClick={() => openUpgrade()} className="cursor-pointer font-bold underline">{t("Pogledaj planove")}</button>}
            </>
          ) : published ? (
            <>
              <Check className="size-4 text-success" aria-hidden /><b className="text-success">{t("Sajt je online:")}</b>
              <a href={published} target="_blank" rel="noopener" className="min-w-0 truncate font-mono text-xs font-semibold text-fg underline">{published}</a>
              <button onClick={() => navigator.clipboard.writeText(published).then(() => setMsg({ kind: "ok", text: t("Link je kopiran.") })).catch(() => {})} className="cursor-pointer font-semibold underline">{t("Kopiraj link")}</button>
              <a href={published} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold underline">{t("Otvori")} <ExternalLink className="size-3.5" /></a>
              {msg && <span className="text-muted-fg">· {msg.text}</span>}
            </>
          ) : <span>{msg?.text}</span>}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* panel */}
        <aside className={`w-full shrink-0 overflow-y-auto border-r border-border bg-card p-4 lg:block lg:w-[360px] ${pane === "edit" ? "block" : "hidden"}`}>
          <Group title={t("Boja")}>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((c) => (
                <button key={c} onClick={() => set({ primary: c })} aria-label={t("Boja {v}", { v: c })} aria-pressed={o.primary.toLowerCase() === c.toLowerCase()}
                  className={`size-9 cursor-pointer rounded-full border-2 transition ${o.primary.toLowerCase() === c.toLowerCase() ? "scale-110 border-fg" : "border-transparent"}`} style={{ background: c }} />
              ))}
              <label className="relative grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full border border-border" title={t("Svoja boja")}>
                <Plus className="pointer-events-none size-4" aria-hidden />
                <input type="color" value={o.primary} onChange={(e) => set({ primary: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t("Izaberi svoju boju")} />
              </label>
            </div>
          </Group>
          <Group title={t("Font naslova")}>
            <Select label={t("Font naslova")} value={o.font} onChange={(v) => set({ font: v })} options={SITE_FONTS.map((f) => ({ value: f as string, label: f }))} className={`${field} w-full`} />
          </Group>
          <Group title={t("Naslovna")}>
            <Label text={t("Naslov")}><input value={o.headline} onChange={(e) => set({ headline: e.target.value })} className={field} /></Label>
            <Label text={t("Podnaslov")}><textarea rows={3} value={o.tagline} onChange={(e) => set({ tagline: e.target.value })} className={field} /></Label>
          </Group>
          <Group title={t("O nama")}>
            <Label text={t("Naslov sekcije")}><input value={o.aboutTitle} onChange={(e) => set({ aboutTitle: e.target.value })} className={field} /></Label>
            <Label text={t("Tekst")}><textarea rows={5} value={o.about} onChange={(e) => set({ about: e.target.value })} className={field} /></Label>
          </Group>
          <Group title={t("Usluge")}>
            {o.services.map(([h, desc], i) => (
              <div key={i} className="space-y-1.5 rounded-xl border border-border p-2.5">
                <div className="flex gap-1.5">
                  <input value={h} onChange={(e) => set({ services: o.services.map((s, k) => (k === i ? [e.target.value, s[1]] : s)) })} className={`${field} font-semibold`} aria-label={t("Usluga {v} naziv", { v: i + 1 })} />
                  <button onClick={() => set({ services: o.services.filter((_, k) => k !== i) })} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-muted-fg hover:bg-danger-soft hover:text-danger" aria-label={t("Ukloni uslugu {v}", { v: h })}><Trash2 className="size-4" /></button>
                </div>
                <textarea rows={2} value={desc} onChange={(e) => set({ services: o.services.map((s, k) => (k === i ? [s[0], e.target.value] : s)) })} className={field} aria-label={t("Usluga {v} opis", { v: i + 1 })} />
              </div>
            ))}
            {o.services.length < 6 && (
              <button onClick={() => set({ services: [...o.services, [t("Nova usluga"), t("Kratak opis usluge.")]] })} className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-semibold hover:bg-muted"><Plus className="size-4" /> {t("Dodaj uslugu")}</button>
            )}
          </Group>
          <Group title={t("Sekcije")}>
            {SECTIONS.map(([k, label]) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl px-1 text-sm font-medium">
                {t(label)}
                <input type="checkbox" checked={o.show[k]} onChange={(e) => set({ show: { ...o.show, [k]: e.target.checked } })} className="peer sr-only" />
                <span aria-hidden className="relative h-6 w-11 rounded-full bg-muted transition peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
              </label>
            ))}
          </Group>
          <button onClick={() => { setO(initial); setInlineDirty(false); }} className="mt-2 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted-fg hover:bg-muted hover:text-fg"><RotateCcw className="size-4" /> {t("Vrati početni izgled")}</button>
          <p className="mt-3 text-xs leading-relaxed text-muted-fg">{t("Izmene u ovom panelu prave stranicu iznova, pa poništavaju tekst koji si menjao direktno na stranici. Prvo podesi panel, pa onda doteraj tekst na stranici.")}</p>
        </aside>

        {/* preview */}
        <div className={`min-w-0 flex-1 overflow-auto bg-muted/60 p-3 sm:p-5 lg:block ${pane === "preview" ? "block" : "hidden"}`}>
          {inline && <p className="mx-auto mb-3 max-w-md rounded-xl bg-primary px-4 py-2 text-center text-sm font-semibold text-white">{t("Klikni bilo koji tekst na stranici i menjaj ga.")}</p>}
          <div className={`mx-auto h-full overflow-hidden rounded-2xl border border-border bg-white shadow-float transition-[max-width] duration-300 ${device === "mobile" ? "max-w-[390px]" : "max-w-none"}`}>
            <iframe ref={frame} title={t("Pregled sajta {v}", { v: d.name })} srcDoc={html} onLoad={applyInline} className="h-full min-h-[70vh] w-full border-0" />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border py-4 first:pt-0 last:border-0">
      <h3 className="mb-3 text-xs font-bold tracking-[.12em] text-muted-fg uppercase">{title}</h3>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-sm font-semibold">{text}</span>{children}</label>;
}
