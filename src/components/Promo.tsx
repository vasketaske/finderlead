"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Crown, Loader2, Power, Sparkles, Ticket, Trash2, Wand2, X } from "lucide-react";
import { useAuth } from "@/lib/client";
import { getLang, t } from "@/lib/i18n";

type Promo = { code: string; plan: "pro" | "ultra"; days: number; maxUses: number | null; uses: number; expiresAt: string | null; active: boolean; note: string; createdAt: string };

const DURATIONS = [1, 3, 7, 30] as const;
export const durationLabel = (days: number) => (days === 1 ? t("24 sata") : t("{n} dana", { n: days }));
const fmt = (iso: string) => new Date(iso).toLocaleDateString(getLang() === "en" ? "en-GB" : "sr-Latn-RS", { day: "numeric", month: "short", year: "numeric" });
const randomCode = () => "ULTRA" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const linkFor = (code: string) => `${location.origin}/?promo=${encodeURIComponent(code)}`;

/** Tells GiftModal to look for the new trial "gift" right away. */
const announce = () => window.dispatchEvent(new Event("finderlead:gifts"));

/** Code input + button. Asks the visitor to sign up first, then redeems. */
export function PromoRedeem({ initial = "", onDone, dark = false }: { initial?: string; onDone?: () => void; dark?: boolean }) {
  const { user, openAuth, refreshUser } = useAuth();
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function redeem(c = code) {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/promo/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg({ ok: false, text: t(j.error ?? "Promo kod nije mogao da se iskoristi.") }); return; }
      setMsg({ ok: true, text: t("Aktivirano: {plan} na {d}.", { plan: j.plan === "ultra" ? "Ultra" : "Pro", d: durationLabel(j.days) }) });
      await refreshUser();
      announce();
      onDone?.();
    } finally { setBusy(false); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    const c = code;
    if (!user) { openAuth("register", () => redeem(c)); return; }
    redeem(c);
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className={`flex items-center gap-2 rounded-2xl p-1.5 ring-1 transition focus-within:ring-2 focus-within:ring-primary ${dark ? "bg-white/5 ring-white/15" : "bg-bg ring-border"}`}>
        <Ticket className={`ml-2 size-5 shrink-0 ${dark ? "text-white/50" : "text-muted-fg"}`} aria-hidden />
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t("Promo kod")} aria-label={t("Promo kod")} maxLength={32} autoCapitalize="characters" spellCheck={false}
          className="h-10 min-w-0 flex-1 bg-transparent font-mono text-[15px] font-semibold tracking-wider uppercase outline-none placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:font-normal" />
        <button type="submit" disabled={busy || !code.trim()} className="btn-primary inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />} {t("Iskoristi")}
        </button>
      </div>
      {msg && <p role="status" className={`mt-2 text-sm font-medium ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
    </form>
  );
}

/** "Imaš promo kod?" link that opens the input in place. */
export function PromoToggle() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto mt-8 flex max-w-md flex-col items-center">
      {open ? <div className="pop w-full"><PromoRedeem /></div> : (
        <button onClick={() => setOpen(true)} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-border px-4 py-2 text-sm font-semibold text-muted-fg transition hover:border-primary hover:text-primary">
          <Ticket className="size-4" aria-hidden /> {t("Imaš promo kod? Probaj Ultra besplatno")}
        </button>
      )}
    </div>
  );
}

/** Opens when someone lands on /?promo=CODE (a shared trial link). */
export function PromoLinkDialog() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const u = new URL(location.href);
    const c = u.searchParams.get("promo");
    if (!c) return;
    setCode(c.toUpperCase());
    u.searchParams.delete("promo");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }, []);
  useEffect(() => {
    if (!code) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCode(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [code]);
  if (!code) return null;
  return createPortal(
    <div className="fade fixed inset-0 z-[56] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t("Promo kod")} onClick={() => setCode(null)}>
      <div className="pop ring-anim relative w-full max-w-md overflow-hidden rounded-[28px] bg-[#0B0B0C] p-7 text-white shadow-float" onClick={(e) => e.stopPropagation()}>
        <div aria-hidden className="pointer-events-none absolute -top-20 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[#2B8FE0]/40 blur-3xl" />
        <button onClick={() => setCode(null)} className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" aria-label={t("Zatvori")}><X className="size-5" /></button>
        <div className="relative text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-black shadow-[0_0_50px_-5px_rgba(90,174,243,.9)]"><Crown className="size-8" aria-hidden /></span>
          <p className="mt-5 text-sm font-bold tracking-[.18em] text-[#5AAEF3] uppercase">{t("Besplatni probni period")}</p>
          <h2 className="mt-1 font-display text-3xl font-extrabold">{t("Probaj Ultra besplatno")}</h2>
          <p className="mt-2 text-white/70">{t("Bez kartice. Svi lidovi, editor sajta i objava, dok kod važi.")}</p>
        </div>
        <div className="relative mt-6"><PromoRedeem initial={code} dark onDone={() => setTimeout(() => setCode(null), 900)} /></div>
      </div>
    </div>,
    document.body,
  );
}

/** Dev panel: create, share, pause and delete promo codes. */
export function PromoManager() {
  const [promos, setPromos] = useState<Promo[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [plan, setPlan] = useState<"pro" | "ultra">("ultra");
  const [days, setDays] = useState<number>(1);
  const [maxUses, setMaxUses] = useState("");
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = () => fetch("/api/admin/promos").then(async (r) => { const j = await r.json(); setPromos(j.promos ?? []); setErr(r.ok ? null : j.error); }).catch(() => setErr(t("Promo kodovi nisu mogli da se učitaju.")));
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/admin/promos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code || randomCode(), plan, days, maxUses: maxUses || null, expiresAt: expires ? new Date(expires + "T23:59:59").toISOString() : null }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(t(j.error ?? "Kod nije napravljen.")); return; }
      setCode(""); setMaxUses(""); setExpires("");
      load();
    } finally { setBusy(false); }
  }
  async function toggle(p: Promo) {
    await fetch("/api/admin/promos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: p.code, active: !p.active }) });
    load();
  }
  async function remove(p: Promo) {
    if (!confirm(t("Obrisati kod {code}? Ko ga je već iskoristio zadržava probni period.", { code: p.code }))) return;
    await fetch(`/api/admin/promos?code=${encodeURIComponent(p.code)}`, { method: "DELETE" });
    load();
  }
  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(() => { setCopied(key); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(null), 1500); }).catch(() => {});
  }

  const field = "h-11 w-full rounded-xl border border-border bg-bg px-3 text-[15px] outline-none focus:border-primary";
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold"><Ticket className="size-5 text-primary" aria-hidden /> {t("Promo kodovi")}</h2>
          <p className="mt-1 text-sm text-muted-fg">{t("Besplatni probni period bez kartice. Podeli kod ili link, a plan se sam ugasi kad istekne.")}</p>
        </div>
      </div>

      <form onSubmit={create} className="mt-5 grid gap-3 rounded-2xl bg-bg p-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_auto_auto_.7fr_.9fr_auto] lg:items-end">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted-fg">{t("Kod")}</span>
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} placeholder="ULTRA24" maxLength={32} className={`${field} bg-card font-mono font-semibold tracking-wider`} />
            <button type="button" onClick={() => setCode(randomCode())} title={t("Nasumičan kod")} aria-label={t("Nasumičan kod")} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-border bg-card hover:bg-muted"><Wand2 className="size-4" /></button>
          </div>
        </label>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted-fg">{t("Plan")}</span>
          <div className="seg-track flex rounded-xl p-1" role="radiogroup" aria-label={t("Plan")}>
            {(["pro", "ultra"] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={plan === p} onClick={() => setPlan(p)} className={`h-9 cursor-pointer rounded-lg px-3 text-sm font-bold transition ${plan === p ? "seg-pill" : "text-muted-fg hover:text-fg"}`}>{p === "pro" ? "Pro" : "Ultra"}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-muted-fg">{t("Trajanje")}</span>
          <div className="seg-track flex rounded-xl p-1" role="radiogroup" aria-label={t("Trajanje")}>
            {DURATIONS.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={days === d} onClick={() => setDays(d)} className={`h-9 cursor-pointer rounded-lg px-2.5 text-sm font-bold whitespace-nowrap transition ${days === d ? "seg-pill" : "text-muted-fg hover:text-fg"}`}>{d === 1 ? "24h" : t("{n} d", { n: d })}</button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted-fg">{t("Max korišćenja")}</span>
          <input value={maxUses} onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={t("neograničeno")} className={`${field} bg-card`} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted-fg">{t("Kod važi do (opciono)")}</span>
          <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={`${field} bg-card`} />
        </label>
        <button type="submit" disabled={busy} className="btn-primary inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 font-bold disabled:cursor-wait">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />} {t("Napravi kod")}
        </button>
      </form>
      {err && <p role="alert" className="mt-3 text-sm font-medium text-danger">{err}</p>}

      {promos === null ? <div className="mt-4 h-20 animate-pulse rounded-2xl bg-bg" /> : promos.length === 0 ? (
        <p className="mt-4 text-sm text-muted-fg">{t("Još nema kodova. Napravi prvi, npr. ULTRA24 za 24 sata Ultra plana.")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {promos.map((p) => {
            const expired = p.expiresAt && new Date(p.expiresAt).getTime() < Date.now();
            const full = p.maxUses != null && p.uses >= p.maxUses;
            const live = p.active && !expired && !full;
            return (
              <li key={p.code} className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-3 ${live ? "" : "opacity-60"}`}>
                <button onClick={() => copy(p.code, p.code)} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-bg px-2.5 py-1.5 font-mono text-sm font-bold tracking-wider ring-1 ring-border hover:ring-primary" title={t("Kopiraj kod")}>
                  {p.code} {copied === p.code ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 text-muted-fg" />}
                </button>
                <span className="inline-flex items-center gap-1 text-sm font-semibold">{p.plan === "ultra" ? <Crown className="size-4 text-primary" /> : <Sparkles className="size-4 text-primary" />}{p.plan === "ultra" ? "Ultra" : "Pro"} · {durationLabel(p.days)}</span>
                <span className="text-sm text-muted-fg tabular-nums">{t("{u} / {m} iskorišćeno", { u: p.uses, m: p.maxUses ?? "∞" })}</span>
                {p.expiresAt && <span className="text-sm text-muted-fg">{t("važi do {date}", { date: fmt(p.expiresAt) })}</span>}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${live ? "bg-success-soft text-success" : "bg-muted text-muted-fg"}`}>{live ? t("Aktivan") : !p.active ? t("Pauziran") : expired ? t("Istekao") : t("Potrošen")}</span>
                <span className="ml-auto flex gap-1.5">
                  <button onClick={() => copy(linkFor(p.code), p.code + ":link")} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-semibold hover:bg-muted">{copied === p.code + ":link" ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />} {t("Link")}</button>
                  <button onClick={() => toggle(p)} title={p.active ? t("Pauziraj") : t("Uključi")} aria-label={p.active ? t("Pauziraj") : t("Uključi")} className="grid size-9 cursor-pointer place-items-center rounded-lg border border-border hover:bg-muted"><Power className="size-4" /></button>
                  <button onClick={() => remove(p)} title={t("Obriši")} aria-label={t("Obriši")} className="grid size-9 cursor-pointer place-items-center rounded-lg border border-border text-danger hover:bg-danger-soft"><Trash2 className="size-4" /></button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
