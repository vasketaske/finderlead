import { NextResponse } from "next/server";
import { currentUser, effectivePlan, isStaff, roleOf } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";
import type { AdminUser } from "@/lib/types";

const forbidden = () => NextResponse.json({ error: "Ova stranica je samo za administratore." }, { status: 403 });

export async function GET() {
  const me = await currentUser();
  if (!isStaff(me)) return forbidden();
  try {
    const [users, stats] = await Promise.all([store.listUsers(), store.stats()]);
    const out: AdminUser[] = users.map((u) => ({
      id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, plan: effectivePlan(u), role: roleOf(u),
      planExpiresAt: u.planExpiresAt ?? null, planSource: u.planSource ?? null, scans: u.scans ?? 0,
      leads: stats.leads[u.id] ?? 0, sites: stats.sites[u.id] ?? 0,
    }));
    return NextResponse.json({ users: out });
  } catch (e) {
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}

/** Change a plan directly (no gift popup) or, for Dev only, a role. */
export async function PATCH(req: Request) {
  const me = await currentUser();
  if (!isStaff(me)) return forbidden();
  const { userId, plan, role } = await req.json().catch(() => ({}));
  const target = userId ? await store.userById(String(userId)) : null;
  if (!target) return NextResponse.json({ error: "Korisnik nije pronađen." }, { status: 404 });
  if (role !== undefined) {
    if (roleOf(me) !== "dev") return NextResponse.json({ error: "Samo Dev može da menja uloge." }, { status: 403 });
    if (!["user", "admin", "dev"].includes(role)) return NextResponse.json({ error: "Nepoznata uloga." }, { status: 400 });
    if (target.id === me!.id) return NextResponse.json({ error: "Ne možeš da menjaš svoju ulogu." }, { status: 400 });
    await store.updateUser(target.id, { role });
  }
  if (plan !== undefined) {
    if (!["free", "pro", "ultra"].includes(plan)) return NextResponse.json({ error: "Nepoznat plan." }, { status: 400 });
    await store.updateUser(target.id, { plan, planExpiresAt: null, planSource: plan === "free" ? null : "manual" });
  }
  return NextResponse.json({ ok: true });
}
