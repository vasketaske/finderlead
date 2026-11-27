"use client";

import { Bookmark, BookmarkCheck, MapPin, Phone } from "lucide-react";
import { InitialsTile, ScoreRing, Stars } from "./ui";
import { leadScore, type Business } from "@/lib/types";
import { useAuth } from "@/lib/client";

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
              <span className="size-1.5 rounded-full bg-primary" /> Nema sajt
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
        aria-label={saved ? "Sačuvano u lidove" : `Sačuvaj ${b.name} u lidove`} title={saved ? "Sačuvano" : "Sačuvaj lid"}>
        {saved ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
      </button>
    </div>
  );
}
