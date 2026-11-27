"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { EN } from "./i18n-en";

export type Lang = "sr" | "en";
const KEY = "finderlead-lang";
let current: Lang = "sr";

/**
 * Translate a Serbian UI string. The Serbian text is the key; English comes from EN.
 * `{name}` placeholders are filled from `vars`. Unknown strings fall back to Serbian.
 */
export function t(sr: string, vars?: Record<string, string | number>): string {
  let out = current === "en" ? EN[sr] ?? sr : sr;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

export const getLang = () => current;
const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "sr", setLang: () => {} });

/** Holds the language; every component re-renders under it, so plain t() calls pick the new language. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("sr");
  current = lang;

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch {}
    const guess: Lang = saved === "sr" || saved === "en" ? saved : /^(sr|hr|bs|cnr|me|sh)\b/i.test(navigator.language) ? "sr" : "en";
    setLangState(guess);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = (l: Lang) => { current = l; setLangState(l); try { localStorage.setItem(KEY, l); } catch {} };
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
