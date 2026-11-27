import { NextResponse } from "next/server";
import { checkStore, storeKind } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Setup check: says which settings are present and whether the database answers. Never returns secret values. */
export async function GET() {
  const has = (k: string) => Boolean(process.env[k]?.trim());
  const db = await checkStore().catch((e) => ({ ok: false, detail: String(e) }));
  const google = has("GOOGLE_MAPS_API_KEY");
  const auth = has("AUTH_SECRET");
  const body = {
    ok: db.ok && google && auth,
    google_maps_key: google ? "postavljen" : "NEDOSTAJE: dodaj GOOGLE_MAPS_API_KEY (bez njega radi samo demo)",
    auth_secret: auth ? "postavljen" : "NEDOSTAJE: dodaj AUTH_SECRET",
    supabase_url: has("SUPABASE_URL") ? "postavljen" : "NEDOSTAJE",
    supabase_key: has("SUPABASE_SERVICE_ROLE_KEY") ? "postavljen" : "NEDOSTAJE",
    storage: storeKind,
    database: db.detail,
    claude_ai: has("ANTHROPIC_API_KEY") ? "postavljen" : "nije postavljen (opciono)",
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
