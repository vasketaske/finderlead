import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { currentUser, effectivePlan } from "@/lib/auth";
import { explainStoreError, normCode, PromoError, store } from "@/lib/store";

const DAY = 86_400_000;
const REASON: Record<PromoError["reason"], string> = {
  invalid: "Ovaj promo kod ne postoji ili više ne važi.",
  expired: "Ovaj promo kod je istekao.",
  used_up: "Ovaj promo kod je već iskorišćen do kraja.",
  already_used: "Već si iskoristio ovaj promo kod.",
};

/** Redeem a promo code: gives the code's plan for its number of days (a free trial, no card needed). */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se da bi iskoristio promo kod." }, { status: 401 });
  const { code } = await req.json().catch(() => ({}));
  const c = normCode(String(code ?? ""));
  if (c.length < 3) return NextResponse.json({ error: "Upiši promo kod." }, { status: 400 });

  // A trial must not cut short something better that is already running.
  const now = effectivePlan(me);
  if (now === "ultra") return NextResponse.json({ error: "Već imaš Ultra, promo kod ti ne treba." }, { status: 409 });
  if (now !== "free" && (me.planSource === "billing" || !me.planExpiresAt)) return NextResponse.json({ error: "Promo kod je za naloge bez aktivne pretplate." }, { status: 409 });

  try {
    const p = await store.redeemPromo(c, me.id);
    const expires = new Date(Date.now() + p.days * DAY).toISOString();
    await store.updateUser(me.id, { plan: p.plan, planExpiresAt: expires, planSource: "promo" });
    // Shows the gift popup with confetti on the client.
    await store.addGift({ id: randomUUID(), toUser: me.id, fromUser: null, fromName: "FinderLead", plan: p.plan, days: p.days, message: `Promo kod ${p.code}`, createdAt: new Date().toISOString(), seenAt: null });
    return NextResponse.json({ ok: true, plan: p.plan, days: p.days, planExpiresAt: expires });
  } catch (e) {
    if (e instanceof PromoError) return NextResponse.json({ error: REASON[e.reason] }, { status: 400 });
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}
