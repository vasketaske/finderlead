import { NextResponse } from "next/server";
import { currentUser, isStaff } from "@/lib/auth";
import { checkStore, storeKind } from "@/lib/store";
import { isSandbox } from "@/lib/billing";

/** Setup status for the Dev panel: which payment and service settings are present. Never returns values. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (!isStaff(me)) return NextResponse.json({ error: "Samo za administratore." }, { status: 403 });
  const has = (k: string) => Boolean(process.env[k]?.trim());
  const origin = new URL(req.url).origin;
  return NextResponse.json({
    billing: {
      clientToken: has("PADDLE_CLIENT_TOKEN"), apiKey: has("PADDLE_API_KEY"),
      pricePro: has("PADDLE_PRICE_PRO"), priceUltra: has("PADDLE_PRICE_ULTRA"),
      webhookSecret: has("PADDLE_WEBHOOK_SECRET"), webhookUrl: `${origin}/api/billing/webhook`, sandbox: isSandbox(),
    },
    services: { googleMaps: has("GOOGLE_MAPS_API_KEY"), authSecret: has("AUTH_SECRET"), storage: storeKind, claude: has("ANTHROPIC_API_KEY") },
    database: await checkStore().catch((e) => ({ ok: false, detail: String(e) })),
  });
}
