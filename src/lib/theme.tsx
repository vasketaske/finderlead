"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "finderlead-theme";

const systemDark = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
const current = (): Theme => {
  const attr = typeof document !== "undefined" ? document.documentElement.dataset.theme : undefined;
  return attr === "light" || attr === "dark" ? attr : systemDark() ? "dark" : "light";
};

/** Light/dark toggle. With no saved choice the page follows the system setting. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    try { const saved = localStorage.getItem(KEY); if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved; } catch {}
    setTheme(current());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setTheme(current());
    mq.addEventListener("change", on);
    const mo = new MutationObserver(on);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { mq.removeEventListener("change", on); mo.disconnect(); };
  }, []);
  /** "system" removes the saved choice and follows the device again. */
  const setMode = (mode: Theme | "system") => {
    if (mode === "system") { delete document.documentElement.dataset.theme; try { localStorage.removeItem(KEY); } catch {} }
    else { document.documentElement.dataset.theme = mode; try { localStorage.setItem(KEY, mode); } catch {} }
    setTheme(current());
  };
  const mode = (): Theme | "system" => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } };
  const toggle = () => {
    const next: Theme = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch {}
    setTheme(next);
  };
  return { theme, toggle, setMode, mode };
}

/** Inline script for <head>: applies the saved theme before first paint (no flash). */
export const THEME_BOOT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
