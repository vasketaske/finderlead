"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Crown, Sparkles, X, Zap } from "lucide-react";
import { PLANS, type PlanId } from "@/lib/plans";
import { useAuth } from "@/lib/client";
import { t, getLang } from "@/lib/i18n";
import { openPaddleCheckout } from "@/lib/paddle";
import { PromoToggle } from "./Promo";

const ICON = { free: Zap, pro: Sparkles, ultra: Crown } as const;
const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

/** Three plan cards. Used on the landing page and in the upgrade dialog. */
export function PlanCards({ compact = false }: { compact?: boolean }) {
  const { user, plan, openAuth, openUpgrade, closeUpgrade, refreshUser } = useAuth();

  const [busy, setBusy] = useState<PlanId | null>(null);

  // After Paddle confirms a payment, the webhook switches the plan within seconds: re-read it a few times.
  useEffect(() => {
    const onPaid = () => { closeUpgrade(); [2000, 5000, 10000, 20000].forEach((ms) => setTimeout(refreshUser, ms)); };
    window.addEventListener("finderlead:paid", onPaid);
    return () => window.removeEventListener("finderlead:paid", onPaid);
  }, [closeUpgrade, refreshUser]);

  /** Opens Paddle checkout; falls back to manual activation while payments are off. */
  async function checkout(id: PlanId) {
    setBusy(id);
    try {
      const r = await fetch(`/api/billing/checkout?plan=${id}`);
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.paddle) {
        try { await openPaddleCheckout(j.paddle, { lang: getLang(), dark: (document.documentElement.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark" }); return; }
        catch { /* script blocked: fall through to manual activation */ }
      }
      openUpgrade(t("Izabrao si {plan}", { plan: PLANS[id].name }));
    } finally { setBusy(null); }
  }

  function choose(id: PlanId) {
    if (id === "free") { if (!user) openAuth("register"); return; }
    if (!user) { openAuth("register", () => checkout(id)); return; }
    checkout(id);
  }

  return (
    <div className={`grid gap-4 ${compact ? "md:grid-cols-3" : "lg:grid-cols-3"}`} data-stagger>
      {(Object.keys(PLANS) as PlanId[]).map((id) => {
        const p = PLANS[id];
        const Icon = ICON[id];
        const featured = id === "pro";
        const current = user && plan.id === id;
        return (
          <div key={id} className={`spot relative flex flex-col overflow-hidden rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 sm:p-7 ${featured ? "ring-anim border-transparent bg-[#0B0B0C] text-white shadow-float" : "border-border bg-card shadow-soft"}`}
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); }}>
            {featured && <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-[#2B8FE0]/35 blur-3xl" />}
            <div className="relative flex items-center justify-between">
              <span className={`inline-flex items-center gap-2 font-display text-lg font-bold ${featured ? "" : ""}`}>
                <span className={`grid size-9 place-items-center rounded-xl ${featured ? "bg-white text-black" : "bg-fg text-bg"}`}><Icon className="size-[18px]" aria-hidden /></span>
                {p.name}
              </span>
              {featured && <span className="rounded-full bg-[#2B8FE0] px-2.5 py-1 text-xs font-bold text-white">{t("Najpopularniji")}</span>}
              {current && !featured && <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold">{t("Tvoj plan")}</span>}
            </div>
            <p className="relative mt-5 flex items-end gap-1.5">
              <span className="font-display text-5xl leading-none font-extrabold tracking-tight">{p.price}</span>
              <span className={`pb-1 text-sm ${featured ? "text-white/60" : "text-muted-fg"}`}>{t("/ mesečno")}</span>
            </p>
            <p className={`relative mt-3 text-sm ${featured ? "text-white/70" : "text-muted-fg"}`}>{t(p.tagline)}</p>
            <ul className="relative mt-6 flex-1 space-y-2.5 text-[15px]">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check className={`mt-0.5 size-[18px] shrink-0 ${featured ? "text-[#5AAEF3]" : "text-primary"}`} aria-hidden />{t(f)}
                </li>
              ))}
            </ul>
            <button onClick={() => choose(id)} disabled={!!current || busy === id}
              className={`relative mt-7 inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl font-display font-bold transition disabled:cursor-default ${featured ? "bg-white text-black hover:shadow-[0_0_0_1px_rgba(90,174,243,.5),0_16px_40px_-12px_rgba(90,174,243,.7)] disabled:opacity-70" : current ? "bg-muted text-muted-fg" : "btn-primary"}`}>
              {current ? t("Trenutni plan") : busy === id ? t("Otvaram plaćanje…") : id === "free" ? (user ? t("Besplatno") : t("Počni besplatno")) : t("Izaberi {plan}", { plan: p.name })}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function PricingSection() {
  return (
    <section id="cene" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold tracking-[.14em] text-primary uppercase" data-reveal>{t("Cene")}</p>
          <h2 key={getLang()} className="mt-2 text-4xl font-extrabold sm:text-6xl" data-split="scroll">{t("Jedan prodat sajt plaća godinu dana.")}</h2>
          <p className="mt-3 text-muted-fg" data-reveal>{t("Skeniraj besplatno. Kad nađeš klijente, otključaj sve lidove i pravi im sajtove.")}</p>
        </div>
        <div className="mt-12"><PlanCards /></div>
        <PromoToggle />
      </div>
    </section>
  );
}

/** Upgrade dialog: plans + how to activate. */
export function UpgradeModal() {
  const { upgradeOpen, closeUpgrade, user, plan } = useAuth();
  useEffect(() => {
    if (upgradeOpen === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeUpgrade();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [upgradeOpen, closeUpgrade]);
  if (upgradeOpen === null) return null;
  const chose = upgradeOpen.startsWith(t("Izabrao si {plan}", { plan: "" }).trim());

  return createPortal(
    <div className="fade fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t("Planovi")} onClick={closeUpgrade}>
      <div className="pop relative my-auto w-full max-w-5xl rounded-[28px] border border-border bg-bg p-5 shadow-float sm:p-8" onClick={(e) => e.stopPropagation()}>
        <button onClick={closeUpgrade} className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-xl text-muted-fg hover:bg-muted hover:text-fg" aria-label={t("Zatvori")}><X className="size-5" /></button>
        <p className="text-sm font-bold tracking-[.14em] text-primary uppercase">{user ? t("Tvoj plan: {plan}", { plan: plan.name }) : t("Planovi")}</p>
        <h2 className="mt-1 pr-10 text-3xl font-extrabold sm:text-4xl">{upgradeOpen && !chose ? upgradeOpen : t("Otključaj sve što FinderLead nađe")}</h2>
        {chose && (
          <div className="mt-5 rounded-2xl border border-primary/30 bg-primary-soft p-4 text-[15px]">
            <b>{upgradeOpen}.</b> {t("Online plaćanje karticom uključujemo uskoro. Do tada plan aktiviramo ručno.")}{" "}
            {CONTACT ? <>{t("Piši na")} <a className="font-semibold text-primary underline" href={`mailto:${CONTACT}?subject=${encodeURIComponent("FinderLead plan")}`}>{CONTACT}</a> {t("sa emailom svog naloga ({email}).", { email: user?.email ?? "" })}</> : t("Javi se administratoru sa emailom svog naloga ({email}).", { email: user?.email ?? "" })}
          </div>
        )}
        <div className="mt-7"><PlanCards compact /></div>
        {plan.id !== "ultra" && <PromoToggle />}
      </div>
    </div>,
    document.body,
  );
}
