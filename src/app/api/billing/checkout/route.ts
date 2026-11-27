import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { billingEnabled, clientToken, isSandbox, priceFor } from "@/lib/billing";

/** Everything the browser needs to open Paddle's overlay checkout for the signed-in account. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se da bi kupio plan." }, { status: 401 });
  const plan = new URL(req.url).searchParams.get("plan");
  if (plan !== "pro" && plan !== "ultra") return NextResponse.json({ error: "Izaberi Pro ili Ultra." }, { status: 400 });
  const priceId = priceFor(plan);
  const token = clientToken();
  if (!priceId || !token) return NextResponse.json({ error: "Online plaćanje još nije uključeno.", enabled: billingEnabled() }, { status: 501 });
  return NextResponse.json({ paddle: { token, sandbox: isSandbox(), priceId, email: me.email, userId: me.id } });
}
