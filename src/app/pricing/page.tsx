import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Pricing – FinderLead", description: "FinderLead plans: Free, Pro $24.99/month and Ultra $64.99/month." };

const PLANS = [
  { name: "Free", price: "$0", note: "forever", features: ["Full Google Maps scan", "3 unlocked leads per scan", "AI prompt for your own AI tool", "Save leads"] },
  { name: "Pro", price: "$24.99", note: "per month", features: ["Unlimited lead search", "CSV export of saved leads", "Visual website editor and HTML download", "Up to 25 published demo websites", "Lead statuses and notes", "Priority support"] },
  { name: "Ultra", price: "$64.99", note: "per month", features: ["Everything in Pro", "Unlimited lead search and CSV export", "Up to 100 published demo websites", "Dedicated account manager"] },
];

export default function Pricing() {
  return (
    <LegalPage wide title="Pricing" intro="Simple monthly plans. Prices are in USD; applicable VAT or sales tax is calculated at checkout. Cancel anytime.">
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <section key={p.name} className="flex flex-col rounded-3xl border border-border bg-card p-7 shadow-soft">
            <h2 className="!mt-0 font-display text-xl font-bold">{p.name}</h2>
            <p className="mt-3"><span className="font-display text-4xl font-extrabold text-fg">{p.price}</span> <span className="text-muted-fg">{p.note}</span></p>
            <ul className="mt-5 flex-1">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <Link href="/#cene" className="btn-primary mt-6 inline-flex h-11 items-center justify-center rounded-xl font-semibold">{p.name === "Free" ? "Start free" : `Get ${p.name}`}</Link>
          </section>
        ))}
      </div>
      <p className="mt-10">Subscriptions renew automatically every month until cancelled. You can cancel at any time from your account settings; access continues until the end of the paid period. See our <Link href="/refund">Refund Policy</Link> and <Link href="/terms">Terms of Service</Link>.</p>
      <p>Payments are processed by Paddle.com, our Merchant of Record, which handles billing, invoices and tax.</p>
    </LegalPage>
  );
}
