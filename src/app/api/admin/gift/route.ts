import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { currentUser, effectivePlan, isStaff } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";

const DAY = 86_400_000;

/** Gift a membership. The recipient sees a gift popup with the sender's name on their next visit. */
export async function POST(req: Request) {
  const me = await currentUser();
  if (!isStaff(me)) return NextResponse.json({ error: "Samo administratori mogu da poklanjaju članarine." }, { status: 403 });
  const { userId, plan, days, message = "" } = await req.json().catch(() => ({}));
  if (!["pro", "ultra"].includes(plan)) return NextResponse.json({ error: "Izaberi Pro ili Ultra." }, { status: 400 });
  const d = days === null ? null : Number(days);
  if (d !== null && (!Number.isInteger(d) || d < 1 || d > 3650)) return NextResponse.json({ error: "Trajanje mora biti od 1 do 3650 dana, ili zauvek." }, { status: 400 });
  const target = userId ? await store.userById(String(userId)) : null;
  if (!target) return NextResponse.json({ error: "Korisnik nije pronađen." }, { status: 404 });

  // Extend from the current end date when the same plan is still running.
  const running = effectivePlan(target) === plan && target.planExpiresAt ? new Date(target.planExpiresAt).getTime() : 0;
  const expires = d === null ? null : new Date(Math.max(Date.now(), running) + d * DAY).toISOString();

  try {
    await store.updateUser(target.id, { plan, planExpiresAt: expires, planSource: "gift" });
    await store.addGift({
      id: randomUUID(), toUser: target.id, fromUser: me!.id, fromName: me!.name, plan, days: d,
      message: String(message).slice(0, 280), createdAt: new Date().toISOString(), seenAt: null,
    });
    return NextResponse.json({ ok: true, planExpiresAt: expires });
  } catch (e) {
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}
