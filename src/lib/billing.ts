// Lemon Squeezy: hosted checkout + webhooks. No monthly fee; they take a share of each sale
// and act as merchant of record (they handle VAT/sales tax for buyers worldwide).
import type { PlanId } from "./plans";

export const checkoutUrlFor = (plan: PlanId) =>
  plan === "pro" ? process.env.LEMONSQUEEZY_CHECKOUT_PRO : plan === "ultra" ? process.env.LEMONSQUEEZY_CHECKOUT_ULTRA : undefined;

export const billingEnabled = () => Boolean(process.env.LEMONSQUEEZY_CHECKOUT_PRO || process.env.LEMONSQUEEZY_CHECKOUT_ULTRA);

/** Variant id (from the webhook) → plan. */
export function planForVariant(variantId: unknown): PlanId | null {
  const v = String(variantId ?? "");
  if (v && v === process.env.LEMONSQUEEZY_VARIANT_PRO) return "pro";
  if (v && v === process.env.LEMONSQUEEZY_VARIANT_ULTRA) return "ultra";
  return null;
}
