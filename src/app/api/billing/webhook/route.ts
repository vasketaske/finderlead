import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { planForPrice, verifyPaddleSignature } from "@/lib/billing";

/**
 * Paddle webhook (subscription.* events). Verifies Paddle-Signature, then keeps users.plan in sync
 * with the subscription. The user is identified by custom_data.user_id, set when checkout opens.
 */
export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "Webhook secret nije podešen." }, { status: 501 });
  const raw = await req.text();
  if (!verifyPaddleSignature(raw, req.headers.get("paddle-signature"), secret)) return NextResponse.json({ error: "Neispravan potpis." }, { status: 401 });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const body: any = JSON.parse(raw);
  const event: string = body?.event_type ?? "";
  const d: any = body?.data ?? {};
  const userId: string | undefined = d?.custom_data?.user_id;
  if (!event.startsWith("subscription.") || !userId) return NextResponse.json({ ok: true, ignored: event });

  const user = await store.userById(String(userId));
  if (!user) return NextResponse.json({ ok: true, ignored: "unknown user" });

  const item: any = d.items?.[0] ?? {};
  const plan = planForPrice(item.price?.id, [item.price?.name, item.price?.description, item.product?.name]);
  const status: string = d.status ?? "";
  const ids = { billingSubscriptionId: String(d.id ?? ""), billingCustomerId: d.customer_id ? String(d.customer_id) : null };

  if (status === "canceled" || status === "paused") {
    // Paddle sends this once the paid period is over.
    await store.updateUser(user.id, { plan: "free", planExpiresAt: null, planSource: null, ...ids });
  } else if (plan) {
    // A scheduled cancel keeps access until the end of the paid period; otherwise it renews.
    const cancelAt = d.scheduled_change?.action === "cancel" ? (d.scheduled_change.effective_at ?? d.current_billing_period?.ends_at ?? null) : null;
    await store.updateUser(user.id, { plan, planExpiresAt: cancelAt, planSource: "billing", ...ids });
  }
  return NextResponse.json({ ok: true });
}
