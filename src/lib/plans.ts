export type PlanId = "free" | "pro" | "ultra";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  /** How many leads of one scan are shown unblurred. Infinity = all. */
  leadsPerScan: number;
  /** Can open the site builder/editor and download HTML. */
  siteBuilder: boolean;
  /** How many sites can be published at once. */
  publishedSites: number;
  tagline: string;
  /** Heading above the feature list, e.g. "Sve iz Pro plana, plus". */
  includes: string;
  features: string[];
  /** Features listed but not built yet: shown with an "uskoro" tag, never in the gift popup. */
  soon?: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free", name: "Free", price: "$0", leadsPerScan: 3, siteBuilder: false, publishedSites: 0,
    tagline: "Za probu: vidi kako FinderLead radi.",
    includes: "Besplatno zauvek",
    features: ["Pun sken Google Maps", "3 otključana lida po skenu", "AI prompt za tvog agenta", "Čuvanje lidova"],
  },
  pro: {
    id: "pro", name: "Pro", price: "$24.99", leadsPerScan: Infinity, siteBuilder: true, publishedSites: 25,
    tagline: "Za aktivne freelancere i male agencije.",
    includes: "Sve iz Free plana, plus",
    features: ["Neograničena pretraga lidova", "CSV izvoz lidova", "Vizuelni editor i objava sajta", "25 demo sajtova", "75 AI izmena sajta", "500 emailova mesečno", "500 WhatsApp poruka mesečno", "Napredna analitika i praćenje", "Podrška za sopstveni domen", "Email integracija", "Prioritetna podrška"],
    soon: ["75 AI izmena sajta", "500 emailova mesečno", "500 WhatsApp poruka mesečno", "Napredna analitika i praćenje", "Podrška za sopstveni domen", "Email integracija"],
  },
  ultra: {
    id: "ultra", name: "Ultra", price: "$64.99", leadsPerScan: Infinity, siteBuilder: true, publishedSites: 100,
    tagline: "Za timove i veće agencije.",
    includes: "Sve iz Pro plana, plus",
    features: ["Neograničena pretraga lidova i CSV izvoz", "100 demo sajtova", "250 AI izmena sajta", "2.000 emailova mesečno", "2.000 WhatsApp poruka mesečno", "Do 10 članova tima", "White-label sajtovi", "API pristup", "Lični account menadžer"],
    soon: ["250 AI izmena sajta", "2.000 emailova mesečno", "2.000 WhatsApp poruka mesečno", "Do 10 članova tima", "White-label sajtovi", "API pristup"],
  },
};

/** Features that work today (for places that must not promise anything unbuilt). */
export const liveFeatures = (p: Plan) => p.features.filter((f) => !p.soon?.includes(f));

export const planOf = (id?: string | null): Plan => PLANS[(id as PlanId) in PLANS ? (id as PlanId) : "free"];
