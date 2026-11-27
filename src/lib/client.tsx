"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Business, LeadStatus, PublicUser, SavedLead } from "./types";
import { planOf, type Plan } from "./plans";

type AuthMode = "login" | "register";

type Ctx = {
  user: PublicUser | null;
  /** The signed-in person's plan (Free for visitors). */
  plan: Plan;
  upgradeOpen: string | null;
  /** Opens the plans dialog; `reason` is shown at the top (e.g. "Otključaj sve lidove"). */
  openUpgrade: (reason?: string) => void;
  closeUpgrade: () => void;
  /** Re-reads the account (plan, role) from the server, e.g. after a gift or payment. */
  refreshUser: () => Promise<void>;
  isStaff: boolean;
  ready: boolean;
  leads: SavedLead[];
  authOpen: AuthMode | null;
  openAuth: (mode?: AuthMode, then?: () => void) => void;
  /** Switch between register/login inside the open dialog without dropping the pending action. */
  switchAuthMode: (mode: AuthMode) => void;
  closeAuth: () => void;
  login: (email: string, password: string) => Promise<FieldError | null>;
  register: (name: string, email: string, password: string) => Promise<FieldError | null>;
  logout: () => Promise<void>;
  /** Runs `fn` now if signed in, otherwise asks the person to sign in first and runs it after. */
  requireAuth: (fn: () => void) => void;
  saveLead: (b: Business) => Promise<void>;
  updateLead: (id: string, patch: { status?: LeadStatus; note?: string }) => Promise<void>;
  removeLead: (id: string) => Promise<void>;
  isSaved: (id: string) => boolean;
};

export type FieldError = { error: string; field?: string };

const AuthContext = createContext<Ctx | null>(null);

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error ?? "Greška"), { field: json.field });
  return json as T;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);
  const [leads, setLeads] = useState<SavedLead[]>([]);
  const [authOpen, setAuthOpen] = useState<AuthMode | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState<string | null>(null);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const loadLeads = useCallback(async () => {
    try { setLeads((await api<{ leads: SavedLead[] }>("/api/leads")).leads); } catch { setLeads([]); }
  }, []);

  useEffect(() => {
    api<{ user: PublicUser | null }>("/api/auth/me")
      .then(({ user }) => { setUser(user); if (user) loadLeads(); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [loadLeads]);

  const afterAuth = useCallback((u: PublicUser) => {
    setUser(u); setAuthOpen(null); loadLeads();
    if (pending) { const fn = pending; setPending(null); setTimeout(fn, 50); }
  }, [loadLeads, pending]);

  const value: Ctx = {
    user, ready, leads, authOpen,
    plan: planOf(user?.plan),
    upgradeOpen,
    openUpgrade: (reason) => setUpgradeOpen(reason ?? ""),
    closeUpgrade: () => setUpgradeOpen(null),
    refreshUser: async () => { try { setUser((await api<{ user: PublicUser | null }>("/api/auth/me")).user); } catch { /* keep current */ } },
    isStaff: user?.role === "admin" || user?.role === "dev",
    openAuth: (mode = "register", then) => { setAuthOpen(mode); setPending(() => then ?? null); },
    switchAuthMode: (mode) => setAuthOpen(mode),
    closeAuth: () => { setAuthOpen(null); setPending(null); },
    login: async (email, password) => {
      try { afterAuth((await api<{ user: PublicUser }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) })).user); return null; }
      catch (e) { return { error: (e as Error).message, field: (e as { field?: string }).field }; }
    },
    register: async (name, email, password) => {
      try { afterAuth((await api<{ user: PublicUser }>("/api/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) })).user); return null; }
      catch (e) { return { error: (e as Error).message, field: (e as { field?: string }).field }; }
    },
    logout: async () => { await api("/api/auth/logout", { method: "POST" }).catch(() => {}); setUser(null); setLeads([]); },
    requireAuth: (fn) => { if (user) fn(); else { setAuthOpen("register"); setPending(() => fn); } },
    saveLead: async (b) => {
      const { id, name, category, address, phone, rating, reviewCount, mapsUrl, lat, lng, priceLevel } = b;
      setLeads((await api<{ leads: SavedLead[] }>("/api/leads", { method: "POST", body: JSON.stringify({ business: { id, name, category, address, phone, rating, reviewCount, mapsUrl, lat, lng, priceLevel } }) })).leads);
    },
    updateLead: async (id, patch) => {
      setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
      setLeads((await api<{ leads: SavedLead[] }>("/api/leads", { method: "PATCH", body: JSON.stringify({ id, ...patch }) })).leads);
    },
    removeLead: async (id) => {
      setLeads((ls) => ls.filter((l) => l.id !== id));
      setLeads((await api<{ leads: SavedLead[] }>(`/api/leads?id=${encodeURIComponent(id)}`, { method: "DELETE" })).leads);
    },
    isSaved: (id) => leads.some((l) => l.id === id),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
