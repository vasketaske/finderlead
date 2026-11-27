import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { billingEnabled, checkoutUrlFor } from "@/lib/billing";

/** Returns a Lemon Squeezy checkout link tied to the signed-in account. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se da bi kupio plan." }, { status: 401 });
  const plan = new URL(req.url).searchParams.get("plan");
  if (plan !== "pro" && plan !== "ultra") return NextResponse.json({ error: "Izaberi Pro ili Ultra." }, { status: 400 });
  const base = checkoutUrlFor(plan);
  if (!base) return NextResponse.json({ error: "Online plaćanje još nije uključeno.", enabled: billingEnabled() }, { status: 501 });
  const url = new URL(base);
  url.searchParams.set("checkout[custom][user_id]", me.id);
  url.searchParams.set("checkout[email]", me.email);
  url.searchParams.set("checkout[name]", me.name);
  return NextResponse.json({ url: url.toString() });
}
