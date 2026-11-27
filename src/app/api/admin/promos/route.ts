import { NextResponse } from "next/server";
import { currentUser, isStaff } from "@/lib/auth";
import { explainStoreError, normCode, store } from "@/lib/store";

async function staff() {
  const me = await currentUser();
  return isStaff(me) ? me : null;
}
const deny = () => NextResponse.json({ error: "Samo za administratore." }, { status: 403 });

export async function GET() {
  if (!(await staff())) return deny();
  try { return NextResponse.json({ promos: await store.listPromos() }); }
  catch (e) { return NextResponse.json({ error: explainStoreError(e), promos: [] }, { status: 503 }); }
}

/** Create a code: { code, plan, days, maxUses?, expiresAt?, note? } */
export async function POST(req: Request) {
  const me = await staff();
  if (!me) return deny();
  const b = await req.json().catch(() => ({}));
  const code = normCode(String(b.code ?? ""));
  if (code.length < 3 || code.length > 32) return NextResponse.json({ error: "Kod mora imati 3 do 32 znaka (slova, brojevi, - i _)." }, { status: 400 });
  if (!["pro", "ultra"].includes(b.plan)) return NextResponse.json({ error: "Izaberi Pro ili Ultra." }, { status: 400 });
  const days = Number(b.days);
  if (!Number.isInteger(days) || days < 1 || days > 365) return NextResponse.json({ error: "Trajanje mora biti od 1 do 365 dana." }, { status: 400 });
  const maxUses = b.maxUses === null || b.maxUses === "" || b.maxUses === undefined ? null : Number(b.maxUses);
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) return NextResponse.json({ error: "Broj korišćenja mora biti ceo broj veći od 0, ili prazno za neograničeno." }, { status: 400 });
  const expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;
  if (expiresAt && isNaN(expiresAt.getTime())) return NextResponse.json({ error: "Neispravan datum isteka." }, { status: 400 });
  try {
    const ok = await store.createPromo({ code, plan: b.plan, days, maxUses, uses: 0, expiresAt: expiresAt?.toISOString() ?? null, active: true, note: String(b.note ?? "").slice(0, 120), createdBy: me.id, createdAt: new Date().toISOString() });
    if (!ok) return NextResponse.json({ error: "Kod sa tim imenom već postoji." }, { status: 409 });
    return NextResponse.json({ ok: true, code });
  } catch (e) { return NextResponse.json({ error: explainStoreError(e) }, { status: 503 }); }
}

/** { code, active } turns a code on or off. */
export async function PATCH(req: Request) {
  if (!(await staff())) return deny();
  const { code, active } = await req.json().catch(() => ({}));
  try { await store.setPromoActive(normCode(String(code ?? "")), Boolean(active)); return NextResponse.json({ ok: true }); }
  catch (e) { return NextResponse.json({ error: explainStoreError(e) }, { status: 503 }); }
}

export async function DELETE(req: Request) {
  if (!(await staff())) return deny();
  const code = normCode(new URL(req.url).searchParams.get("code") ?? "");
  try { await store.deletePromo(code); return NextResponse.json({ ok: true }); }
  catch (e) { return NextResponse.json({ error: explainStoreError(e) }, { status: 503 }); }
}
