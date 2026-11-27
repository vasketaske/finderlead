import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { currentUser, effectivePlan } from "@/lib/auth";
import { explainStoreError, store } from "@/lib/store";
import { planOf } from "@/lib/plans";

const MAX_HTML = 900_000;
const slugify = (s: string) =>
  s.toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "sajt";

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  try { return NextResponse.json({ sites: await store.listSites(u.id) }); }
  catch (e) { return NextResponse.json({ error: explainStoreError(e) }, { status: 503 }); }
}

/** Publish (or republish) a site. Same place = same address, updated in place. */
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Prijavi se da bi objavio sajt." }, { status: 401 });
  const plan = planOf(effectivePlan(u));
  if (!plan.siteBuilder || plan.publishedSites === 0) return NextResponse.json({ error: "Objavljivanje sajtova je u Pro i Ultra planu.", upgrade: true }, { status: 403 });

  const { placeId, name, html } = await req.json().catch(() => ({}));
  if (!placeId || !name || typeof html !== "string" || !html.includes("<html")) return NextResponse.json({ error: "Nedostaje sajt za objavu." }, { status: 400 });
  if (html.length > MAX_HTML) return NextResponse.json({ error: "Sajt je prevelik za objavu." }, { status: 413 });

  try {
    const mine = await store.listSites(u.id);
    const existing = mine.find((x) => x.placeId === placeId);
    if (!existing && mine.length >= plan.publishedSites) {
      return NextResponse.json({ error: `Tvoj plan dozvoljava ${plan.publishedSites} objavljenih sajtova. Ukloni jedan ili pređi na veći plan.`, upgrade: true }, { status: 403 });
    }
    const now = new Date().toISOString();
    const slug = existing?.slug ?? `${slugify(String(name))}-${randomBytes(2).toString("hex")}`;
    await store.saveSite({ slug, userId: u.id, placeId: String(placeId), name: String(name).slice(0, 120), html, createdAt: existing?.createdAt ?? now, updatedAt: now });
    return NextResponse.json({ slug, url: `/s/${slug}` });
  } catch (e) {
    return NextResponse.json({ error: explainStoreError(e) }, { status: 503 });
  }
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Prijavi se." }, { status: 401 });
  const slug = new URL(req.url).searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "Nedostaje sajt." }, { status: 400 });
  await store.deleteSite(u.id, slug);
  return NextResponse.json({ sites: await store.listSites(u.id) });
}
