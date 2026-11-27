"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookmarkCheck, Crown, ExternalLink, Gift as GiftIcon, Globe, Loader2, Radar, Search, Shield, Sparkles, Trophy, Users, X, Zap } from "lucide-react";
import { useAuth, initials } from "@/lib/client";
import { PLANS, type PlanId } from "@/lib/plans";
import type { AdminUser, Gift } from "@/lib/types";
import { LeadsView } from "./LeadsView";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" }).replace(/\.$/, "");
const PLAN_ICON = { free: Zap, pro: Sparkles, ultra: Crown } as const;

export function RoleBadge({ role }: { role: string }) {
  if (role === "user") return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${role === "dev" ? "bg-[#2B8FE0] text-white" : "bg-fg text-bg"}`}>
      <Shield className="size-3" aria-hidden />{role === "dev" ? "Dev" : "Admin"}
    </span>
  );
}

function PlanBadge({ plan }: { plan: PlanId }) {
  const Icon = PLAN_ICON[plan];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${plan === "free" ? "bg-muted text-muted-fg" : plan === "pro" ? "bg-primary-soft text-primary" : "bg-fg text-bg"}`}><Icon className="size-3.5" aria-hidden />{PLANS[plan].name}</span>;
}

/* ====================== user dashboard ====================== */
export function DashboardView({ onSearch }: { onSearch: () => void }) {
  const { user, ready, leads, plan, openUpgrade } = useAuth();
  const [sitesCount, setSitesCount] = useState<number | null>(null);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [portalBusy, setPortalBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch("/api/sites").then((r) => r.json()).then((j) => setSitesCount((j.sites ?? []).length)).catch(() => setSitesCount(0));
    fetch("/api/gifts").then((r) => r.json()).then((j) => setGifts(j.gifts ?? [])).catch(() => {});
  }, [user?.id, user?.plan]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="h-72 animate-pulse rounded-3xl bg-card" />;
  if (!user) return <LeadsView onSearch={onSearch} />;

  const staff = user.role !== "user";
  const won = leads.filter((l) => l.status === "won").length;
  const PlanIcon = PLAN_ICON[plan.id];
  const tiles = [
    { icon: Radar, label: "Skeniranja", value: user.scans },
    { icon: BookmarkCheck, label: "Sačuvanih lidova", value: leads.length },
    { icon: Trophy, label: "Klijenata", value: won },
    { icon: Globe, label: "Objavljenih sajtova", value: sitesCount ?? "–" },
  ];

  async function portal() {
    setPortalBusy(true);
    try { const j = await (await fetch("/api/billing/portal")).json(); if (j.url) window.open(j.url, "_blank", "noopener"); } finally { setPortalBusy(false); }
  }

  return (
    <div className="space-y-6">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">Dashboard <RoleBadge role={user.role} /></p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">Zdravo, {user.name.split(" ")[0]}</h1>
        </div>
        <button onClick={onSearch} className="btn-primary inline-flex h-12 cursor-pointer items-center gap-2 rounded-2xl px-6 font-display font-bold"><Search className="size-5" aria-hidden /> Nova pretraga</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1.9fr]">
        {/* plan */}
        <div className="rise relative overflow-hidden rounded-3xl bg-[#0B0B0C] p-6 text-white sm:p-7">
          <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.06)]" />
          <div aria-hidden className="aurora pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-[#2B8FE0]/35 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-bold tracking-[.14em] text-white/55 uppercase">Tvoj plan</p>
            <p className="mt-2 flex items-center gap-3 font-display text-4xl font-extrabold"><span className="grid size-11 place-items-center rounded-xl bg-white text-black"><PlanIcon className="size-6" aria-hidden /></span>{plan.name}</p>
            <p className="mt-3 text-sm text-white/70">
              {staff ? "Dev nalog: sve je otključano, bez ograničenja."
                : user.planExpiresAt ? `${user.planSource === "gift" ? "Poklon" : "Pretplata"} važi do ${fmtDate(user.planExpiresAt)}.`
                : plan.id === "free" ? "3 otključana lida po skenu. Nadogradi za sve lidove i sajtove."
                : user.planSource === "gift" ? "Poklon bez roka trajanja." : "Aktivan plan."}
            </p>
            <ul className="mt-4 space-y-1 text-sm text-white/75">
              <li>Lidovi po skenu: <b className="text-white">{Number.isFinite(plan.leadsPerScan) ? plan.leadsPerScan : "svi"}</b></li>
              <li>Editor sajta: <b className="text-white">{plan.siteBuilder ? "da" : "ne"}</b></li>
              <li>Objavljeni sajtovi: <b className="text-white">{Number.isFinite(plan.publishedSites) ? plan.publishedSites : "neograničeno"}</b></li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              {plan.id !== "ultra" && <button onClick={() => openUpgrade()} className="h-11 cursor-pointer rounded-xl bg-white px-5 font-display font-bold text-black">Nadogradi</button>}
              {user.billingPortal && <button onClick={portal} disabled={portalBusy} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/20 hover:bg-white/15">Upravljaj pretplatom <ExternalLink className="size-4" /></button>}
            </div>
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-2 gap-4" data-stagger>
          {tiles.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <span className="grid size-10 place-items-center rounded-xl bg-muted"><Icon className="size-5" aria-hidden /></span>
              <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">{value}</p>
              <p className="text-sm text-muted-fg">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {gifts.length > 0 && (
        <div className="rise rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold"><GiftIcon className="size-5 text-primary" aria-hidden /> Pokloni</h2>
          <ul className="mt-3 divide-y divide-border">
            {gifts.slice(0, 5).map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <PlanBadge plan={g.plan} />
                <span>od <b>{g.fromName}</b> · {g.days === null ? "zauvek" : `${g.days} dana`}</span>
                {g.message && <span className="min-w-0 flex-1 truncate text-muted-fg">„{g.message}“</span>}
                <span className="ml-auto text-muted-fg">{fmtDate(g.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <LeadsView onSearch={onSearch} embedded />
    </div>
  );
}

/* ====================== admin ====================== */
export function AdminView() {
  const { user, isStaff, refreshUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | PlanId>("all");
  const [gifting, setGifting] = useState<AdminUser | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = () => fetch("/api/admin/users").then(async (r) => { const j = await r.json(); if (!r.ok) setErr(j.error); else setUsers(j.users); }).catch(() => setErr("Lista korisnika nije mogla da se učita."));
  useEffect(() => { if (isStaff) load(); }, [isStaff]);

  const shown = useMemo(() => (users ?? []).filter((u) =>
    (filter === "all" || u.plan === filter) && (`${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))), [users, q, filter]);

  if (!isStaff) return <p className="rounded-3xl border border-border bg-card p-10 text-center text-muted-fg">Ova stranica je samo za administratore.</p>;

  async function patch(u: AdminUser, body: Record<string, string>) {
    const r = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setToast(j.error ?? "Izmena nije uspela."); return; }
    setToast(`Sačuvano za ${u.name}.`); load(); if (u.id === user?.id) refreshUser();
  }

  const total = users?.length ?? 0;
  const paid = users?.filter((u) => u.plan !== "free").length ?? 0;
  const gifted = users?.filter((u) => u.planSource === "gift").length ?? 0;
  const scans = users?.reduce((s, u) => s + u.scans, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="rise">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">Admin <RoleBadge role={user?.role ?? "user"} /></p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">Korisnici</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-stagger>
        {[["Ukupno korisnika", total, Users], ["Pro / Ultra", paid, Crown], ["Sa poklonom", gifted, GiftIcon], ["Skeniranja ukupno", scans, Radar]].map(([label, value, Icon]) => {
          const I = Icon as typeof Users;
          return (
            <div key={label as string} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <I className="size-5 text-muted-fg" aria-hidden />
              <p className="mt-3 font-display text-4xl font-extrabold tabular-nums">{users ? (value as number) : "–"}</p>
              <p className="text-sm text-muted-fg">{label as string}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border border-border bg-card shadow-soft">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Pretraga korisnika</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-fg" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ime ili email…" className="h-11 w-full rounded-xl border border-border bg-bg pr-3 pl-9 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
          </label>
          <div className="flex rounded-xl bg-muted p-1 text-sm font-semibold" role="tablist">
            {(["all", "free", "pro", "ultra"] as const).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={`h-9 cursor-pointer rounded-lg px-3 ${filter === f ? "bg-card shadow-soft" : "text-muted-fg"}`}>{f === "all" ? "Svi" : PLANS[f].name}</button>
            ))}
          </div>
        </div>

        {err ? <p role="alert" className="p-6 text-sm text-danger">{err}</p> : !users ? (
          <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />)}</div>
        ) : shown.length === 0 ? <p className="p-8 text-center text-muted-fg">Nema korisnika za ovu pretragu.</p> : (
          <ul className="divide-y divide-border">
            {shown.map((u) => (
              <li key={u.id} className="grid items-center gap-3 p-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-fg font-display text-sm font-bold text-bg">{initials(u.name)}</span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate font-bold">{u.name} <RoleBadge role={u.role} /></p>
                    <p className="truncate text-sm text-muted-fg">{u.email}</p>
                  </div>
                </div>
                <div className="text-sm">
                  <div className="flex flex-wrap items-center gap-2"><PlanBadge plan={u.plan} />{u.planSource === "gift" && <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><GiftIcon className="size-3.5" />poklon</span>}</div>
                  <p className="mt-1 text-xs text-muted-fg">{u.planExpiresAt ? `do ${fmtDate(u.planExpiresAt)}` : u.plan === "free" ? `od ${fmtDate(u.createdAt)}` : "bez roka"} · {u.scans} sken. · {u.leads} lid. · {u.sites} saj.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`plan-${u.id}`}>Plan</label>
                  <select id={`plan-${u.id}`} value={u.role === "user" ? u.plan : "ultra"} disabled={u.role !== "user"} onChange={(e) => patch(u, { plan: e.target.value })} className="h-10 cursor-pointer rounded-xl border border-border bg-bg px-2 text-sm font-semibold disabled:opacity-60">
                    {(["free", "pro", "ultra"] as const).map((p) => <option key={p} value={p}>{PLANS[p].name}</option>)}
                  </select>
                  {user?.role === "dev" && u.id !== user.id && (
                    <>
                      <label className="sr-only" htmlFor={`role-${u.id}`}>Uloga</label>
                      <select id={`role-${u.id}`} value={u.role} onChange={(e) => patch(u, { role: e.target.value })} className="h-10 cursor-pointer rounded-xl border border-border bg-bg px-2 text-sm font-semibold">
                        <option value="user">Korisnik</option><option value="admin">Admin</option><option value="dev">Dev</option>
                      </select>
                    </>
                  )}
                </div>
                <button onClick={() => setGifting(u)} disabled={u.role !== "user"} className="btn-primary inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40">
                  <GiftIcon className="size-4" aria-hidden /> Pokloni
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {toast && <div role="status" className="pop fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-fg px-5 py-3 text-sm font-semibold text-bg shadow-float" onAnimationEnd={() => setTimeout(() => setToast(null), 2600)}>{toast}</div>}
      {gifting && <GiftDialog u={gifting} onClose={() => setGifting(null)} onDone={(msg) => { setGifting(null); setToast(msg); load(); }} />}
    </div>
  );
}

function GiftDialog({ u, onClose, onDone }: { u: AdminUser; onClose: () => void; onDone: (msg: string) => void }) {
  const { user } = useAuth();
  const [plan, setPlan] = useState<"pro" | "ultra">("pro");
  const [days, setDays] = useState<number | null>(30);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    setBusy(true); setErr(null);
    const r = await fetch("/api/admin/gift", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id, plan, days, message }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Poklon nije poslat."); return; }
    onDone(`Poklon je poslat korisniku ${u.name}. Videće ga kad otvori FinderLead.`);
  }

  return createPortal(
    <div className="fade fixed inset-0 z-[60] grid place-items-center bg-black/65 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Pokloni članarinu: ${u.name}`} onClick={onClose}>
      <div className="pop w-full max-w-lg rounded-[28px] border border-border bg-card p-6 shadow-float sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">Pokloni članarinu</p>
            <h2 className="text-2xl font-extrabold">{u.name}</h2>
            <p className="text-sm text-muted-fg">{u.email}</p>
          </div>
          <button onClick={onClose} className="grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-muted" aria-label="Zatvori"><X className="size-5" /></button>
        </div>

        <p className="mt-6 mb-2 text-sm font-semibold">Plan</p>
        <div className="grid grid-cols-2 gap-2">
          {(["pro", "ultra"] as const).map((p) => {
            const Icon = PLAN_ICON[p];
            return (
              <button key={p} onClick={() => setPlan(p)} aria-pressed={plan === p} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${plan === p ? "border-fg bg-muted" : "border-border hover:border-fg/30"}`}>
                <Icon className="size-6" aria-hidden /><span><b className="block font-display text-lg">{PLANS[p].name}</b><span className="text-xs text-muted-fg">{PLANS[p].price}/mes vrednost</span></span>
              </button>
            );
          })}
        </div>

        <p className="mt-5 mb-2 text-sm font-semibold">Trajanje</p>
        <div className="flex flex-wrap gap-2">
          {([[7, "7 dana"], [30, "1 mesec"], [90, "3 meseca"], [365, "1 godina"], [null, "Zauvek"]] as [number | null, string][]).map(([d, label]) => (
            <button key={label} onClick={() => setDays(d)} aria-pressed={days === d} className={`h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition ${days === d ? "border-fg bg-fg text-bg" : "border-border hover:border-fg/40"}`}>{label}</button>
          ))}
        </div>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm font-semibold">Poruka (opciono)</span>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={280} rows={3} placeholder="Npr. Hvala što testiraš FinderLead!" className="w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        </label>

        <div className="mt-5 rounded-2xl bg-[#0B0B0C] p-4 text-sm text-white">
          <p className="text-white/60">Korisnik će videti:</p>
          <p className="mt-1"><b>{user?.name}</b> ti je poklonio <b>{PLANS[plan].name}</b> plan {days === null ? "zauvek" : `na ${days} dana`}.</p>
        </div>

        {err && <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{err}</p>}
        <button onClick={send} disabled={busy} className="btn-primary mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl font-display font-bold disabled:cursor-wait">
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <GiftIcon className="size-5" aria-hidden />} Pošalji poklon
        </button>
      </div>
    </div>,
    document.body,
  );
}
