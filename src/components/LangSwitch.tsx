"use client";

import { useLang, type Lang } from "@/lib/i18n";

/** SR | EN pill next to the account button. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  const opts: [Lang, string, string][] = [["sr", "SR", "Srpski"], ["en", "EN", "English"]];
  return (
    <div role="radiogroup" aria-label="Jezik / Language" className={`seg-track relative flex items-center rounded-full p-1 ${className}`}>
      <span aria-hidden className="seg-pill absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full transition-transform duration-300 ease-out" style={{ transform: lang === "en" ? "translateX(100%)" : "none" }} />
      {opts.map(([id, short, full]) => (
        <button key={id} role="radio" aria-checked={lang === id} aria-label={full} title={full} onClick={() => setLang(id)}
          className={`relative z-10 h-9 w-10 cursor-pointer rounded-full text-xs font-extrabold tracking-wide transition-colors ${lang === id ? "text-fg" : "text-muted-fg hover:text-fg"}`}>
          {short}
        </button>
      ))}
    </div>
  );
}
