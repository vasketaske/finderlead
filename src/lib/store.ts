// Storage for users and saved leads.
// - With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set (e.g. on Vercel): Supabase Postgres (see supabase/schema.sql).
// - Otherwise: a local JSON file in ./data (fine for local use or one server with a persistent disk).
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LeadStatus, PublishedSite, SavedLead } from "./types";

export type UserRecord = {
  id: string; name: string; email: string; salt: string; hash: string; createdAt: string;
  plan?: string; role?: string; planExpiresAt?: string | null; planSource?: string | null; scans?: number;
  billingSubscriptionId?: string | null; billingPortalUrl?: string | null; billingCustomerId?: string | null;
};
export type UserPatch = Partial<Pick<UserRecord, "name" | "salt" | "hash" | "plan" | "role" | "planExpiresAt" | "planSource" | "billingSubscriptionId" | "billingPortalUrl" | "billingCustomerId">>;
export type PromoRecord = { code: string; plan: string; days: number; maxUses: number | null; uses: number; expiresAt: string | null; active: boolean; note: string; createdBy: string | null; createdAt: string };
/** Why a promo code could not be used. */
export class PromoError extends Error { constructor(public reason: "invalid" | "expired" | "used_up" | "already_used") { super(reason); } }
export const normCode = (c: string) => c.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
export type GiftRecord = { id: string; toUser: string; fromUser: string | null; fromName: string; plan: string; days: number | null; message: string; createdAt: string; seenAt: string | null };
export type SiteRecord = PublishedSite & { userId: string; html: string };
type LeadPatch = { status?: LeadStatus; note?: string };

interface Store {
  userByEmail(email: string): Promise<UserRecord | null>;
  userById(id: string): Promise<UserRecord | null>;
  /** Returns false if the email is already taken. */
  createUser(u: UserRecord): Promise<boolean>;
  listLeads(userId: string): Promise<SavedLead[]>;
  addLead(userId: string, lead: SavedLead): Promise<void>;
  updateLead(userId: string, id: string, patch: LeadPatch): Promise<void>;
  deleteLead(userId: string, id: string): Promise<void>;
  listSites(userId: string): Promise<PublishedSite[]>;
  getSite(slug: string): Promise<SiteRecord | null>;
  /** Insert or replace (same slug, same owner). */
  saveSite(site: SiteRecord): Promise<void>;
  deleteSite(userId: string, slug: string): Promise<void>;
  listUsers(): Promise<UserRecord[]>;
  updateUser(id: string, patch: UserPatch): Promise<void>;
  countScan(id: string): Promise<void>;
  addGift(g: GiftRecord): Promise<void>;
  listGifts(toUser: string): Promise<GiftRecord[]>;
  markGiftSeen(toUser: string, id: string): Promise<void>;
  listPromos(): Promise<PromoRecord[]>;
  /** Returns false if the code already exists. */
  createPromo(p: PromoRecord): Promise<boolean>;
  setPromoActive(code: string, active: boolean): Promise<void>;
  deletePromo(code: string): Promise<void>;
  /** Records one use for this person, atomically. Throws PromoError. */
  redeemPromo(code: string, userId: string): Promise<PromoRecord>;
  stats(): Promise<{ leads: Record<string, number>; sites: Record<string, number> }>;
}

/* ---------- JSON file ---------- */
type FileDB = { users: UserRecord[]; leads: Record<string, SavedLead[]>; sites?: SiteRecord[]; gifts?: GiftRecord[]; promos?: PromoRecord[]; redemptions?: { code: string; userId: string; at: string }[] };
const FILE = path.join(process.cwd(), "data", "db.json");
let queue: Promise<unknown> = Promise.resolve();
async function readFile(): Promise<FileDB> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return { users: [], leads: {} }; }
}
function mutate<T>(fn: (db: FileDB) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await readFile();
    const out = fn(db);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(db, null, 2));
    return out;
  });
  queue = run.catch(() => {});
  return run;
}
const fileStore: Store = {
  userByEmail: async (email) => (await readFile()).users.find((u) => u.email === email) ?? null,
  userById: async (id) => (await readFile()).users.find((u) => u.id === id) ?? null,
  createUser: (u) => mutate((db) => { if (db.users.some((x) => x.email === u.email)) return false; db.users.push(u); return true; }),
  listLeads: async (userId) => (await readFile()).leads[userId] ?? [],
  addLead: (userId, lead) => mutate((db) => { const l = (db.leads[userId] ??= []); if (!l.some((x) => x.id === lead.id)) l.unshift(lead); }),
  updateLead: (userId, id, patch) => mutate((db) => { const x = (db.leads[userId] ?? []).find((l) => l.id === id); if (x) Object.assign(x, patch); }),
  deleteLead: (userId, id) => mutate((db) => { db.leads[userId] = (db.leads[userId] ?? []).filter((l) => l.id !== id); }),
  listSites: async (userId) => ((await readFile()).sites ?? []).filter((x) => x.userId === userId).map(({ html: _h, userId: _u, ...rest }) => rest),
  getSite: async (slug) => ((await readFile()).sites ?? []).find((x) => x.slug === slug) ?? null,
  saveSite: (site) => mutate((db) => { db.sites = [site, ...(db.sites ?? []).filter((x) => x.slug !== site.slug)]; }),
  deleteSite: (userId, slug) => mutate((db) => { db.sites = (db.sites ?? []).filter((x) => !(x.slug === slug && x.userId === userId)); }),
  listUsers: async () => (await readFile()).users,
  updateUser: (id, patch) => mutate((db) => { const u = db.users.find((x) => x.id === id); if (u) Object.assign(u, patch); }),
  countScan: (id) => mutate((db) => { const u = db.users.find((x) => x.id === id); if (u) u.scans = (u.scans ?? 0) + 1; }),
  addGift: (g) => mutate((db) => { (db.gifts ??= []).unshift(g); }),
  listGifts: async (toUser) => ((await readFile()).gifts ?? []).filter((g) => g.toUser === toUser),
  markGiftSeen: (toUser, id) => mutate((db) => { const g = (db.gifts ?? []).find((x) => x.id === id && x.toUser === toUser); if (g && !g.seenAt) g.seenAt = new Date().toISOString(); }),
  listPromos: async () => (await readFile()).promos ?? [],
  createPromo: (p) => mutate((db) => { const l = (db.promos ??= []); if (l.some((x) => x.code === p.code)) return false; l.unshift(p); return true; }),
  setPromoActive: (code, active) => mutate((db) => { const x = (db.promos ?? []).find((p) => p.code === code); if (x) x.active = active; }),
  deletePromo: (code) => mutate((db) => { db.promos = (db.promos ?? []).filter((p) => p.code !== code); db.redemptions = (db.redemptions ?? []).filter((r) => r.code !== code); }),
  redeemPromo: (code, userId) => mutate((db) => {
    const p = (db.promos ?? []).find((x) => x.code === normCode(code));
    if (!p || !p.active) throw new PromoError("invalid");
    if (p.expiresAt && new Date(p.expiresAt).getTime() < Date.now()) throw new PromoError("expired");
    if (p.maxUses != null && p.uses >= p.maxUses) throw new PromoError("used_up");
    const r = (db.redemptions ??= []);
    if (r.some((x) => x.code === p.code && x.userId === userId)) throw new PromoError("already_used");
    r.push({ code: p.code, userId, at: new Date().toISOString() });
    p.uses += 1;
    return { ...p };
  }),
  stats: async () => {
    const db = await readFile();
    const leads = Object.fromEntries(Object.entries(db.leads).map(([k, v]) => [k, v.length]));
    const sites: Record<string, number> = {};
    for (const x of db.sites ?? []) sites[x.userId] = (sites[x.userId] ?? 0) + 1;
    return { leads, sites };
  },
};

/* ---------- Supabase ---------- */
type UserRow = { id: string; name: string; email: string; salt: string; hash: string; created_at: string; plan?: string; role?: string; plan_expires_at?: string | null; plan_source?: string | null; scans?: number; billing_subscription_id?: string | null; billing_portal_url?: string | null; billing_customer_id?: string | null };
type PromoRow = { code: string; plan: string; days: number; max_uses: number | null; uses: number; expires_at: string | null; active: boolean; note: string; created_by: string | null; created_at: string };
const toPromo = (r: PromoRow): PromoRecord => ({ code: r.code, plan: r.plan, days: r.days, maxUses: r.max_uses, uses: r.uses, expiresAt: r.expires_at, active: r.active, note: r.note, createdBy: r.created_by, createdAt: r.created_at });
type GiftRow = { id: string; to_user: string; from_user: string | null; from_name: string; plan: string; days: number | null; message: string; created_at: string; seen_at: string | null };
const toGift = (r: GiftRow): GiftRecord => ({ id: r.id, toUser: r.to_user, fromUser: r.from_user, fromName: r.from_name, plan: r.plan, days: r.days, message: r.message, createdAt: r.created_at, seenAt: r.seen_at });
type SiteRow = { slug: string; user_id: string; place_id: string; name: string; html: string; created_at: string; updated_at: string };
const toSite = (r: SiteRow): SiteRecord => ({ slug: r.slug, userId: r.user_id, placeId: r.place_id, name: r.name, html: r.html, createdAt: r.created_at, updatedAt: r.updated_at });
type LeadRow = { id: string; data: SavedLead; status: LeadStatus; note: string; saved_at: string };
const toUser = (r: UserRow | null): UserRecord | null => r && ({ id: r.id, name: r.name, email: r.email, salt: r.salt, hash: r.hash, createdAt: r.created_at, plan: r.plan, role: r.role, planExpiresAt: r.plan_expires_at, planSource: r.plan_source, scans: r.scans, billingSubscriptionId: r.billing_subscription_id, billingPortalUrl: r.billing_portal_url, billingCustomerId: r.billing_customer_id });
function supabaseStore(sb: SupabaseClient): Store {
  const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };
  return {
    userByEmail: async (email) => toUser(must(await sb.from("users").select("*").eq("email", email).maybeSingle())),
    userById: async (id) => toUser(must(await sb.from("users").select("*").eq("id", id).maybeSingle())),
    createUser: async (u) => {
      const { error } = await sb.from("users").insert({ id: u.id, name: u.name, email: u.email, salt: u.salt, hash: u.hash, created_at: u.createdAt });
      if (error?.code === "23505") return false; // unique email
      if (error) throw new Error(error.message);
      return true;
    },
    listLeads: async (userId) =>
      (must(await sb.from("leads").select("id,data,status,note,saved_at").eq("user_id", userId).order("saved_at", { ascending: false })) as LeadRow[])
        .map((r) => ({ ...r.data, id: r.id, status: r.status, note: r.note, savedAt: r.saved_at })),
    addLead: async (userId, lead) => {
      const { status, note, savedAt, ...data } = lead;
      must(await sb.from("leads").upsert({ user_id: userId, id: lead.id, data, status, note, saved_at: savedAt }, { onConflict: "user_id,id", ignoreDuplicates: true }));
    },
    updateLead: async (userId, id, patch) => { must(await sb.from("leads").update(patch).eq("user_id", userId).eq("id", id)); },
    deleteLead: async (userId, id) => { must(await sb.from("leads").delete().eq("user_id", userId).eq("id", id)); },
    listSites: async (userId) =>
      (must(await sb.from("sites").select("slug,user_id,place_id,name,created_at,updated_at").eq("user_id", userId).order("updated_at", { ascending: false })) as SiteRow[])
        .map((r) => { const { html: _h, userId: _u, ...rest } = toSite({ ...r, html: "" }); return rest; }),
    getSite: async (slug) => { const r = must(await sb.from("sites").select("*").eq("slug", slug).maybeSingle()) as SiteRow | null; return r ? toSite(r) : null; },
    saveSite: async (x) => {
      must(await sb.from("sites").upsert({ slug: x.slug, user_id: x.userId, place_id: x.placeId, name: x.name, html: x.html, created_at: x.createdAt, updated_at: x.updatedAt }, { onConflict: "slug" }));
    },
    deleteSite: async (userId, slug) => { must(await sb.from("sites").delete().eq("user_id", userId).eq("slug", slug)); },
    listUsers: async () => (must(await sb.from("users").select("*").order("created_at", { ascending: false }).limit(1000)) as UserRow[]).map((r) => toUser(r)!),
    updateUser: async (id, p) => {
      const row: Record<string, unknown> = {};
      if (p.name !== undefined) row.name = p.name;
      if (p.salt !== undefined) row.salt = p.salt;
      if (p.hash !== undefined) row.hash = p.hash;
      if (p.plan !== undefined) row.plan = p.plan;
      if (p.role !== undefined) row.role = p.role;
      if (p.planExpiresAt !== undefined) row.plan_expires_at = p.planExpiresAt;
      if (p.planSource !== undefined) row.plan_source = p.planSource;
      if (p.billingSubscriptionId !== undefined) row.billing_subscription_id = p.billingSubscriptionId;
      if (p.billingPortalUrl !== undefined) row.billing_portal_url = p.billingPortalUrl;
      if (p.billingCustomerId !== undefined) row.billing_customer_id = p.billingCustomerId;
      must(await sb.from("users").update(row).eq("id", id));
    },
    countScan: async (id) => {
      const r = must(await sb.from("users").select("scans").eq("id", id).maybeSingle()) as { scans?: number } | null;
      if (r) must(await sb.from("users").update({ scans: (r.scans ?? 0) + 1 }).eq("id", id));
    },
    addGift: async (g) => { must(await sb.from("gifts").insert({ id: g.id, to_user: g.toUser, from_user: g.fromUser, from_name: g.fromName, plan: g.plan, days: g.days, message: g.message, created_at: g.createdAt, seen_at: g.seenAt })); },
    listGifts: async (toUser) => (must(await sb.from("gifts").select("*").eq("to_user", toUser).order("created_at", { ascending: false })) as GiftRow[]).map(toGift),
    markGiftSeen: async (toUser, id) => { must(await sb.from("gifts").update({ seen_at: new Date().toISOString() }).eq("to_user", toUser).eq("id", id).is("seen_at", null)); },
    listPromos: async () => (must(await sb.from("promo_codes").select("*").order("created_at", { ascending: false })) as PromoRow[]).map(toPromo),
    createPromo: async (p) => {
      const { error } = await sb.from("promo_codes").insert({ code: p.code, plan: p.plan, days: p.days, max_uses: p.maxUses, uses: 0, expires_at: p.expiresAt, active: p.active, note: p.note, created_by: p.createdBy, created_at: p.createdAt });
      if (error?.code === "23505") return false;
      if (error) throw new Error(error.message);
      return true;
    },
    setPromoActive: async (code, active) => { must(await sb.from("promo_codes").update({ active }).eq("code", code)); },
    deletePromo: async (code) => { must(await sb.from("promo_codes").delete().eq("code", code)); },
    redeemPromo: async (code, userId) => {
      const { data, error } = await sb.rpc("redeem_promo", { p_code: normCode(code), p_user: userId });
      if (error) {
        const m = /promo_(invalid|expired|used_up|already_used)/.exec(error.message);
        if (m) throw new PromoError(m[1] as PromoError["reason"]);
        throw new Error(error.message);
      }
      return toPromo((Array.isArray(data) ? data[0] : data) as PromoRow);
    },
    stats: async () => {
      const leadRows = must(await sb.from("leads").select("user_id").limit(100000)) as { user_id: string }[];
      const siteRows = must(await sb.from("sites").select("user_id").limit(100000)) as { user_id: string }[];
      const count = (rows: { user_id: string }[]) => rows.reduce<Record<string, number>>((m, x) => ((m[x.user_id] = (m[x.user_id] ?? 0) + 1), m), {});
      return { leads: count(leadRows), sites: count(siteRows) };
    },
  };
}

const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const sbClient = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
export const store: Store = sbClient ? supabaseStore(sbClient) : fileStore;
export const storeKind = sbClient ? "supabase" : "file";

/** Turns a storage error into a plain explanation of what is misconfigured. */
export function explainStoreError(err: unknown): string {
  const m = String((err as Error)?.message ?? err).toLowerCase();
  if (!sbClient) return "Supabase nije podešen: u Vercel dodaj SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY, pa uradi Redeploy.";
  const raw = String((err as Error)?.message ?? err).slice(0, 180);
  if (m.includes("could not find the table") || m.includes("relation") && m.includes("does not exist")) return `Tabele u bazi ne postoje: u Supabase SQL Editoru pokreni supabase/schema.sql. (Baza kaže: ${raw})`;
  if (m.includes("promo_codes") || m.includes("redeem_promo") || m.includes("billing_customer_id")) return `Baza treba nadogradnju za promo kodove i Paddle: u Supabase SQL Editoru pokreni supabase/migrations/004_promo_codes_paddle.sql. (Baza kaže: ${raw})`;
  if (/(role|plan_expires_at|scans|billing_)/.test(m) && (m.includes("column") || m.includes("schema cache")) || m.includes("'gifts'") || m.includes("public.gifts")) return `Baza treba nadogradnju za uloge, poklone i naplatu: u Supabase SQL Editoru pokreni supabase/migrations/003_roles_gifts_billing.sql. (Baza kaže: ${raw})`;
  if (m.includes("plan") && (m.includes("column") || m.includes("schema cache")) || m.includes("'sites'") || m.includes("public.sites")) return `Baza treba nadogradnju za planove i objavljene sajtove: u Supabase SQL Editoru pokreni supabase/migrations/002_plans_and_sites.sql. (Baza kaže: ${raw})`;
  if (m.includes("column") && m.includes("does not exist") || m.includes("schema cache")) return `Tabele postoje, ali nisu kao u supabase/schema.sql. Pokreni schema.sql ponovo. (Baza kaže: ${raw})`;
  if (m.includes("row-level security") || m.includes("permission denied")) return "Upisan je javni (anon/publishable) ključ. U SUPABASE_SERVICE_ROLE_KEY stavi service_role ili sb_secret_ ključ.";
  if (m.includes("invalid api key") || m.includes("jwt") || m.includes("unauthorized") || m.includes("invalid authentication")) return "SUPABASE_SERVICE_ROLE_KEY nije ispravan. Kopiraj ga ponovo iz Supabase → Project Settings → API Keys.";
  if (m.includes("fetch failed") || m.includes("enotfound") || m.includes("getaddrinfo")) return "SUPABASE_URL nije ispravan (treba da izgleda kao https://xxxx.supabase.co).";
  return "Baza je vratila grešku: " + String((err as Error)?.message ?? err).slice(0, 200);
}

/** Read-only connectivity check used by /api/health. */
export async function checkStore(): Promise<{ ok: boolean; detail: string }> {
  if (!sbClient) return { ok: false, detail: explainStoreError(null) };
  for (const table of ["users", "leads", "sites", "gifts", "promo_codes"]) {
    const { error } = await sbClient.from(table).select(table === "users" ? "id,plan,role,plan_expires_at,scans,billing_customer_id" : "*").limit(1);
    if (error) return { ok: false, detail: explainStoreError(error) };
  }
  return { ok: true, detail: "Supabase je povezan i tabele postoje." };
}
