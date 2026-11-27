import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy – FinderLead" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>This policy explains what personal data FinderLead, operated by {LEGAL.seller}, {LEGAL.country}, collects and how it is used. We act as the data controller for account data.</p>

      <h2>1. Data we collect</h2>
      <ul>
        <li><b>Account data:</b> your name, email address and a securely hashed password (we never store your password in plain text).</li>
        <li><b>Usage data:</b> the leads you save, their statuses and notes, the websites you edit or publish, your plan and the number of scans you run.</li>
        <li><b>Payment data:</b> payments are handled by Paddle.com as Merchant of Record. We do not receive or store your card details; Paddle shares with us your customer and subscription ID and subscription status.</li>
        <li><b>Technical data:</b> a session cookie that keeps you signed in, and your theme and language preference stored in your browser.</li>
      </ul>

      <h2>2. Business data from Google Maps</h2>
      <p>Search results (business names, addresses, phone numbers, ratings and reviews) are public listings retrieved from the Google Maps Platform when you search. We store them only when you save a lead to your account.</p>

      <h2>3. Why we use your data</h2>
      <ul>
        <li>to provide the Service and your account (performance of a contract);</li>
        <li>to manage your subscription and plan limits (performance of a contract);</li>
        <li>to keep the Service secure and prevent abuse (legitimate interest);</li>
        <li>to answer your messages and send essential service notices (legitimate interest).</li>
      </ul>
      <p>We do not sell your personal data and do not use it for advertising.</p>

      <h2>4. Service providers</h2>
      <p>We use these processors to run the Service: Vercel (hosting), Supabase (database), Google Maps Platform (business search) and Paddle (payments and invoicing). They process data only on our instructions or, for Paddle, as an independent controller for payments. Some providers may process data outside your country under appropriate safeguards such as standard contractual clauses.</p>

      <h2>5. Cookies</h2>
      <p>We use one strictly necessary cookie to keep you signed in. We do not use advertising or tracking cookies. The Paddle checkout may set its own cookies when you start a payment.</p>

      <h2>6. Retention</h2>
      <p>We keep your account data while your account is active. When you ask us to delete your account, we delete your account, saved leads and published sites within 30 days, except records we must keep for legal or tax reasons.</p>

      <h2>7. Your rights</h2>
      <p>Depending on where you live (for example under the GDPR or the Serbian Law on Personal Data Protection), you can ask to access, correct, export or delete your data, object to or restrict processing, and complain to your data protection authority. To exercise these rights, contact us at <Contact />.</p>

      <h2>8. Changes</h2>
      <p>We will post any changes to this policy on this page and update the date above.</p>
    </LegalPage>
  );
}
