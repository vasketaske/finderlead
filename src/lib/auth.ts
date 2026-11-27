import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { store, type UserRecord } from "./store";
import type { PublicUser } from "./types";

const COOKIE = "gf_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const SECRET = process.env.AUTH_SECRET || "dev-only-secret-change-me";
if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") console.warn("AUTH_SECRET nije podešen: sesije koriste razvojni ključ. Postavi AUTH_SECRET.");

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(password, salt, 64).toString("hex") };
}

export function verifyPassword(password: string, salt: string, hash: string) {
  const a = scryptSync(password, salt, 64);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("base64url");

export async function startSession(userId: string) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<UserRecord | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const sig = Buffer.from(raw.slice(i + 1));
  const expected = Buffer.from(sign(payload));
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return null;
  const [id, exp] = payload.split(".");
  if (Number(exp) < Date.now() / 1000) return null;
  try { return await store.userById(id); } catch { return null; }
}

/** The owner's accounts (ADMIN_EMAILS, comma separated) always get Ultra. */
export function effectivePlan(u: Pick<UserRecord, "email" | "plan"> | null): PublicUser["plan"] {
  if (!u) return "free";
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (admins.includes(u.email.toLowerCase())) return "ultra";
  return u.plan === "pro" || u.plan === "ultra" ? u.plan : "free";
}

export const toPublic = (u: UserRecord): PublicUser => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, plan: effectivePlan(u) });
export const newId = () => randomUUID();
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
