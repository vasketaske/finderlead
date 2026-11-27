"use client";

import { Bookmark, BookmarkCheck, Lock, MapPin, Phone } from "lucide-react";
import { InitialsTile, ScoreRing, Stars } from "./ui";
import { leadScore, type Business } from "@/lib/types";
import { useAuth } from "@/lib/client";
import { t } from "@/lib/i18n";

export function ResultCard({ b, active, onSelect }: { b: Business; active: boolean; onSelect: () => void }) {
  const { isSaved, saveLead, requireAuth } = useAuth();
  const saved = isSaved(b.id);
  return (
    <div onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); }}
      className={`spot group relative rounded-2xl border bg-card transition duration-200 hover:-translate-y-0.5 hover:shadow-float ${active ? "border-fg shadow-[0_0_0_3px_var(--ring)]" : "border-border shadow-soft hover:border-fg/25"}`}>
      <button onClick={onSelect} aria-pressed={active} className="flex w-full cursor-pointer items-start gap-3.5 p-4 pr-16 text-left">
        <InitialsTile name={b.name} seed={b.category} size={46} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-lg font-bold">{b.name}</h3>
          </div>
          <p className="truncate text-sm text-muted-fg">{b.category}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {b.rating != null && (
              <span className="inline-flex items-center gap-1.5"><Stars value={b.rating} size={13} /><b className="tabular-nums">{b.rating}</b><span className="text-muted-fg tabular-nums">({b.reviewCount})</span></span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">
              <span className="size-1.5 rounded-full bg-primary" /> {t("Nema sajt")}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-fg">
            <span className="inline-flex min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{b.address}</span></span>
            {b.phone && <span className="inline-flex items-center gap-1"><Phone className="size-3.5" aria-hidden />{b.phone}</span>}
          </div>
        </div>
      </button>
      <div className="absolute top-3 right-3 flex flex-col items-center gap-1">
        <ScoreRing score={leadScore(b)} size={46} />
      </div>
      <button onClick={() => requireAuth(() => saveLead(b))} disabled={saved}
        className={`absolute right-3 bottom-3 grid size-10 cursor-pointer place-items-center rounded-xl transition ${saved ? "bg-fg text-bg" : "text-muted-fg hover:bg-muted hover:text-fg"}`}
        aria-label={saved ? t("Sačuvano u lidove") : t("Sačuvaj {name} u lidove", { name: b.name })} title={saved ? t("Sačuvano") : t("Sačuvaj lid")}>
        {saved ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
      </button>
    </div>
  );
}

/** A lead hidden by the plan limit. The server sends only category and rating, so nothing real is behind the blur. */
export function LockedCard({ b, onUnlock }: { b: Business; onUnlock: () => void }) {
  return (
    <button onClick={onUnlock} className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-border bg-card text-left shadow-soft transition hover:-translate-y-0.5 hover:border-fg/25">
      <div aria-hidden className="pointer-events-none flex items-start gap-3.5 p-4 pr-16 blur-[5px] select-none">
        <span className="size-[46px] shrink-0 rounded-xl bg-muted" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">Skriveni biznis {b.category}</p>
          <p className="text-sm text-muted-fg">{b.category}</p>
          <div className="mt-2 flex items-center gap-2 text-sm"><Stars value={b.rating ?? 5} size={13} /><b>{b.rating ?? "–"}</b><span className="text-muted-fg">({b.reviewCount ?? 0})</span></div>
          <p className="mt-2 text-[13px] text-muted-fg">{t("Ulica i broj, grad · +381 6x xxx xxxx")}</p>
        </div>
      </div>
      <div className="absolute inset-0 flex items-center justify-between gap-3 bg-gradient-to-r from-card/30 via-card/70 to-card/95 px-4">
        <span className="hidden items-center gap-2 text-sm font-semibold text-muted-fg sm:inline-flex">
          <span className="inline-flex"><Stars value={b.rating ?? 0} size={12} /></span>{b.rating ?? "–"} · {t("{n} recenzija", { n: b.reviewCount ?? 0 })}
        </span>
        <span className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-bold text-bg transition group-hover:shadow-[var(--glow)]">
          <Lock className="size-4" aria-hidden /> {t("Otključaj u Pro")}
        </span>
      </div>
    </button>
  );
}
