"use client";

import { useState } from "react";
import { BookmarkPlus, Download, ExternalLink, Lock, Phone, Radar, Trash2 } from "lucide-react";
import { InitialsTile, ScoreRing } from "./ui";
import { PublishedSites } from "./PublishedSites";
import { useAuth } from "@/lib/client";
import { LEAD_STATUSES, leadScore, type LeadStatus, type SavedLead } from "@/lib/types";
import { t } from "@/lib/i18n";

/** Saved leads as a CSV file (UTF-8 with BOM so Excel shows č/ć/š/ž correctly). */
function exportCsv(leads: SavedLead[]) {
  const cols: [string, (l: SavedLead) => unknown][] = [
    [t("Naziv"), (l) => l.name], [t("Delatnost"), (l) => t(l.category)], [t("Adresa"), (l) => l.address], [t("Telefon"), (l) => l.phone],
    [t("Ocena"), (l) => l.rating], [t("Recenzije"), (l) => l.reviewCount], [t("Skor"), (l) => leadScore(l)],
    [t("Status"), (l) => t(LEAD_STATUSES.find((x) => x.id === l.status)?.label ?? l.status)], [t("Beleška"), (l) => l.note], ["Google Maps", (l) => l.mapsUrl], [t("Sačuvano"), (l) => l.savedAt.slice(0, 10)],
  ];
  const cell = (v: unknown) => { const x = v == null ? "" : String(v); return /[",\n\r;]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const csv = [cols.map(([h]) => cell(h)).join(","), ...leads.map((l) => cols.map(([, f]) => cell(f(l))).join(","))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `finderlead-lidovi-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const STATUS_BAR: Record<LeadStatus, string> = { new: "#2563EB", contacted: "#F59E0B", offer: "#8B5CF6", won: "#16A34A", lost: "#94A3B8" };

const STATUS_STYLE: Record<LeadStatus, string> = {
  new: "bg-primary-soft text-primary", contacted: "bg-muted text-fg", offer: "bg-muted text-fg", won: "bg-success-soft text-success", lost: "bg-muted text-muted-fg",
};

export function LeadsView({ onSearch, embedded = false }: { onSearch: () => void; embedded?: boolean }) {
  const { user, ready, leads, openAuth, updateLead, removeLead, plan, openUpgrade } = useAuth();
  const [filter, setFilter] = useState<LeadStatus | "all">("all");

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-card" />;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-10 text-center shadow-soft">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary"><Lock className="size-6" aria-hidden /></span>
        <h2 className="mt-4 text-2xl font-extrabold">{t("Tvoji lidovi na jednom mestu")}</h2>
        <p className="mt-2 text-muted-fg">{t("Prijavi se da sačuvaš biznise bez sajta, pratiš ko je kontaktiran i kome je poslata ponuda.")}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => openAuth("login")} className="h-11 cursor-pointer rounded-xl border border-border px-5 font-semibold hover:bg-muted">{t("Prijava")}</button>
          <button onClick={() => openAuth("register")} className="btn-primary h-11 cursor-pointer rounded-xl px-5 font-semibold">{t("Napravi nalog")}</button>
        </div>
      </div>
    );
  }

  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s.id, leads.filter((l) => l.status === s.id).length])) as Record<LeadStatus, number>;
  const shown = filter === "all" ? leads : leads.filter((l) => l.status === filter);
  const total = leads.length || 1;

  return (
    <div className="rise space-y-6">
      {!embedded && (
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">{t("Zdravo, {name}", { name: user.name.split(" ")[0] })}</p>
          <h1 className="text-4xl font-extrabold sm:text-5xl">{t("Moji lidovi")}</h1>
        </div>
        <button onClick={onSearch} className="btn-primary inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 font-semibold"><Radar className="size-4" aria-hidden /> {t("Nova pretraga")}</button>
      </div>
      )}

      <PublishedSites />

      {/* pipeline summary */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          {LEAD_STATUSES.map((s) => counts[s.id] > 0 && <div key={s.id} style={{ width: `${(counts[s.id] / total) * 100}%`, background: STATUS_BAR[s.id] }} />)}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label={t("Filter po statusu")}>
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="Svi" count={leads.length} />
          {LEAD_STATUSES.map((s) => <FilterChip key={s.id} active={filter === s.id} onClick={() => setFilter(s.id)} label={t(s.label)} count={counts[s.id]} dot={STATUS_BAR[s.id]} />)}
          {leads.length > 0 && (
            <button onClick={() => (plan.id === "free" ? openUpgrade(t("CSV izvoz je u Pro i Ultra planu")) : exportCsv(shown))} className="ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold transition hover:bg-muted">
              {plan.id === "free" ? <Lock className="size-3.5" aria-hidden /> : <Download className="size-3.5" aria-hidden />} {t("Izvezi CSV")}
            </button>
          )}
        </div>
      </div>

      {leads.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-fg text-bg"><BookmarkPlus className="size-6" aria-hidden /></span>
          <h2 className="mt-4 text-xl font-extrabold">{t("Još nema sačuvanih lidova")}</h2>
          <p className="mx-auto mt-1 max-w-sm text-muted-fg">{t("Pokreni pretragu i klikni na ikonicu za čuvanje pored biznisa koji ti se dopadne.")}</p>
          <button onClick={onSearch} className="btn-primary mt-6 h-11 cursor-pointer rounded-xl px-5 font-semibold">{t("Pokreni pretragu")}</button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl bg-card p-8 text-center text-muted-fg">{t("Nema lidova sa ovim statusom.")}</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((l) => (
            <li key={l.id} className="rise grid gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft md:grid-cols-[minmax(0,1.4fr)_auto_minmax(0,1fr)_auto] md:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <InitialsTile name={l.name} seed={l.category} size={46} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{l.name}</p>
                  <p className="truncate text-sm text-muted-fg">{t(l.category)} · {l.address}</p>
                  {l.phone && <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium"><Phone className="size-3.5 text-muted-fg" aria-hidden /> {l.phone}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ScoreRing score={leadScore(l)} size={44} />
                <label className="sr-only" htmlFor={`st-${l.id}`}>{t("Status")}</label>
                <select id={`st-${l.id}`} value={l.status} onChange={(e) => updateLead(l.id, { status: e.target.value as LeadStatus })}
                  style={{ boxShadow: `inset 3px 0 0 ${STATUS_BAR[l.status]}` }} className={`h-10 cursor-pointer rounded-xl border-0 px-3 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary ${STATUS_STYLE[l.status]}`}>
                  {LEAD_STATUSES.map((s) => <option key={s.id} value={s.id}>{t(s.label)}</option>)}
                </select>
              </div>
              <div>
                <label className="sr-only" htmlFor={`note-${l.id}`}>{t("Beleška")}</label>
                <input id={`note-${l.id}`} defaultValue={l.note} placeholder={t("Beleška (npr. zvati posle 17h)")} onBlur={(e) => e.target.value !== l.note && updateLead(l.id, { note: e.target.value })}
                  className="h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
              </div>
              <div className="flex gap-1 justify-self-end">
                {l.mapsUrl && <a href={l.mapsUrl} target="_blank" rel="noopener" className="grid size-10 place-items-center rounded-xl text-muted-fg hover:bg-muted hover:text-fg" aria-label={t("Otvori u Google Maps")}><ExternalLink className="size-4" /></a>}
                <button onClick={() => removeLead(l.id)} className="grid size-10 cursor-pointer place-items-center rounded-xl text-muted-fg hover:bg-danger-soft hover:text-danger" aria-label={t("Ukloni {v}", { v: l.name })}><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterChip({ active, onClick, label, count, dot }: { active: boolean; onClick: () => void; label: string; count: number; dot?: string }) {
  return (
    <button role="tab" aria-selected={active} onClick={onClick}
      className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${active ? "bg-fg text-bg" : "bg-bg text-fg hover:bg-muted"}`}>
      {dot && <span className="size-2.5 rounded-full" style={{ background: dot }} />}
      {label}<span className={`tabular-nums ${active ? "opacity-70" : "text-muted-fg"}`}>{count}</span>
    </button>
  );
}
