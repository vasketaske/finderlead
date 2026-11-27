// Lemon Squeezy: hosted checkout + webhooks. No monthly fee; they take a share of each sale
// and act as merchant of record (they handle VAT/sales tax for buyers worldwide).
import type { PlanId } from "./plans";

export const checkoutUrlFor = (plan: PlanId) =>
  plan === "pro" ? process.env.LEMONSQUEEZY_CHECKOUT_PRO : plan === "ultra" ? process.env.LEMONSQUEEZY_CHECKOUT_ULTRA : undefined;

export const billingEnabled = () => Boolean(process.env.LEMONSQUEEZY_CHECKOUT_PRO || process.env.LEMONSQUEEZY_CHECKOUT_ULTRA);

/**
 * Plan for a subscription from the webhook. Uses LEMONSQUEEZY_VARIANT_PRO/_ULTRA when set,
 * otherwise the product/variant name ("FinderLead Ultra" → ultra, "FinderLead Pro" → pro).
 */
export function planForVariant(variantId: unknown, names: unknown[] = []): PlanId | null {
  const v = String(variantId ?? "");
  if (v && v === process.env.LEMONSQUEEZY_VARIANT_PRO) return "pro";
  if (v && v === process.env.LEMONSQUEEZY_VARIANT_ULTRA) return "ultra";
  const text = names.map((n) => String(n ?? "")).join(" ").toLowerCase();
  if (/\bultra\b/.test(text)) return "ultra";
  if (/\bpro\b/.test(text)) return "pro";
  return null;
}
