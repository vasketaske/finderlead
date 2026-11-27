"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";
import { t } from "@/lib/i18n";

const CURRENT = process.env.NEXT_PUBLIC_BUILD_ID ?? "";

/** Bottom bar that appears when a newer version of FinderLead has been deployed while the page is open. */
export function UpdateToast() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (!CURRENT) return;
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/version", { cache: "no-store" });
        const { id } = await r.json();
        if (id && id !== CURRENT) { setAvailable(true); stopped = true; }
      } catch { /* offline: try again later */ }
    };
    const t = setInterval(check, 60_000);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    check();
    return () => { stopped = true; clearInterval(t); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("focus", check); };
  }, []);

  if (!available || dismissed) return null;
  return (
    <div role="status" aria-live="polite" className="update-toast fixed inset-x-0 z-[65] flex justify-center px-3" style={{ bottom: "max(16px, env(safe-area-inset-bottom, 0px))" }}>
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-[#0B0B0C] p-2 pl-3 text-white shadow-[0_20px_60px_-15px_rgba(43,143,224,.6)]">
        <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-[#2B8FE0]">
          <Sparkles className="size-[18px]" aria-hidden />
          <span aria-hidden className="absolute -top-0.5 -right-0.5 flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#5AAEF3] opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-[#5AAEF3]" /></span>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-bold">{t("Nova verzija je dostupna")}</p>
          <p className="truncate text-xs text-white/60">{t("Osveži stranicu da dobiješ najnovije izmene.")}</p>
        </div>
        <button onClick={() => { setReloading(true); window.location.reload(); }} className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 font-display text-sm font-bold text-black transition hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_10px_30px_-8px_rgba(90,174,243,.8)]">
          <RefreshCw className={`size-4 ${reloading ? "animate-spin" : ""}`} aria-hidden /> {t("Osveži")}
        </button>
        <button onClick={() => setDismissed(true)} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-white/50 hover:bg-white/10 hover:text-white" aria-label={t("Zatvori obaveštenje")}><X className="size-4" /></button>
      </div>
    </div>
  );
}
