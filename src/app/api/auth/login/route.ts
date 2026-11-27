import { NextResponse } from "next/server";
import { startSession, toPublic, verifyPassword } from "@/lib/auth";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  const { email = "", password = "" } = await req.json().catch(() => ({}));
  const user = await store.userByEmail(String(email).trim().toLowerCase());
  if (!user || !verifyPassword(String(password), user.salt, user.hash)) {
    return NextResponse.json({ error: "Pogrešan email ili lozinka.", field: "password" }, { status: 401 });
  }
  await startSession(user.id);
  return NextResponse.json({ user: toPublic(user) });
}
