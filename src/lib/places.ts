import type { Business, BusinessDetails, Review } from "./types";
import { matchesCategory, type Category } from "./categories";

const BASE = "https://places.googleapis.com/v1";

export const hasKey = () => Boolean(process.env.GOOGLE_MAPS_API_KEY);

const PRICE: Record<string, string> = {
  PRICE_LEVEL_INEXPENSIVE: "$",
  PRICE_LEVEL_MODERATE: "$$",
  PRICE_LEVEL_EXPENSIVE: "$$$",
  PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function toBusiness(p: any): Business {
  return {
    id: p.id,
    name: p.displayName?.text ?? "Bez imena",
    category: p.primaryTypeDisplayName?.text ?? p.types?.[0] ?? "Biznis",
    address: p.formattedAddress ?? "",
    phone: p.internationalPhoneNumber ?? p.nationalPhoneNumber,
    rating: p.rating,
    reviewCount: p.userRatingCount,
    mapsUrl: p.googleMapsUri,
    lat: p.location?.latitude,
    lng: p.location?.longitude,
    priceLevel: p.priceLevel ? PRICE[p.priceLevel] : undefined,
    openNow: p.currentOpeningHours?.openNow ?? p.regularOpeningHours?.openNow,
  };
}

const SEARCH_FIELDS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.websiteUri",
  "places.rating", "places.userRatingCount", "places.googleMapsUri", "places.location",
  "places.internationalPhoneNumber", "places.nationalPhoneNumber", "places.primaryTypeDisplayName",
  "places.types", "places.priceLevel", "places.businessStatus", "nextPageToken",
].join(",");

/** Turns a Google Places error response into a message that says what to do. */
async function googleError(res: Response): Promise<string> {
  const err = await res.json().catch(() => ({}));
  const status: string = err?.error?.status ?? "";
  if (res.status === 429 || status === "RESOURCE_EXHAUSTED") return "Google Maps je privremeno ograničio pretrage (potrošena kvota ili previše pretraga odjednom). Pokušaj ponovo za par minuta.";
  if (res.status === 403 || status === "PERMISSION_DENIED") return "Google Maps ključ nema pristup Places API (New) ili mu je istekla naplata. Proveri ključ u Google Cloud konzoli.";
  return `Google Places greška (${res.status}): ${err?.error?.message ?? "nepoznato"}`;
}

type Viewport = { low: { latitude: number; longitude: number }; high: { latitude: number; longitude: number } };

/** Looks up the city/area the person typed and returns its bounding box on the map. */
async function resolveArea(city: string, key: string): Promise<Viewport | null> {
  const res = await fetch(`${BASE}/places:searchText`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.viewport,places.types" },
    body: JSON.stringify({ textQuery: city, languageCode: "sr-Latn", regionCode: "RS", pageSize: 5 }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await googleError(res));
  const places: any[] = (await res.json()).places ?? [];
  const area = places.find((p) => p.viewport && (p.types ?? []).some((t: string) => ["locality", "sublocality", "neighborhood", "administrative_area_level_2", "administrative_area_level_3", "postal_town"].includes(t))) ?? places.find((p) => p.viewport);
  return area?.viewport ?? null;
}

const inside = (v: Viewport, lat?: number, lng?: number) =>
  lat == null || lng == null || (lat >= v.low.latitude && lat <= v.high.latitude && lng >= v.low.longitude && lng <= v.high.longitude);

/** Scans up to `pages` x 20 places of one category inside the chosen city and returns only the ones without a website. */
export async function searchWithoutWebsite(cat: Category, city: string, pages = 3) {
  const key = process.env.GOOGLE_MAPS_API_KEY!;
  const area = await resolveArea(city, key);
  if (!area) throw new Error(`Ne mogu da pronađem lokaciju „${city}“ na mapi. Proveri naziv grada ili kraja.`);
  const query = `${cat.query} ${city}`;
  const found: Business[] = [];
  let scanned = 0;
  let pageToken: string | undefined;

  for (let i = 0; i < pages; i++) {
    const res = await fetch(`${BASE}/places:searchText`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": SEARCH_FIELDS },
      body: JSON.stringify({ textQuery: query, languageCode: "sr-Latn", regionCode: "RS", pageSize: 20, includedType: cat.type, strictTypeFiltering: !("also" in cat), locationRestriction: { rectangle: area }, ...(pageToken ? { pageToken } : {}) }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await googleError(res));
    const data = await res.json();
    const places: any[] = data.places ?? [];
    scanned += places.length;
    for (const p of places) {
      if (!matchesCategory(p.types, cat)) continue; // only the chosen category
      if (!inside(area, p.location?.latitude, p.location?.longitude)) continue; // only inside the chosen city
      if (!p.websiteUri && p.businessStatus !== "CLOSED_PERMANENTLY") found.push(toBusiness(p));
    }
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return { scanned, results: found };
}

const DETAIL_FIELDS = [
  "id", "displayName", "formattedAddress", "rating", "userRatingCount", "googleMapsUri", "location",
  "internationalPhoneNumber", "nationalPhoneNumber", "primaryTypeDisplayName", "types", "priceLevel",
  "regularOpeningHours", "currentOpeningHours", "editorialSummary", "reviews", "photos",
  "outdoorSeating", "reservable", "delivery", "takeout", "dineIn", "goodForChildren",
  "accessibilityOptions", "paymentOptions", "parkingOptions", "servesVegetarianFood",
].join(",");

export async function getDetails(id: string): Promise<BusinessDetails> {
  const key = process.env.GOOGLE_MAPS_API_KEY!;
  const res = await fetch(`${BASE}/places/${encodeURIComponent(id)}?languageCode=sr-Latn`, {
    headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": DETAIL_FIELDS },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `Google Places greška (${res.status})`);
  }
  const p = await res.json();

  const reviews: Review[] = (p.reviews ?? []).map((r: any) => ({
    author: r.authorAttribution?.displayName ?? "Gost",
    rating: r.rating ?? 5,
    text: r.text?.text ?? r.originalText?.text ?? "",
    time: r.relativePublishTimeDescription ?? "",
  })).filter((r: Review) => r.text);

  // Resolve photo names to public googleusercontent URLs (no key inside), so the
  // generated website can be downloaded and still show the images.
  const photoNames: string[] = (p.photos ?? []).slice(0, 8).map((ph: any) => ph.name);
  const photos = (await Promise.all(photoNames.map(async (name) => {
    try {
      const r = await fetch(`${BASE}/${name}/media?maxWidthPx=1600&skipHttpRedirect=true`, {
        headers: { "X-Goog-Api-Key": key }, cache: "no-store",
      });
      if (!r.ok) return null;
      return (await r.json()).photoUri as string;
    } catch { return null; }
  }))).filter(Boolean) as string[];

  const amenities: string[] = [];
  const flag = (cond: unknown, label: string) => { if (cond) amenities.push(label); };
  flag(p.outdoorSeating, "Bašta"); flag(p.reservable, "Rezervacije"); flag(p.delivery, "Dostava");
  flag(p.takeout, "Hrana za poneti"); flag(p.dineIn, "Jelo na licu mesta"); flag(p.goodForChildren, "Pogodno za decu");
  flag(p.servesVegetarianFood, "Vegetarijanska jela");
  flag(p.accessibilityOptions?.wheelchairAccessibleEntrance, "Pristup za invalidska kolica");
  flag(p.paymentOptions?.acceptsCreditCards, "Plaćanje karticom");
  flag(p.parkingOptions?.freeParkingLot || p.parkingOptions?.freeStreetParking, "Besplatan parking");

  return {
    ...toBusiness(p),
    hours: p.regularOpeningHours?.weekdayDescriptions,
    summary: p.editorialSummary?.text,
    reviews,
    photos,
    types: p.types,
    amenities,
  };
}
