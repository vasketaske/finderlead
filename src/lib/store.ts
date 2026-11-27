// Storage for users and saved leads.
// - With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set (e.g. on Vercel): Supabase Postgres (see supabase/schema.sql).
// - Otherwise: a local JSON file in ./data (fine for local use or one server with a persistent disk).
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LeadStatus, PublishedSite, SavedLead } from "./types";

export type UserRecord = { id: string; name: string; email: string; salt: string; hash: string; createdAt: string; plan?: string };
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
}

/* ---------- JSON file ---------- */
type FileDB = { users: UserRecord[]; leads: Record<string, SavedLead[]>; sites?: SiteRecord[] };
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
};

/* ---------- Supabase ---------- */
type UserRow = { id: string; name: string; email: string; salt: string; hash: string; created_at: string; plan?: string };
type SiteRow = { slug: string; user_id: string; place_id: string; name: string; html: string; created_at: string; updated_at: string };
const toSite = (r: SiteRow): SiteRecord => ({ slug: r.slug, userId: r.user_id, placeId: r.place_id, name: r.name, html: r.html, createdAt: r.created_at, updatedAt: r.updated_at });
type LeadRow = { id: string; data: SavedLead; status: LeadStatus; note: string; saved_at: string };
const toUser = (r: UserRow | null): UserRecord | null => r && ({ id: r.id, name: r.name, email: r.email, salt: r.salt, hash: r.hash, createdAt: r.created_at, plan: r.plan });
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
  for (const table of ["users", "leads", "sites"]) {
    const { error } = await sbClient.from(table).select(table === "users" ? "id,plan" : "*").limit(1);
    if (error) return { ok: false, detail: explainStoreError(error) };
  }
  return { ok: true, detail: "Supabase je povezan i tabele postoje." };
}
