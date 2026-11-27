"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Moon, ShieldCheck, Sun, X } from "lucide-react";
import { RoleBadge } from "./Dashboard";
import { Logo, LogoMark } from "./Logo";
import { initials, useAuth } from "@/lib/client";
import { useTheme } from "@/lib/theme";

export type View = "search" | "dashboard" | "admin";

type Item = { id: string; label: string; section?: string; view: View };
const ITEMS: Item[] = [
  { id: "pretraga", label: "Pretraga", section: "pretraga", view: "search" },
  { id: "kako-radi", label: "Kako radi", section: "kako-radi", view: "search" },
  { id: "primeri", label: "Primeri", section: "primeri", view: "search" },
  { id: "cene", label: "Cene", section: "cene", view: "search" },
  { id: "pitanja", label: "Pitanja", section: "pitanja", view: "search" },
  { id: "dashboard", label: "Dashboard", view: "dashboard" },
];
const ADMIN_ITEM: Item = { id: "admin", label: "Admin", view: "admin" };

export function Navbar({ view, setView }: { view: View; setView: (v: View) => void }) {
  const { user, ready, leads, openAuth, logout, plan, openUpgrade, isStaff } = useAuth();
  const items = isStaff ? [...ITEMS, ADMIN_ITEM] : ITEMS;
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
      setScrolled(window.scrollY > 8);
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
    <header className="sticky z-40" style={{ top: "env(safe-area-inset-top, 0px)" }}>
      {/* Clear at the top (part of the landing page); once you scroll, a single hairline separates it */}
      <div className={`relative border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${scrolled || menu ? "border-border backdrop-blur-xl" : "border-transparent"}`}
        style={{ background: scrolled || menu ? "var(--nav-bg)" : "transparent" }}>
        <nav aria-label="Glavna navigacija" className="relative mx-auto grid h-20 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6">
          <button onClick={() => go(ITEMS[0])} className="flex cursor-pointer items-center text-fg" aria-label="FinderLead početna">
            <LogoMark size={30} className="sm:hidden" />
            <Logo height={30} className="hidden sm:block" />
          </button>

          <div className="hidden justify-center lg:flex">
            <div className="seg-track relative flex items-center rounded-full p-1.5">
              <span aria-hidden className="seg-pill absolute top-1.5 bottom-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: pill.left, width: pill.width }} />
              {items.map((item) => {
                const on = active === item.id;
                const badge = item.view === "dashboard" && user ? leads.length : 0;
                return (
                  <button key={item.id} ref={(el) => { refs.current[item.id] = el; }} onClick={() => go(item)} aria-current={on ? "page" : undefined}
                    className={`relative z-10 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-6 text-[15px] font-medium whitespace-nowrap transition-colors duration-300 xl:px-7 ${on ? "text-fg" : "text-muted-fg hover:text-fg"}`}>
                    {item.label}
                    {badge ? <span className="rounded-full bg-primary px-1.5 py-0.5 text-[11px] leading-none font-bold text-white tabular-nums">{badge}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-start-3 flex items-center justify-end gap-2">
            <button onClick={toggle} className="ring-btn cursor-pointer" aria-label={theme === "dark" ? "Uključi svetlu temu" : "Uključi tamnu temu"} title={theme === "dark" ? "Svetla tema" : "Tamna tema"}>
              <span className="grid size-10 place-items-center text-fg">{theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}</span>
            </button>
            {!ready ? <span className="h-12 w-36 animate-pulse rounded-full bg-muted" /> : user ? <UserMenu name={user.name} email={user.email} planName={plan.name} onUpgrade={plan.id === "ultra" ? undefined : () => openUpgrade()} onLogout={logout} onLeads={() => go(ITEMS[ITEMS.length - 1])} role={user.role} onAdmin={isStaff ? () => go(ADMIN_ITEM) : undefined} /> : (
              <>
                <button onClick={() => openAuth("login")} className="hidden h-12 cursor-pointer rounded-full px-4 text-[15px] font-medium text-muted-fg transition hover:text-fg md:inline-flex md:items-center">Prijava</button>
                <button onClick={() => openAuth("register")} className="ring-btn cursor-pointer">
                  <span className="flex h-10 items-center px-5 text-[15px] font-medium text-fg sm:px-7">
                    <span className="hidden sm:inline">Napravi nalog</span><span className="sm:hidden">Nalog</span>
                  </span>
                </button>
              </>
            )}
            <button onClick={() => setMenu((m) => !m)} className="ring-btn cursor-pointer lg:hidden" aria-expanded={menu} aria-label={menu ? "Zatvori meni" : "Otvori meni"}>
              <span className="grid size-10 place-items-center text-fg">{menu ? <X className="size-5" /> : <Menu className="size-5" />}</span>
            </button>
          </div>
        </nav>
      </div>

      {menu && (
        <div className="pop absolute inset-x-3 top-[calc(100%+8px)] rounded-3xl border border-border bg-card p-2 shadow-float lg:hidden">
          {items.map((item) => (
            <button key={item.id} onClick={() => go(item)} className={`flex min-h-12 w-full cursor-pointer items-center justify-between rounded-2xl px-4 text-left text-[15px] font-semibold transition ${active === item.id ? "seg-pill" : "hover:bg-muted"}`}>
              {item.label}
              {item.view === "dashboard" && user && leads.length ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white">{leads.length}</span> : null}
            </button>
          ))}
          {!user && <button onClick={() => { setMenu(false); openAuth("login"); }} className="mt-1 flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border border-border font-semibold md:hidden">Prijava</button>}
        </div>
      )}
    </header>
  );
}

function UserMenu({ name, email, planName, onUpgrade, onLogout, onLeads, role, onAdmin }: { name: string; email: string; planName: string; onUpgrade?: () => void; onLogout: () => void; onLeads: () => void; role: string; onAdmin?: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="ring-btn cursor-pointer">
        <span className="flex h-10 items-center gap-2 pr-3 pl-1">
          <span className="grid size-8 place-items-center rounded-full bg-fg font-display text-xs font-bold text-bg">{initials(name)}</span>
          <span className="hidden max-w-28 truncate text-sm font-medium text-fg xl:inline">{name.split(" ")[0]}</span>
          <ChevronDown className={`size-4 text-muted-fg transition ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
      </button>
      {open && (
        <div role="menu" className="pop absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl border border-border bg-card shadow-float">
          <div className="border-b border-border p-4">
            <p className="flex items-center gap-2 truncate font-bold">{name} <RoleBadge role={role} /></p>
            <p className="truncate text-sm text-muted-fg">{email}</p>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-muted px-3 py-2">
              <span className="text-sm">Plan: <b>{planName}</b></span>
              {onUpgrade && <button onClick={() => { onUpgrade(); setOpen(false); }} className="cursor-pointer text-sm font-bold text-primary hover:underline">Nadogradi</button>}
            </div>
          </div>
          <div className="p-1.5">
            <MenuItem icon={LayoutDashboard} onClick={() => { onLeads(); setOpen(false); }}>Dashboard</MenuItem>
            {onAdmin && <MenuItem icon={ShieldCheck} onClick={() => { onAdmin(); setOpen(false); }}>Admin</MenuItem>}
            <MenuItem icon={LogOut} danger onClick={() => { onLogout(); setOpen(false); }}>Odjavi se</MenuItem>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, children, onClick, danger }: { icon: typeof LogOut; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button role="menuitem" onClick={onClick} className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${danger ? "text-danger hover:bg-danger-soft" : "hover:bg-muted"}`}>
      <Icon className="size-4" aria-hidden /> {children}
    </button>
  );
}
