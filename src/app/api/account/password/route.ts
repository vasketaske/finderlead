import { NextResponse } from "next/server";
import { currentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";

export async function POST(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  const { current = "", next = "" } = await req.json().catch(() => ({}));
  if (!verifyPassword(String(current), me.salt, me.hash)) return NextResponse.json({ error: "Trenutna lozinka nije tačna.", field: "current" }, { status: 400 });
  if (String(next).length < 8) return NextResponse.json({ error: "Nova lozinka mora imati bar 8 znakova.", field: "next" }, { status: 400 });
  if (String(next) === String(current)) return NextResponse.json({ error: "Nova lozinka mora biti drugačija od stare.", field: "next" }, { status: 400 });
  try {
    await store.updateUser(me.id, hashPassword(String(next)));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}
