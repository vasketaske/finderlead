// Seller details shown on the legal pages. Set these in Vercel so the pages name the real seller.
export const LEGAL = {
  /** Your full name (sole trader) or registered company name. */
  seller: process.env.NEXT_PUBLIC_LEGAL_NAME?.trim() || "FinderLead",
  country: process.env.NEXT_PUBLIC_LEGAL_COUNTRY?.trim() || "Serbia",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "",
  updated: "27 November 2026",
};
