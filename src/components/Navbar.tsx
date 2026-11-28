"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, CreditCard, KeyRound, LayoutDashboard, LogOut, Menu, Moon, Palette, ShieldCheck, Sun, UserRound, X } from "lucide-react";
import { RoleBadge } from "./Dashboard";
import { LangSwitch } from "./LangSwitch";
import { Logo, LogoMark } from "./Logo";
import { initials, useAuth } from "@/lib/client";
import { useTheme } from "@/lib/theme";
import { t } from "@/lib/i18n";

export type View = "search" | "dashboard" | "admin" | "settings";
export type OpenSettings = (tab: "profil" | "bezbednost" | "plan" | "izgled") => void;

type Item = { id: string; label: string; section?: string; view: View };
const ITEMS: Item[] = [
  { id: "pretraga", label: t("Pretraga"), section: "pretraga", view: "search" },
  { id: "kako-radi", label: t("Kako radi"), section: "kako-radi", view: "search" },
  { id: "primeri", label: t("Primeri"), section: "primeri", view: "search" },
  { id: "cene", label: t("Cene"), section: "cene", view: "search" },
  { id: "pitanja", label: t("Pitanja"), section: "pitanja", view: "search" },
];
// Dashboard and Dev panel live in the profile menu, not the main navigation.
const DASHBOARD_ITEM: Item = { id: "dashboard", label: "Dashboard", view: "dashboard" };
const ADMIN_ITEM: Item = { id: "admin", label: t("Dev panel"), view: "admin" };

export function Navbar({ view, setView, openSettings }: { view: View; setView: (v: View) => void; openSettings: OpenSettings }) {
  const { user, ready, leads, openAuth, logout, plan, openUpgrade, isStaff } = useAuth();
  const items = ITEMS;
  const { theme, toggle } = useTheme();
  const [section, setSection] = useState("pretraga");
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const locked = useRef(false); // true while a click-initiated smooth scroll is running
  const active = view === "search" ? section : view;

  // Scroll-spy: the active section is the last one whose top has passed a fixed line under the navbar.
  // Deterministic (no flicker at section borders) and paused while we scroll to a clicked item.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      if (view !== "search" || locked.current) return;
      const ids = ITEMS.filter((i) => i.section).map((i) => i.section!);
      const line = 140;
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - line <= 0) cur = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setSection((prev) => (prev === cur ? prev : cur));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [view]);

  function go(item: Item) {
    setMenu(false);
    if (item.view !== "search") { setView(item.view); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    locked.current = true;
    setSection(item.section!);
    let done = false;
    const unlock = () => { if (done) return; done = true; locked.current = false; };
    window.addEventListener("scrollend", unlock, { once: true });
    setTimeout(unlock, 1200);
    const scroll = () => {
      const el = document.getElementById(item.section!);
      if (!el) return unlock();
      const top = item.section === "pretraga" ? 0 : el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top, behavior: "smooth" });
    };
    if (view !== "search") { setView("search"); setTimeout(scroll, 80); } else scroll();
  }

  // Raised pill slides to the active item
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const measure = () => { const el = refs.current[active]; if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth }); };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, user, leads.length, items.length]);

  return (
    <header className="sticky top-0 z-40 h-20 px-3 sm:px-5" style={{ top: "env(safe-area-inset-top, 0px)" }}>
      {/* Floating capsule: clear glass with a hairline edge, a little tighter once you scroll */}
      <div className={`nav-capsule relative mx-auto max-w-6xl rounded-full transition-[margin,box-shadow,background-color,border-color] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${scrolled || menu ? "nav-capsule-on mt-2.5" : "mt-4"}`}>
        <nav aria-label={t("Glavna navigacija")} className={`relative grid grid-cols-[auto_1fr_auto] items-center gap-3 pr-2 pl-5 transition-[height] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:pl-6 ${scrolled ? "h-14" : "h-16"}`}>
          <button onClick={() => go(ITEMS[0])} className="flex w-fit cursor-pointer items-center text-fg" aria-label={t("FinderLead početna")}>
            <LogoMark size={26} className="sm:hidden" />
            <Logo height={26} className="hidden sm:block" />
          </button>

          <div className="hidden justify-center lg:flex">
            <div className="relative flex items-center">
              <span aria-hidden className="nav-indicator absolute top-1/2 h-9 -translate-y-1/2 rounded-full transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: pill.left, width: pill.width, opacity: pill.width ? 1 : 0 }} />
              {items.map((item) => {
                const on = active === item.id;
                return (
                  <button key={item.id} ref={(el) => { refs.current[item.id] = el; }} onClick={() => go(item)} aria-current={on ? "page" : undefined}
                    className={`relative z-10 inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-colors duration-300 xl:px-5 ${on ? "text-fg" : "text-muted-fg hover:text-fg"}`}>
                    {t(item.label)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-start-3 flex items-center justify-end gap-1.5">
            <LangSwitch className="hidden scale-90 sm:flex" />
            <button onClick={toggle} className="grid size-10 cursor-pointer place-items-center rounded-full text-muted-fg transition hover:bg-muted hover:text-fg" aria-label={theme === "dark" ? t("Uključi svetlu temu") : t("Uključi tamnu temu")} title={theme === "dark" ? t("Svetla tema") : t("Tamna tema")}>
              {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
            </button>
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-border sm:block" />
            {!ready ? <span className="h-10 w-32 animate-pulse rounded-full bg-muted" /> : user ? <UserMenu onLogout={logout} onDashboard={() => go(DASHBOARD_ITEM)} onAdmin={isStaff ? () => go(ADMIN_ITEM) : undefined} onSettings={openSettings} onUpgrade={plan.id === "ultra" ? undefined : () => openUpgrade()} /> : (
              <>
                <button onClick={() => openAuth("login")} className="hidden h-10 cursor-pointer items-center rounded-full px-4 text-[14px] font-medium text-muted-fg transition hover:bg-muted hover:text-fg md:inline-flex">{t("Prijava")}</button>
                <button onClick={() => openAuth("register")} className="nav-cta group inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full whitespace-nowrap pr-3.5 pl-4 text-[14px] font-semibold sm:pr-4 sm:pl-5">
                  <span className="hidden sm:inline">{t("Počni besplatno")}</span><span className="sm:hidden">{t("Nalog")}</span>
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
                </button>
              </>
            )}
            <button onClick={() => setMenu((m) => !m)} className="grid size-10 cursor-pointer place-items-center rounded-full text-fg transition hover:bg-muted lg:hidden" aria-expanded={menu} aria-label={menu ? t("Zatvori meni") : t("Otvori meni")}>
              {menu ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>

        {menu && (
          <div className="pop absolute inset-x-0 top-[calc(100%+8px)] rounded-3xl border border-border bg-card p-2 shadow-float lg:hidden">
            {items.map((item) => (
              <button key={item.id} onClick={() => go(item)} className={`flex min-h-12 w-full cursor-pointer items-center justify-between rounded-2xl px-4 text-left text-[15px] font-semibold transition ${active === item.id ? "bg-muted" : "hover:bg-muted"}`}>
                {t(item.label)}
              </button>
            ))}
            <div className="mt-1 flex items-center justify-between rounded-2xl px-4 py-2 sm:hidden"><span className="text-sm font-semibold text-muted-fg">{t("Jezik")}</span><LangSwitch /></div>
            {!user && <button onClick={() => { setMenu(false); openAuth("login"); }} className="mt-1 flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border border-border font-semibold md:hidden">{t("Prijava")}</button>}
          </div>
        )}
      </div>
    </header>
  );
}

function UserMenu({ onLogout, onDashboard, onAdmin, onSettings, onUpgrade }: { onLogout: () => void; onDashboard: () => void; onAdmin?: () => void; onSettings: OpenSettings; onUpgrade?: () => void }) {
  const { user, plan } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!user) return null;
  const close = (fn: () => void) => () => { fn(); setOpen(false); };
  const items: { icon: typeof LogOut; label: string; desc: string; onClick: () => void; accent?: boolean }[] = [
    { icon: LayoutDashboard, label: t("Dashboard"), desc: t("Lidovi, sajtovi i statistika"), onClick: close(onDashboard) },
    { icon: UserRound, label: t("Profil"), desc: t("Ime, email i nalog"), onClick: close(() => onSettings("profil")) },
    { icon: CreditCard, label: t("Plan i naplata"), desc: `${plan.name}${user.planExpiresAt ? t(" · sa rokom") : ""}`, onClick: close(() => onSettings("plan")) },
    { icon: KeyRound, label: t("Bezbednost"), desc: t("Promena lozinke"), onClick: close(() => onSettings("bezbednost")) },
    { icon: Palette, label: t("Izgled"), desc: t("Svetla, tamna ili kao uređaj"), onClick: close(() => onSettings("izgled")) },
    ...(onAdmin ? [{ icon: ShieldCheck, label: t("Dev panel"), desc: t("Korisnici, pokloni, naplata"), onClick: close(onAdmin), accent: true }] : []),
  ];

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="cursor-pointer rounded-full transition hover:bg-muted">
        <span className="flex h-10 items-center gap-2 pr-3 pl-1">
          <span className={`grid size-8 place-items-center rounded-full font-display text-xs font-bold ${user.role !== "user" ? "bg-[#2B8FE0] text-white" : "bg-fg text-bg"}`}>{initials(user.name)}</span>
          <span className="hidden max-w-28 truncate text-sm font-medium text-fg xl:inline">{user.name.split(" ")[0]}</span>
          <ChevronDown className={`size-4 text-muted-fg transition ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
      </button>
      {open && (
        <div role="menu" className="pop absolute right-0 mt-3 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-border bg-card shadow-float">
          <div className="relative overflow-hidden bg-[#0B0B0C] p-5 text-white">
            <div aria-hidden className="gridlines absolute inset-0 [--grid:rgba(255,255,255,.05)]" />
            <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-[#2B8FE0]/40 blur-3xl" />
            <div className="relative flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-white to-[#cfe6ff] font-display text-lg font-extrabold text-black">{initials(user.name)}</span>
              <div className="min-w-0">
                <p className="flex items-center gap-2 truncate font-bold">{user.name} <RoleBadge role={user.role} /></p>
                <p className="truncate text-sm text-white/60">{user.email}</p>
              </div>
            </div>
            <div className="relative mt-4 flex items-center justify-between rounded-2xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
              <span className="text-sm">{t("Plan:")} <b>{plan.name}</b></span>
              {onUpgrade ? <button onClick={close(onUpgrade)} className="cursor-pointer rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-black">{t("Nadogradi")}</button> : <span className="text-xs font-semibold text-[#5AAEF3]">{t("Sve otključano")}</span>}
            </div>
          </div>
          <div className="p-2">
            {items.map((it, i) => (
              <button key={it.label} role="menuitem" onClick={it.onClick} className="rise flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-muted" style={{ animationDelay: `${i * 35}ms` }}>
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${it.accent ? "bg-[#2B8FE0] text-white" : "bg-muted"}`}><it.icon className="size-[18px]" aria-hidden /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold">{it.label}</span><span className="block truncate text-xs text-muted-fg">{it.desc}</span></span>
              </button>
            ))}
            <div className="my-1.5 h-px bg-border" />
            <button role="menuitem" onClick={close(onLogout)} className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft">
              <span className="grid size-9 place-items-center"><LogOut className="size-[18px]" aria-hidden /></span>{t("Odjavi se")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
