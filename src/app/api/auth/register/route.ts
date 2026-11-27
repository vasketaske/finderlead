import { NextResponse } from "next/server";
import { EMAIL_RE, hashPassword, newId, startSession, toPublic } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";

export async function POST(req: Request) {
  const { name = "", email = "", password = "" } = await req.json().catch(() => ({}));
  const e = String(email).trim().toLowerCase();
  if (String(name).trim().length < 2) return NextResponse.json({ error: "Upiši ime (bar 2 slova).", field: "name" }, { status: 400 });
  if (!EMAIL_RE.test(e)) return NextResponse.json({ error: "Email adresa nije ispravna.", field: "email" }, { status: 400 });
  if (String(password).length < 8) return NextResponse.json({ error: "Lozinka mora imati bar 8 znakova.", field: "password" }, { status: 400 });

  const user = { id: newId(), name: String(name).trim(), email: e, ...hashPassword(String(password)), createdAt: new Date().toISOString() };
  try {
    if (!(await store.createUser(user))) return NextResponse.json({ error: "Nalog sa ovim emailom već postoji. Prijavi se.", field: "email" }, { status: 409 });
  } catch (err) {
    console.error("register failed", err);
    return NextResponse.json({ error: `Nalog ne može da se napravi. ${explainStoreError(err)}` }, { status: 503 });
  }
  await startSession(user.id);
  return NextResponse.json({ user: toPublic(user) });
}
