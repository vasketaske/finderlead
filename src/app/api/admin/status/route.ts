import { NextResponse } from "next/server";
import { currentUser, isStaff } from "@/lib/auth";
import { checkStore, storeKind } from "@/lib/store";

/** Setup status for the Dev panel: which payment and service settings are present. Never returns values. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (!isStaff(me)) return NextResponse.json({ error: "Samo za administratore." }, { status: 403 });
  const has = (k: string) => Boolean(process.env[k]?.trim());
  const origin = new URL(req.url).origin;
  return NextResponse.json({
    billing: {
      checkoutPro: has("LEMONSQUEEZY_CHECKOUT_PRO"), checkoutUltra: has("LEMONSQUEEZY_CHECKOUT_ULTRA"),
      variantPro: has("LEMONSQUEEZY_VARIANT_PRO"), variantUltra: has("LEMONSQUEEZY_VARIANT_ULTRA"),
      webhookSecret: has("LEMONSQUEEZY_WEBHOOK_SECRET"), webhookUrl: `${origin}/api/billing/webhook`,
    },
    services: { googleMaps: has("GOOGLE_MAPS_API_KEY"), authSecret: has("AUTH_SECRET"), storage: storeKind, claude: has("ANTHROPIC_API_KEY") },
    database: await checkStore().catch((e) => ({ ok: false, detail: String(e) })),
  });
}
