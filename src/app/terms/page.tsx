import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service – FinderLead" };

export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>These Terms govern your use of FinderLead (the &quot;Service&quot;), operated by {LEGAL.seller}, {LEGAL.country} (&quot;we&quot;, &quot;us&quot;). By creating an account or using the Service you agree to these Terms.</p>

      <h2>1. The Service</h2>
      <p>FinderLead is a web application for web designers and agencies. It searches Google Maps for local businesses in a chosen city and category, shows businesses that do not list a website, and lets you generate, edit, download and publish demo websites and AI prompts for those businesses. Business data comes from the Google Maps Platform at the time of the search; we do not guarantee that it is complete or accurate.</p>

      <h2>2. Accounts</h2>
      <p>You must provide a valid email address and keep your password secure. You are responsible for all activity under your account. You must be at least 18 years old and use the Service for business purposes.</p>

      <h2>3. Plans, payments and renewal</h2>
      <p>The Service offers a free plan and paid monthly subscriptions as described on our <Link href="/pricing">Pricing</Link> page. Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries related to payments and handles returns.</p>
      <p>Paid plans renew automatically each month until cancelled. You can cancel at any time from your account settings or the Paddle customer portal; your plan stays active until the end of the current billing period. Prices may change with at least 30 days&apos; notice before your next renewal.</p>
      <p>Free trials granted through promo codes give temporary access to a paid plan, require no payment details and end automatically.</p>

      <h2>4. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>contact businesses found through the Service in a way that breaks anti-spam, privacy or consumer-protection laws that apply to you;</li>
        <li>resell, scrape or bulk-export Google Maps data in breach of the Google Maps Platform Terms;</li>
        <li>publish websites that are unlawful, misleading, infringe third-party rights or impersonate a business without its consent;</li>
        <li>attempt to bypass plan limits, attack, overload or reverse-engineer the Service.</li>
      </ul>

      <h2>5. Your content and published sites</h2>
      <p>You are responsible for the content of websites you edit or publish with the Service. Demo websites are intended for presenting an offer to the business concerned. We may remove published sites that break these Terms or receive a valid complaint.</p>

      <h2>6. Intellectual property</h2>
      <p>The Service, its software and branding belong to us. You may use the websites and HTML you generate for your own and your clients&apos; projects. Business names, photos and reviews belong to their respective owners.</p>

      <h2>7. Availability and changes</h2>
      <p>We work to keep the Service available but do not guarantee uninterrupted operation. We may add, change or remove features. Features marked &quot;coming soon&quot; are not part of any plan until they are released.</p>

      <h2>8. Disclaimer and limitation of liability</h2>
      <p>The Service is provided &quot;as is&quot;. To the extent permitted by law, we are not liable for indirect or consequential losses, lost profits or lost business, and our total liability is limited to the amount you paid us in the 12 months before the claim. Nothing in these Terms limits liability that cannot be limited by law.</p>

      <h2>9. Termination</h2>
      <p>You may delete your account at any time by contacting us. We may suspend or close accounts that break these Terms. Sections 5, 6 and 8 survive termination.</p>

      <h2>10. Governing law</h2>
      <p>These Terms are governed by the laws of {LEGAL.country}, without prejudice to mandatory consumer protection rules of your country of residence.</p>

      <h2>11. Contact</h2>
      <p>Questions about these Terms: <Contact />.</p>
    </LegalPage>
  );
}
