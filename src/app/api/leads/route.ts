import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { store } from "@/lib/store";
import { LEAD_STATUSES, type SavedLead } from "@/lib/types";

const unauthorized = () => NextResponse.json({ error: "Prijavi se da bi video sačuvane lidove." }, { status: 401 });

export async function GET() {
  const u = await currentUser();
  if (!u) return unauthorized();
  return NextResponse.json({ leads: await store.listLeads(u.id) });
}

/** Save a business as a lead (idempotent). */
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return unauthorized();
  const { business } = await req.json();
  if (!business?.id || !business?.name) return NextResponse.json({ error: "Nedostaju podaci o biznisu." }, { status: 400 });
  const { id, name, category, address, phone, rating, reviewCount, mapsUrl, lat, lng, priceLevel } = business;
  const lead: SavedLead = { id, name, category, address, phone, rating, reviewCount, mapsUrl, lat, lng, priceLevel, status: "new", note: "", savedAt: new Date().toISOString() };
  await store.addLead(u.id, lead);
  return NextResponse.json({ leads: await store.listLeads(u.id) });
}

/** Update status / note. */
export async function PATCH(req: Request) {
  const u = await currentUser();
  if (!u) return unauthorized();
  const { id, status, note } = await req.json();
  if (status && !LEAD_STATUSES.some((s) => s.id === status)) return NextResponse.json({ error: "Nepoznat status." }, { status: 400 });
  await store.updateLead(u.id, String(id), { ...(status ? { status } : {}), ...(typeof note === "string" ? { note: note.slice(0, 500) } : {}) });
  return NextResponse.json({ leads: await store.listLeads(u.id) });
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (!u) return unauthorized();
  await store.deleteLead(u.id, String(new URL(req.url).searchParams.get("id")));
  return NextResponse.json({ leads: await store.listLeads(u.id) });
}
