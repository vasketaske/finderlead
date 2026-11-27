import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Refund Policy – FinderLead" };

export default function Refund() {
  return (
    <LegalPage title="Refund and Cancellation Policy">
      <h2>14-day money-back guarantee</h2>
      <p>If you are not satisfied with a paid plan, you can request a full refund within 14 days of your first payment for that subscription. No questions asked.</p>

      <h2>Renewals</h2>
      <p>Monthly renewals can be refunded if you request it within 14 days of the renewal charge and have not used the paid features since that renewal. Partial months are otherwise not refunded.</p>

      <h2>How to request a refund</h2>
      <p>Payments are processed by Paddle.com, our Merchant of Record. To request a refund, either:</p>
      <ul>
        <li>email us at <Contact /> with the email address of your FinderLead account, or</li>
        <li>contact Paddle directly through the link in your payment receipt or at <a href="https://paddle.net" rel="noopener">paddle.net</a>.</li>
      </ul>
      <p>Approved refunds are returned to the original payment method, usually within 5–10 business days.</p>

      <h2>Cancellation</h2>
      <p>You can cancel your subscription at any time in FinderLead under Settings → Plan → &quot;Invoices and cancellation&quot;, or through the Paddle customer portal. After cancelling, your plan stays active until the end of the period you already paid for and is not renewed. Your account then moves to the Free plan; your saved leads are kept.</p>

      <h2>Free trials and promo codes</h2>
      <p>Free trials from promo codes require no payment and end automatically, so there is nothing to cancel or refund.</p>

      <p className="!mt-10">See also our <Link href="/terms">Terms of Service</Link> and <Link href="/pricing">Pricing</Link>.</p>
    </LegalPage>
  );
}
