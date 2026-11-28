// Each category maps to one Google Places (New) type, so a search returns only that kind of business.
// `group` sorts them into sections of the category picker.
export const CATEGORIES = [
  // Hrana i piće
  { group: "Hrana i piće", label: "Restorani", type: "restaurant", query: "restoran" },
  { group: "Hrana i piće", label: "Picerije", type: "pizza_restaurant", query: "picerija" },
  { group: "Hrana i piće", label: "Brza hrana", type: "fast_food_restaurant", query: "brza hrana" },
  { group: "Hrana i piće", label: "Kafići", type: "cafe", query: "kafić" },
  { group: "Hrana i piće", label: "Barovi", type: "bar", query: "bar" },
  { group: "Hrana i piće", label: "Pekare", type: "bakery", query: "pekara" },
  { group: "Hrana i piće", label: "Poslastičarnice", type: "dessert_shop", query: "poslastičarnica" },
  { group: "Hrana i piće", label: "Hoteli", type: "hotel", query: "hotel" },
  // Lepota i zdravlje
  { group: "Lepota i zdravlje", label: "Frizerski saloni", type: "hair_salon", query: "frizerski salon", also: ["hair_care"] },
  { group: "Lepota i zdravlje", label: "Berbernice", type: "barber_shop", query: "berbernica" },
  { group: "Lepota i zdravlje", label: "Kozmetički saloni", type: "beauty_salon", query: "kozmetički salon" },
  { group: "Lepota i zdravlje", label: "Nail saloni", type: "nail_salon", query: "nail salon nokti" },
  { group: "Lepota i zdravlje", label: "Spa i masaža", type: "spa", query: "spa masaža" },
  { group: "Lepota i zdravlje", label: "Teretane", type: "gym", query: "teretana" },
  { group: "Lepota i zdravlje", label: "Stomatolozi", type: "dentist", query: "stomatolog" },
  { group: "Lepota i zdravlje", label: "Privatne ordinacije", type: "doctor", query: "privatna ordinacija" },
  { group: "Lepota i zdravlje", label: "Fizioterapeuti", type: "physiotherapist", query: "fizioterapija" },
  { group: "Lepota i zdravlje", label: "Apoteke", type: "pharmacy", query: "apoteka" },
  { group: "Lepota i zdravlje", label: "Veterinari", type: "veterinary_care", query: "veterinar" },
  // Auto
  { group: "Auto", label: "Auto servisi", type: "car_repair", query: "auto servis" },
  { group: "Auto", label: "Auto perionice", type: "car_wash", query: "auto perionica" },
  { group: "Auto", label: "Auto saloni", type: "car_dealer", query: "auto salon" },
  // Majstori i gradnja
  { group: "Majstori i gradnja", label: "Vodoinstalateri", type: "plumber", query: "vodoinstalater" },
  { group: "Majstori i gradnja", label: "Električari", type: "electrician", query: "električar" },
  { group: "Majstori i gradnja", label: "Moleri", type: "painter", query: "moler" },
  { group: "Majstori i gradnja", label: "Bravari", type: "locksmith", query: "bravar" },
  { group: "Majstori i gradnja", label: "Krovopokrivači", type: "roofing_contractor", query: "krovopokrivač" },
  { group: "Majstori i gradnja", label: "Građevinske firme", type: "general_contractor", query: "građevinska firma" },
  { group: "Majstori i gradnja", label: "Selidbe", type: "moving_company", query: "selidbe" },
  // Usluge
  { group: "Usluge", label: "Advokati", type: "lawyer", query: "advokat" },
  { group: "Usluge", label: "Knjigovođe", type: "accounting", query: "knjigovodstvena agencija" },
  { group: "Usluge", label: "Agencije za nekretnine", type: "real_estate_agency", query: "agencija za nekretnine" },
  { group: "Usluge", label: "Osiguranje", type: "insurance_agency", query: "osiguranje" },
  { group: "Usluge", label: "Turističke agencije", type: "travel_agency", query: "turistička agencija" },
  { group: "Usluge", label: "Vrtići", type: "preschool", query: "vrtić" },
  // Prodavnice
  { group: "Prodavnice", label: "Cvećare", type: "florist", query: "cvećara" },
  { group: "Prodavnice", label: "Butici", type: "clothing_store", query: "butik" },
  { group: "Prodavnice", label: "Zlatare", type: "jewelry_store", query: "zlatara" },
  { group: "Prodavnice", label: "Pet shopovi", type: "pet_store", query: "pet shop" },
  { group: "Prodavnice", label: "Salon nameštaja", type: "furniture_store", query: "nameštaj" },
] as const;

export const CATEGORY_GROUPS = [...new Set(CATEGORIES.map((c) => c.group))];

export const matchesCategory = (types: string[] = [], c: Category) =>
  types.includes(c.type) || ("also" in c && c.also.some((t) => types.includes(t)));

export type Category = (typeof CATEGORIES)[number];
export const findCategory = (label: string) => CATEGORIES.find((c) => c.label === label);
