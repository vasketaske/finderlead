"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Star, X } from "lucide-react";
import { t } from "@/lib/i18n";

export function Modal({ title, onClose, actions, children, size = "xl" }: {
  title: string; onClose: () => void; actions?: React.ReactNode; children: React.ReactNode; size?: "xl" | "full";
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="fade fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`pop flex w-full flex-col rounded-3xl border border-border bg-card p-3 shadow-float sm:p-4 ${size === "full" ? "h-full max-w-6xl" : "max-h-full max-w-3xl"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3 pl-1">
          <h2 className="truncate text-base font-bold sm:text-lg">{title}</h2>
          <div className="flex items-center gap-2">
            {actions}
            <button onClick={onClose} className="grid size-11 cursor-pointer place-items-center rounded-xl text-muted-fg transition hover:bg-muted hover:text-fg" aria-label={t("Zatvori")}><X className="size-5" /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Circular lead-score meter, 0–100. */
export function ScoreRing({ score, size = 48 }: { score: number; size?: number }) {
  const r = 18, c = 2 * Math.PI * r;
  const hot = score >= 70, warm = score >= 45;
  const color = hot ? "var(--fg)" : warm ? "var(--primary)" : "var(--muted-fg)";
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} title={t("Lead skor {v}/100", { v: score })}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--muted)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <span className="text-[13px] font-extrabold tabular-nums" style={{ color: "var(--fg)" }}>{score}</span>
      <span className="sr-only">{t("Lead skor {score} od 100", { score })}</span>
    </div>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={t("{v} od 5", { v: value })}>
      {Array.from({ length: 5 }, (_, k) => (
        <Star key={k} aria-hidden style={{ width: size, height: size }} className={k < Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-border text-border"} />
      ))}
    </span>
  );
}

const TILE_COLORS = [["var(--fg)", "var(--bg)"], ["var(--muted)", "var(--fg)"], ["var(--primary-soft)", "var(--primary)"]];

export function InitialsTile({ name, seed, size = 44, className = "" }: { name: string; seed: string; size?: number; className?: string }) {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = TILE_COLORS[h % TILE_COLORS.length];
  const ini = name.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w[0] ?? "")).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl font-display font-extrabold ${className}`} style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.36 }}>{ini}</span>
  );
}
