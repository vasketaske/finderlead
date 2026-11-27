import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { store } from "@/lib/store";
import type { Gift } from "@/lib/types";

export async function GET() {
  const me = await currentUser();
  if (!me) return NextResponse.json({ gifts: [] });
  const gifts = await store.listGifts(me.id).catch(() => []);
  const out: Gift[] = gifts.map((g) => ({ id: g.id, fromName: g.fromName, plan: g.plan as Gift["plan"], days: g.days, message: g.message, createdAt: g.createdAt, seenAt: g.seenAt }));
  return NextResponse.json({ gifts: out });
}

/** Mark a gift as opened. */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  if (id) await store.markGiftSeen(me.id, String(id));
  return NextResponse.json({ ok: true });
}
