import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { portalUrl } from "@/lib/billing";

/** Link to Paddle's customer portal (change card, cancel, invoices). */
export async function GET() {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  if (me.billingCustomerId) {
    const url = await portalUrl(me.billingCustomerId, me.billingSubscriptionId).catch(() => null);
    if (url) return NextResponse.json({ url });
  }
  if (me.billingPortalUrl) return NextResponse.json({ url: me.billingPortalUrl });
  return NextResponse.json({ error: "Nema aktivne pretplate." }, { status: 404 });
}
