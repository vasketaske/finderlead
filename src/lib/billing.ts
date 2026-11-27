// Paddle Billing: overlay checkout (Paddle.js) + webhooks. Paddle is the merchant of record:
// it charges the buyer, handles VAT/sales tax worldwide and pays out to the seller (Serbia is supported).
// Sandbox vs live is read from the keys themselves (test_… client token, pdl_sdbx_… API key).
import { createHmac, timingSafeEqual } from "crypto";
import type { PlanId } from "./plans";

const env = (k: string) => process.env[k]?.trim() || undefined;

export const priceFor = (plan: PlanId) => (plan === "pro" ? env("PADDLE_PRICE_PRO") : plan === "ultra" ? env("PADDLE_PRICE_ULTRA") : undefined);
export const clientToken = () => env("PADDLE_CLIENT_TOKEN");
export const isSandbox = () => Boolean(clientToken()?.startsWith("test_") || env("PADDLE_API_KEY")?.includes("_sdbx_"));
export const billingEnabled = () => Boolean(clientToken() && (priceFor("pro") || priceFor("ultra")));
const apiBase = () => (isSandbox() ? "https://sandbox-api.paddle.com" : "https://api.paddle.com");

/** Plan for a subscription: by price id (PADDLE_PRICE_PRO/_ULTRA), else by the price/product name. */
export function planForPrice(priceId: unknown, names: unknown[] = []): PlanId | null {
  const v = String(priceId ?? "");
  if (v && v === env("PADDLE_PRICE_PRO")) return "pro";
  if (v && v === env("PADDLE_PRICE_ULTRA")) return "ultra";
  const text = names.map((n) => String(n ?? "")).join(" ").toLowerCase();
  if (/\bultra\b/.test(text)) return "ultra";
  if (/\bpro\b/.test(text)) return "pro";
  return null;
}

/** Checks the Paddle-Signature header ("ts=…;h1=…"): HMAC-SHA256 of "ts:body", at most 5 minutes old. */
export function verifyPaddleSignature(raw: string, header: string | null, secret: string): boolean {
  const parts = Object.fromEntries((header ?? "").split(";").map((p) => p.split("=") as [string, string]));
  const ts = Number(parts.ts);
  if (!ts || !parts.h1 || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${parts.ts}:${raw}`).digest();
  const got = Buffer.from(parts.h1, "hex");
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** One-off link to Paddle's customer portal (card, invoices, cancel). Needs PADDLE_API_KEY. */
export async function portalUrl(customerId: string, subscriptionId?: string | null): Promise<string | null> {
  const key = env("PADDLE_API_KEY");
  if (!key) return null;
  const r = await fetch(`${apiBase()}/customers/${encodeURIComponent(customerId)}/portal-sessions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(subscriptionId ? { subscription_ids: [subscriptionId] } : {}),
  });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  return j?.data?.urls?.general?.overview ?? null;
}
