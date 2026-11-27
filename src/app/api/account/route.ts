import { NextResponse } from "next/server";
import { currentUser, toPublic } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";

/** Change the display name. */
export async function PATCH(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  const n = String(name ?? "").trim().replace(/\s+/g, " ");
  if (n.length < 2 || n.length > 60) return NextResponse.json({ error: "Ime mora imati od 2 do 60 znakova.", field: "name" }, { status: 400 });
  try {
    await store.updateUser(me.id, { name: n });
    return NextResponse.json({ user: toPublic({ ...me, name: n }) });
  } catch (e) {
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}
