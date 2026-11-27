"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PromoRedeem } from "./Promo";
import { Check, CreditCard, Crown, ExternalLink, Eye, EyeOff, Gift as GiftIcon, KeyRound, Loader2, Monitor, Moon, Palette, Sparkles, Sun, UserRound, Zap } from "lucide-react";
import gsap from "gsap";
import { initials, useAuth } from "@/lib/client";
import { useTheme } from "@/lib/theme";
import type { Gift } from "@/lib/types";
import { RoleBadge } from "./Dashboard";
import { getLang, t, useLang, type Lang } from "@/lib/i18n";

export type SettingsTab = "profil" | "bezbednost" | "plan" | "izgled";
const TABS: { id: SettingsTab; label: string; icon: typeof UserRound }[] = [
  { id: "profil", label: t("Profil"), icon: UserRound },
  { id: "bezbednost", label: t("Bezbednost"), icon: KeyRound },
  { id: "plan", label: t("Plan i naplata"), icon: CreditCard },
  { id: "izgled", label: t("Izgled"), icon: Palette },
];
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(getLang() === "en" ? "en-GB" : "sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" }).replace(/\.$/, "");
const field = "h-12 w-full rounded-xl border border-border bg-bg px-4 text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]";

export function SettingsView({ tab, setTab }: { tab: SettingsTab; setTab: (t: SettingsTab) => void }) {
  const { user, ready, openAuth } = useAuth();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ top: 0, height: 0, left: 0, width: 0 });
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = refs.current[tab];
    if (el) setPill({ top: el.offsetTop, height: el.offsetHeight, left: el.offsetLeft, width: el.offsetWidth });
  }, [tab, ready]);

  useEffect(() => {
    if (!panel.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(panel.current.children, { y: 24, opacity: 0, filter: "blur(4px)" }, { y: 0, opacity: 1, filter: "blur(0px)", clearProps: "filter", duration: 0.5, stagger: 0.06, ease: "power3.out" });
  }, [tab]);

  if (!ready) return <div className="h-96 animate-pulse rounded-3xl bg-card" />;
  if (!user) return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-10 text-center">
      <h1 className="text-3xl font-extrabold">{t("Podešavanja naloga")}</h1>
      <p className="mt-2 text-muted-fg">{t("Prijavi se da bi menjao profil, lozinku i plan.")}</p>
      <button onClick={() => openAuth("login")} className="btn-primary mt-6 h-12 cursor-pointer rounded-xl px-6 font-bold">{t("Prijava")}</button>
    </div>
  );

  return (
    <div>
      <div className="rise mb-8">
        <p className="text-sm font-semibold text-primary">{t("Nalog")}</p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">{t("Podešavanja")}</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav aria-label={t("Podešavanja")} className="relative flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 lg:flex-col lg:self-start lg:overflow-visible">
          <span aria-hidden className="seg-pill absolute rounded-xl transition-all duration-300 ease-out" style={pill} />
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} ref={(el) => { refs.current[id] = el; }} onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
              className={`relative z-10 inline-flex h-12 shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 text-left text-[15px] font-semibold whitespace-nowrap transition-colors ${tab === id ? "text-fg" : "text-muted-fg hover:text-fg"}`}>
              <Icon className={`size-[18px] ${tab === id ? "text-primary" : ""}`} aria-hidden />{t(label)}
            </button>
          ))}
        </nav>
        <div ref={panel} className="min-w-0 space-y-5">
          {tab === "profil" && <ProfileTab />}
          {tab === "bezbednost" && <SecurityTab />}
          {tab === "plan" && <PlanTab />}
          {tab === "izgled" && <><LanguageCard /><AppearanceTab /></>}
        </div>
      </div>
    </div>
  );
}

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
      <h2 className="font-display text-xl font-extrabold">{t(title)}</h2>
      {desc && <p className="mt-1 text-sm text-muted-fg">{t(desc)}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ProfileTab() {
  const { user, plan, refreshUser } = useAuth();
  const [name, setName] = useState(user!.name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const staff = user!.role !== "user";

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: j.error ?? t("Čuvanje nije uspelo.") }); return; }
    setMsg({ ok: true, text: t("Ime je sačuvano.") }); refreshUser();
  }

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-[#0B0B0C] p-7 text-white">
        <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.05)]" />
        <div aria-hidden className="aurora pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-[#2B8FE0]/35 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className={`relative grid size-24 place-items-center rounded-full ${staff ? "ring-anim" : ""}`}>
            <span className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-white to-[#cfe6ff] font-display text-3xl font-extrabold text-black">{initials(user!.name)}</span>
          </div>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-display text-3xl font-extrabold">{user!.name} <RoleBadge role={user!.role} /></p>
            <p className="text-white/60">{user!.email}</p>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm ring-1 ring-white/15">
              {plan.id === "ultra" ? <Crown className="size-4" /> : plan.id === "pro" ? <Sparkles className="size-4" /> : <Zap className="size-4" />}{plan.name} · član od {fmtDate(user!.createdAt)}
            </p>
          </div>
        </div>
      </section>
      <Card title={t("Lični podaci")} desc="Ime se prikazuje u aplikaciji i na poklonima koje šalješ.">
        <form onSubmit={save} className="space-y-4">
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t("Ime i prezime")}</span><input value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">Email</span><input value={user!.email} readOnly className={`${field} cursor-not-allowed text-muted-fg`} /></label>
          {msg && <p role="status" className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>{msg.text}</p>}
          <button disabled={busy || name.trim() === user!.name} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 font-bold disabled:cursor-not-allowed disabled:opacity-50">{busy && <Loader2 className="size-4 animate-spin" />}{t("Sačuvaj")}</button>
        </form>
      </Card>
    </>
  );
}

function SecurityTab() {
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [again, setAgain] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const strength = Math.min(4, (next.length >= 8 ? 1 : 0) + (/[A-Z]/.test(next) ? 1 : 0) + (/\d/.test(next) ? 1 : 0) + (/[^A-Za-z0-9]/.test(next) ? 1 : 0));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (next !== again) { setMsg({ ok: false, text: t("Nove lozinke se ne poklapaju.") }); return; }
    setBusy(true);
    const r = await fetch("/api/account/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: cur, next }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: j.error ?? t("Promena nije uspela.") }); return; }
    setMsg({ ok: true, text: t("Lozinka je promenjena.") }); setCur(""); setNext(""); setAgain("");
  }

  const pw = (v: string, set: (s: string) => void, label: string, ac: string) => (
    <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t(label)}</span>
      <input type={show ? "text" : "password"} value={v} onChange={(e) => set(e.target.value)} autoComplete={ac} className={field} />
    </label>
  );
  return (
    <Card title={t("Promena lozinke")} desc="Koristi bar 8 znakova. Veliko slovo, broj i znak je čine jačom.">
      <form onSubmit={submit} className="space-y-4">
        {pw(cur, setCur, t("Trenutna lozinka"), "current-password")}
        {pw(next, setNext, t("Nova lozinka"), "new-password")}
        <div className="flex gap-1.5" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < strength ? (strength >= 3 ? "bg-success" : "bg-primary") : "bg-muted"}`} />)}</div>
        {pw(again, setAgain, t("Ponovi novu lozinku"), "new-password")}
        <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-muted-fg hover:text-fg">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{show ? t("Sakrij lozinke") : t("Prikaži lozinke")}</button>
        {msg && <p role="status" className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>{msg.text}</p>}
        <div><button disabled={busy || !cur || !next} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 font-bold disabled:cursor-not-allowed disabled:opacity-50">{busy && <Loader2 className="size-4 animate-spin" />}{t("Promeni lozinku")}</button></div>
      </form>
    </Card>
  );
}

function PlanTab() {
  const { user, plan, openUpgrade } = useAuth();
  const [gifts, setGifts] = useState<Gift[]>([]);
  useEffect(() => { fetch("/api/gifts").then((r) => r.json()).then((j) => setGifts(j.gifts ?? [])).catch(() => {}); }, []);
  const staff = user!.role !== "user";
  async function portal() { const j = await (await fetch("/api/billing/portal")).json().catch(() => ({})); if (j.url) window.open(j.url, "_blank", "noopener"); }
  const rows: [string, string][] = [
    [t("Lidovi po skenu"), Number.isFinite(plan.leadsPerScan) ? String(plan.leadsPerScan) : "svi"],
    [t("Editor sajta"), plan.siteBuilder ? t("uključen") : t("nije uključen")],
    [t("Objavljeni sajtovi"), Number.isFinite(plan.publishedSites) ? String(plan.publishedSites) : t("neograničeno")],
  ];
  return (
    <>
      <Card title={t("Trenutni plan")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-display text-4xl font-extrabold">{plan.name} <span className="text-lg font-semibold text-muted-fg">{t("{price}/mes", { price: plan.price })}</span></p>
            <p className="mt-1 text-sm text-muted-fg">
              {staff ? t("Dev nalog: sve je otključano bez ograničenja.") : user!.planExpiresAt && user!.planSource === "promo" ? t("Probni period važi do {date}.", { date: new Date(user!.planExpiresAt).toLocaleString(getLang() === "en" ? "en-GB" : "sr-Latn-RS", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }) : user!.planExpiresAt ? t(user!.planSource === "gift" ? "Poklon važi do {date}." : "Pretplata važi do {date}.", { date: fmtDate(user!.planExpiresAt) }) : plan.id === "free" ? t("Besplatni plan.") : user!.planSource === "billing" ? t("Pretplata se obnavlja svakog meseca.") : t("Plan bez roka trajanja.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {plan.id !== "ultra" && <button onClick={() => openUpgrade()} className="btn-primary h-11 cursor-pointer rounded-xl px-5 font-bold">{t("Nadogradi")}</button>}
            {user!.billingPortal && <button onClick={portal} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted">{t("Računi i otkazivanje")} <ExternalLink className="size-4" /></button>}
          </div>
        </div>
        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          {rows.map(([k, v]) => <div key={k} className="rounded-2xl bg-bg p-4"><dt className="text-xs font-semibold text-muted-fg">{k}</dt><dd className="mt-1 font-display text-lg font-bold">{v}</dd></div>)}
        </dl>
      </Card>
      {!staff && plan.id !== "ultra" && (
        <Card title={t("Promo kod")} desc="Imaš kod za besplatni probni period? Upiši ga ovde.">
          <div className="max-w-md"><PromoRedeem /></div>
        </Card>
      )}
      <Card title={t("Pokloni")} desc="Članarine koje si dobio na poklon.">
        {gifts.length === 0 ? <p className="text-sm text-muted-fg">{t("Još nema poklona.")}</p> : (
          <ul className="divide-y divide-border">
            {gifts.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <GiftIcon className="size-4 text-primary" aria-hidden /><b>{g.plan === "ultra" ? t("Ultra") : "Pro"}</b>
                <span>{t("od {name}", { name: g.fromName })} · {g.days === null ? t("zauvek") : t("{n} dana", { n: g.days })}</span>
                <span className="ml-auto text-muted-fg">{fmtDate(g.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function LanguageCard() {
  const { lang, setLang } = useLang();
  const opts: [Lang, string, string][] = [["sr", "Srpski", "Latinica"], ["en", "English", "For visitors from abroad"]];
  return (
    <Card title={t("Jezik")} desc={t("Jezik aplikacije. Pamti se na ovom uređaju.")}>
      <div className="grid gap-3 sm:grid-cols-2">
        {opts.map(([id, name, sub]) => (
          <button key={id} onClick={() => setLang(id)} aria-pressed={lang === id}
            className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${lang === id ? "border-primary shadow-[0_0_0_4px_var(--ring)]" : "border-border"}`}>
            <span><b className="block font-display text-lg">{name}</b><span className="text-sm text-muted-fg">{sub}</span></span>
            <span className="grid size-10 place-items-center rounded-xl bg-muted font-display text-sm font-extrabold">{id.toUpperCase()}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function AppearanceTab() {
  const { setMode, mode } = useTheme();
  const [m, setM] = useState<"light" | "dark" | "system">("system");
  useEffect(() => setM(mode()), []); // eslint-disable-line react-hooks/exhaustive-deps
  const opts = [
    { id: "light" as const, label: t("Svetla"), icon: Sun, bg: "#F5F5F6", fg: "#0B0B0C", card: "#FFFFFF" },
    { id: "dark" as const, label: t("Tamna"), icon: Moon, bg: "#07070A", fg: "#F3F3F5", card: "#101014" },
    { id: "system" as const, label: t("Kao uređaj"), icon: Monitor, bg: "linear-gradient(90deg,#F5F5F6 50%,#07070A 50%)", fg: "#2B8FE0", card: "transparent" },
  ];
  return (
    <Card title={t("Tema")} desc="Izaberi izgled aplikacije. „Kao uređaj“ prati podešavanje telefona ili računara.">
      <div className="grid gap-3 sm:grid-cols-3">
        {opts.map((o) => (
          <button key={o.id} onClick={() => { setMode(o.id); setM(o.id); }} aria-pressed={m === o.id}
            className={`group cursor-pointer overflow-hidden rounded-2xl border-2 text-left transition hover:-translate-y-0.5 ${m === o.id ? "border-primary shadow-[0_0_0_4px_var(--ring)]" : "border-border"}`}>
            <div className="h-24 p-3" style={{ background: o.bg }}>
              <div className="h-3 w-16 rounded-full" style={{ background: o.fg, opacity: 0.8 }} />
              <div className="mt-2 h-10 rounded-lg" style={{ background: o.card, border: o.card === "transparent" ? "none" : "1px solid rgba(127,127,127,.2)" }} />
            </div>
            <div className="flex items-center justify-between p-3 font-semibold">
              <span className="inline-flex items-center gap-2"><o.icon className="size-4" aria-hidden />{t(o.label)}</span>
              {m === o.id && <span className="grid size-6 place-items-center rounded-full bg-primary text-white"><Check className="size-3.5" /></span>}
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
}
