"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";
import { t } from "@/lib/i18n";

export type Option<V extends string | number> = { value: V; label: string; group?: string; hint?: string };

/**
 * Our own dropdown instead of the operating system's: same look on every platform, grouped options,
 * optional search, full keyboard support (arrows, Home/End, Enter, Escape, type to search).
 */
export function Select<V extends string | number>({
  value, onChange, options, label, searchable = false, className = "", menuWidth, disabled = false, align = "left",
}: {
  value: V; onChange: (v: V) => void; options: Option<V>[]; label: string;
  searchable?: boolean; className?: string; menuWidth?: number; disabled?: boolean; align?: "left" | "right";
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; up: boolean } | null>(null);
  const typed = useRef({ text: "", at: 0 });

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? options.filter((o) => `${o.label} ${o.group ?? ""}`.toLowerCase().includes(n)) : options;
  }, [options, q]);
  const current = options.find((o) => o.value === value);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(menuWidth ?? 0, r.width);
    const up = innerHeight - r.bottom < 300 && r.top > innerHeight - r.bottom;
    const left = Math.min(Math.max(8, align === "right" ? r.right - width : r.left), innerWidth - width - 8);
    setPos({ top: up ? r.top - 8 : r.bottom + 8, left, width, up });
  }, [menuWidth, align]);

  const show = () => {
    if (disabled) return;
    place(); setQ("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (focus = true) => { setOpen(false); if (focus) btn.current?.focus(); };
  const pick = (o: Option<V>) => { onChange(o.value); close(); };

  useLayoutEffect(() => { if (open && searchable) input.current?.focus({ preventScroll: true }); }, [open, searchable]);
  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!list.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) close(false); };
    const move = () => place();
    addEventListener("pointerdown", away); addEventListener("resize", move); addEventListener("scroll", move, true);
    return () => { removeEventListener("pointerdown", away); removeEventListener("resize", move); removeEventListener("scroll", move, true); };
  }, [open, place]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(shown.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(shown.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[active]) pick(shown[active]); }
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); close(); }
    else if (!searchable && e.key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const i = shown.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  }

  let lastGroup: string | undefined;
  return (
    <>
      <button ref={btn} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-label={label}
        disabled={disabled} onClick={() => (open ? close() : show())} onKeyDown={onKey}
        className={`group inline-flex cursor-pointer items-center justify-between gap-2 text-left outline-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`}>
        <span className="min-w-0 truncate">{current?.label ?? "—"}</span>
        <ChevronDown className={`size-4 shrink-0 text-muted-fg transition duration-200 ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && pos && createPortal(
        <div ref={list} data-lenis-prevent onKeyDown={onKey}
          className="select-pop fixed z-[80] overflow-hidden rounded-2xl border border-border bg-card shadow-float"
          style={{ top: pos.up ? undefined : pos.top, bottom: pos.up ? innerHeight - pos.top : undefined, left: pos.left, width: pos.width, transformOrigin: pos.up ? "bottom" : "top" }}>
          {searchable && (
            <div className="flex items-center gap-2 border-b border-border px-3">
              <Search className="size-4 shrink-0 text-muted-fg" aria-hidden />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Pretraži…")} aria-label={t("Pretraži…")}
                aria-controls={`${id}-list`} aria-activedescendant={shown[active] ? `${id}-${active}` : undefined}
                className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-fg" />
            </div>
          )}
          <div id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1} className="max-h-[min(340px,50vh)] overflow-y-auto overscroll-contain p-1.5">
            {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-fg">{t("Nema rezultata.")}</p>}
            {shown.map((o, i) => {
              const head = o.group && o.group !== lastGroup ? o.group : null;
              lastGroup = o.group;
              const sel = o.value === value;
              return (
                <div key={String(o.value)}>
                  {head && <p className="px-3 pt-3 pb-1 text-[11px] font-bold tracking-[.12em] text-muted-fg uppercase" aria-hidden>{head}</p>}
                  <div id={`${id}-${i}`} data-i={i} role="option" aria-selected={sel} onPointerMove={() => setActive(i)} onClick={() => pick(o)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${i === active ? "bg-muted" : ""} ${sel ? "font-bold" : "font-medium"}`}>
                    <span className="min-w-0 truncate">{o.label}{o.hint && <span className="ml-2 text-sm font-normal text-muted-fg">{o.hint}</span>}</span>
                    {sel && <Check className="size-4 shrink-0 text-primary" aria-hidden />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
