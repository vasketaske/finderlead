// Each category maps to one Google Places (New) type, so a search returns only that kind of business.
export const CATEGORIES = [
  { label: "Restorani", type: "restaurant", query: "restoran" },
  { label: "Kafići", type: "cafe", query: "kafić" },
  { label: "Frizerski saloni", type: "hair_salon", query: "frizerski salon", also: ["hair_care", "barber_shop"] },
  { label: "Kozmetički saloni", type: "beauty_salon", query: "kozmetički salon" },
  { label: "Auto servisi", type: "car_repair", query: "auto servis" },
  { label: "Stomatolozi", type: "dentist", query: "stomatolog" },
  { label: "Teretane", type: "gym", query: "teretana" },
  { label: "Cvećare", type: "florist", query: "cvećara" },
  { label: "Pekare", type: "bakery", query: "pekara" },
  { label: "Vodoinstalateri", type: "plumber", query: "vodoinstalater" },
  { label: "Advokati", type: "lawyer", query: "advokat" },
  { label: "Veterinari", type: "veterinary_care", query: "veterinar" },
] as const;

export const matchesCategory = (types: string[] = [], c: Category) =>
  types.includes(c.type) || ("also" in c && c.also.some((t) => types.includes(t)));

export type Category = (typeof CATEGORIES)[number];
export const findCategory = (label: string) => CATEGORIES.find((c) => c.label === label);
