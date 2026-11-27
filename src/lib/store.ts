// Storage for users and saved leads.
// - With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set (e.g. on Vercel): Supabase Postgres (see supabase/schema.sql).
// - Otherwise: a local JSON file in ./data (fine for local use or one server with a persistent disk).
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LeadStatus, SavedLead } from "./types";

export type UserRecord = { id: string; name: string; email: string; salt: string; hash: string; createdAt: string };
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
}

/* ---------- JSON file ---------- */
type FileDB = { users: UserRecord[]; leads: Record<string, SavedLead[]> };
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
};

/* ---------- Supabase ---------- */
type UserRow = { id: string; name: string; email: string; salt: string; hash: string; created_at: string };
type LeadRow = { id: string; data: SavedLead; status: LeadStatus; note: string; saved_at: string };
const toUser = (r: UserRow | null): UserRecord | null => r && ({ id: r.id, name: r.name, email: r.email, salt: r.salt, hash: r.hash, createdAt: r.created_at });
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
  };
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const store: Store = url && key
  ? supabaseStore(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }))
  : fileStore;
