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
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free", name: "Free", price: "$0", leadsPerScan: 3, siteBuilder: false, publishedSites: 0,
    tagline: "Za probu: vidi kako FinderLead radi.",
    features: ["Pun sken Google Maps", "3 otključana lida po skenu", "AI prompt za tvog agenta", "Čuvanje lidova"],
  },
  pro: {
    id: "pro", name: "Pro", price: "$4.99", leadsPerScan: 20, siteBuilder: true, publishedSites: 3,
    tagline: "Za freelancere koji prodaju sajtove svake nedelje.",
    features: ["20 otključanih lidova po skenu", "Gotov sajt jednim klikom", "Vizuelni editor sajta", "Preuzimanje HTML-a", "Objavi do 3 sajta online", "Statusi i beleške za lidove"],
  },
  ultra: {
    id: "ultra", name: "Ultra", price: "$9.99", leadsPerScan: Infinity, siteBuilder: true, publishedSites: Infinity,
    tagline: "Bez ograničenja, za agencije.",
    features: ["Svi lidovi iz svakog skena", "Neograničeno objavljenih sajtova", "Vizuelni editor sajta", "Sve iz Pro plana", "Prvi dobijaš nove funkcije"],
  },
};

export const planOf = (id?: string | null): Plan => PLANS[(id as PlanId) in PLANS ? (id as PlanId) : "free"];
