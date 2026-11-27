import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { store } from "@/lib/store";
import { planForVariant } from "@/lib/billing";

/**
 * Lemon Squeezy webhook. Verifies the X-Signature HMAC, then keeps users.plan in sync with the
 * subscription. The user is identified by checkout[custom][user_id], set by /api/billing/checkout.
 */
export async function POST(req: Request) {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret nije podešen." }, { status: 501 });
  const raw = await req.text();
  const sig = Buffer.from(req.headers.get("x-signature") ?? "", "hex");
  const expected = createHmac("sha256", secret).update(raw).digest();
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return NextResponse.json({ error: "Neispravan potpis." }, { status: 401 });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const body: any = JSON.parse(raw);
  const event: string = body?.meta?.event_name ?? "";
  const userId: string | undefined = body?.meta?.custom_data?.user_id;
  const a: any = body?.data?.attributes ?? {};
  if (!event.startsWith("subscription_") || !userId) return NextResponse.json({ ok: true, ignored: event });

  const user = await store.userById(userId);
  if (!user) return NextResponse.json({ ok: true, ignored: "unknown user" });

  const plan = planForVariant(a.variant_id, [a.variant_name, a.product_name]);
  const portal: string | null = a.urls?.customer_portal ?? null;
  const status: string = a.status ?? "";

  if (event === "subscription_expired" || status === "expired" || status === "unpaid") {
    await store.updateUser(user.id, { plan: "free", planExpiresAt: null, planSource: null, billingPortalUrl: portal });
  } else if (plan) {
    // "cancelled" keeps access until ends_at; active/on_trial/past_due keep it open-ended.
    const ends = status === "cancelled" ? (a.ends_at ?? null) : null;
    await store.updateUser(user.id, { plan, planExpiresAt: ends, planSource: "billing", billingSubscriptionId: String(body?.data?.id ?? ""), billingPortalUrl: portal });
  }
  return NextResponse.json({ ok: true });
}
