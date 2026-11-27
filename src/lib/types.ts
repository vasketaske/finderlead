export type Review = {
  author: string;
  rating: number;
  text: string;
  time: string;
};

export type Business = {
  id: string;
  name: string;
  category: string;
  address: string;
  phone?: string;
  rating?: number;
  reviewCount?: number;
  mapsUrl?: string;
  lat?: number;
  lng?: number;
  priceLevel?: string;
  openNow?: boolean;
  /** Set on results hidden by the plan limit: only category and rating are sent. */
  locked?: boolean;
};

export type BusinessDetails = Business & {
  hours?: string[];
  summary?: string;
  reviews: Review[];
  photos: string[];
  types?: string[];
  amenities?: string[];
};

export type SearchResponse = {
  mode: "live" | "demo";
  scanned: number;
  results: Business[];
  /** How many results are hidden by the plan limit (sent as locked teasers). */
  lockedCount: number;
  plan: "free" | "pro" | "ultra";
  error?: string;
};

/** 0-100: how good a lead is. More reviews + higher rating + no site = hotter lead. */
export function leadScore(b: Business): number {
  const r = b.rating ?? 0;
  const n = b.reviewCount ?? 0;
  const volume = Math.min(1, Math.log10(n + 1) / 2.5); // ~300 reviews = max
  const quality = r / 5;
  const phone = b.phone ? 1 : 0.7;
  return Math.round((volume * 0.55 + quality * 0.45) * phone * 100);
}

export type PublicUser = { id: string; name: string; email: string; createdAt: string; plan: "free" | "pro" | "ultra" };

export type PublishedSite = { slug: string; placeId: string; name: string; createdAt: string; updatedAt: string };

export const LEAD_STATUSES = [
  { id: "new", label: "Novo" },
  { id: "contacted", label: "Kontaktiran" },
  { id: "offer", label: "Ponuda poslata" },
  { id: "won", label: "Klijent" },
  { id: "lost", label: "Nije zainteresovan" },
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number]["id"];

export type SavedLead = Business & { status: LeadStatus; note: string; savedAt: string };
