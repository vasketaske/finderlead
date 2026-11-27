import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";

/** Link to the Lemon Squeezy customer portal (change card, cancel, invoices). */
export async function GET() {
  const me = await currentUser();
  if (!me?.billingPortalUrl) return NextResponse.json({ error: "Nema aktivne pretplate." }, { status: 404 });
  return NextResponse.json({ url: me.billingPortalUrl });
}
