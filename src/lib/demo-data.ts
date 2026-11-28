import type { Business, BusinessDetails } from "./types";
import { matchesCategory, type Category } from "./categories";

// Fictional sample businesses, used only when no Google Maps API key is configured.
export const DEMO: BusinessDetails[] = [
  {
    id: "demo-1",
    name: "Kafana Stari Hrast",
    category: "Restoran",
    types: ["restaurant"],
    address: "Ulica Lipa 14, Beograd",
    phone: "+381 11 123 4567",
    rating: 4.7,
    reviewCount: 412,
    openNow: true,
    priceLevel: "$$",
    lat: 44.8125, lng: 20.4612,
    summary: "Tradicionalna srpska kuhinja, roštilj i živa muzika vikendom.",
    hours: ["Ponedeljak: 10–23h", "Utorak: 10–23h", "Sreda: 10–23h", "Četvrtak: 10–23h", "Petak: 10–01h", "Subota: 10–01h", "Nedelja: 12–22h"],
    amenities: ["Bašta", "Rezervacije", "Pogodno za decu", "Živa muzika"],
    reviews: [
      { author: "Marko P.", rating: 5, text: "Najbolja pljeskavica u kraju, porcije ogromne, osoblje ljubazno. Vraćamo se sigurno!", time: "pre 2 nedelje" },
      { author: "Jelena S.", rating: 5, text: "Prelepa bašta leti i domaća atmosfera. Sarma kao kod bake.", time: "pre mesec dana" },
      { author: "Nikola D.", rating: 4, text: "Odlična hrana, petkom zna da bude gužva pa rezervišite.", time: "pre 2 meseca" },
    ],
    photos: [],
  },
  {
    id: "demo-2",
    name: "Frizerski salon Lana",
    category: "Frizerski salon",
    types: ["hair_salon"],
    address: "Bulevar 27, Novi Sad",
    phone: "+381 21 555 010",
    rating: 4.9,
    reviewCount: 187,
    openNow: true,
    lat: 45.2551, lng: 19.8452,
    summary: "Ženski i muški frizer, farbanje, balayage i nega kose.",
    hours: ["Ponedeljak: 9–20h", "Utorak: 9–20h", "Sreda: 9–20h", "Četvrtak: 9–20h", "Petak: 9–20h", "Subota: 9–15h", "Nedelja: Zatvoreno"],
    amenities: ["Zakazivanje telefonom", "Plaćanje karticom"],
    reviews: [
      { author: "Ana M.", rating: 5, text: "Lana je čarobnica! Balayage tačno kako sam zamislila.", time: "pre 5 dana" },
      { author: "Ivana K.", rating: 5, text: "Uvek tačni sa terminima, prijatan ambijent i fer cene.", time: "pre 3 nedelje" },
    ],
    photos: [],
  },
  {
    id: "demo-3",
    name: "Auto servis Brzi Ključ",
    category: "Auto servis",
    types: ["car_repair"],
    address: "Industrijska 8, Niš",
    phone: "+381 18 444 222",
    rating: 4.6,
    reviewCount: 96,
    openNow: false,
    lat: 43.3209, lng: 21.8958,
    summary: "Mali i veliki servis, dijagnostika, limarija i vulkanizer.",
    hours: ["Ponedeljak–Petak: 8–17h", "Subota: 8–13h", "Nedelja: Zatvoreno"],
    amenities: ["Dijagnostika", "Zamena guma"],
    reviews: [
      { author: "Dragan V.", rating: 5, text: "Pošteni majstori, rekli tačno šta treba bez dodatnih troškova.", time: "pre mesec dana" },
      { author: "Stefan R.", rating: 4, text: "Brzo i kvalitetno, cena korektna.", time: "pre 4 meseca" },
    ],
    photos: [],
  },
  {
    id: "demo-4",
    name: "Stomatološka ordinacija Osmeh",
    category: "Stomatolog",
    types: ["dentist"],
    address: "Kralja Petra 3, Kragujevac",
    phone: "+381 34 300 300",
    rating: 4.8,
    reviewCount: 233,
    openNow: true,
    lat: 44.0128, lng: 20.9114,
    summary: "Opšta stomatologija, implanti, izbeljivanje i dečja stomatologija.",
    hours: ["Ponedeljak–Petak: 8–20h", "Subota: 9–14h", "Nedelja: Zatvoreno"],
    amenities: ["Pristup za invalidska kolica", "Plaćanje na rate"],
    reviews: [
      { author: "Milica T.", rating: 5, text: "Prvi put se nisam plašila zubara. Bezbolno i profesionalno.", time: "pre 1 nedelje" },
      { author: "Petar J.", rating: 5, text: "Implant urađen savršeno, sve objašnjeno korak po korak.", time: "pre 2 meseca" },
    ],
    photos: [],
  },
  {
    id: "demo-5",
    name: "Cvećara Lavanda",
    category: "Cvećara",
    types: ["florist"],
    address: "Glavna 51, Subotica",
    phone: "+381 24 777 888",
    rating: 4.5,
    reviewCount: 58,
    openNow: true,
    lat: 46.1003, lng: 19.6658,
    summary: "Buketi, svadbeni aranžmani i dostava cveća na adresu.",
    hours: ["Ponedeljak–Subota: 8–20h", "Nedelja: 9–14h"],
    amenities: ["Dostava", "Svadbeni aranžmani"],
    reviews: [
      { author: "Sanja L.", rating: 5, text: "Predivni buketi, dostava stigla na vreme za rođendan.", time: "pre 3 nedelje" },
    ],
    photos: [],
  },
  {
    id: "demo-6",
    name: "Teretana Gvozdeni Puls",
    category: "Teretana",
    types: ["gym"],
    address: "Sportska 2, Čačak",
    phone: undefined,
    rating: 4.3,
    reviewCount: 41,
    openNow: true,
    lat: 43.8914, lng: 20.3497,
    summary: "Teretana, grupni treninzi i personalni treneri.",
    hours: ["Ponedeljak–Petak: 7–23h", "Subota–Nedelja: 9–21h"],
    amenities: ["Personalni trener", "Svlačionice"],
    reviews: [
      { author: "Luka B.", rating: 4, text: "Dobra oprema, treneri uvek spremni da pomognu.", time: "pre 2 meseca" },
    ],
    photos: [],
  },
  {
    id: "demo-7", name: "Kafe Ugao", category: "Kafić", types: ["cafe"], address: "Njegoševa 40, Beograd", phone: "+381 11 222 3344",
    rating: 4.6, reviewCount: 158, openNow: true, priceLevel: "$", lat: 44.8031, lng: 20.4769,
    summary: "Specijalna kafa, domaći kolači i mirna bašta u dvorištu.",
    hours: ["Ponedeljak–Petak: 7–22h", "Subota–Nedelja: 8–23h"], amenities: ["Bašta", "Wi-Fi", "Plaćanje karticom"],
    reviews: [{ author: "Teodora N.", rating: 5, text: "Najbolji flat white u kraju i super ekipa za šankom.", time: "pre 1 nedelje" }], photos: [],
  },
  {
    id: "demo-8", name: "Beauty studio Iris", category: "Kozmetički salon", types: ["beauty_salon"], address: "Cara Dušana 12, Zemun", phone: "+381 11 765 4321",
    rating: 4.9, reviewCount: 121, openNow: true, lat: 44.8433, lng: 20.4108,
    summary: "Tretmani lica, manikir, pedikir i depilacija.",
    hours: ["Ponedeljak–Subota: 9–20h", "Nedelja: Zatvoreno"], amenities: ["Zakazivanje telefonom"],
    reviews: [{ author: "Maja R.", rating: 5, text: "Higijena na nivou, manikir traje danima. Preporuka!", time: "pre 2 nedelje" }], photos: [],
  },
  {
    id: "demo-9", name: "Pekara Zlatni Klas", category: "Pekara", types: ["bakery"], address: "Vojvode Stepe 210, Beograd", phone: "+381 11 398 1122",
    rating: 4.7, reviewCount: 264, openNow: true, priceLevel: "$", lat: 44.7701, lng: 20.4761,
    summary: "Topli hleb, burek i peciva od 5 ujutru.",
    hours: ["Svakog dana: 5–22h"], amenities: ["Hrana za poneti"],
    reviews: [{ author: "Đorđe M.", rating: 5, text: "Burek kao nekad, uvek topao i hrskav.", time: "pre 3 dana" }], photos: [],
  },
  {
    id: "demo-10", name: "Vodoinstalater Mića", category: "Vodoinstalater", types: ["plumber"], address: "Ustanička 99, Beograd", phone: "+381 64 111 2233",
    rating: 4.8, reviewCount: 67, openNow: true, lat: 44.7877, lng: 20.5034,
    summary: "Hitne intervencije 0–24h, zamena bojlera i odgušenje.",
    hours: ["Svakog dana: 0–24h"], amenities: ["Hitne intervencije"],
    reviews: [{ author: "Zoran K.", rating: 5, text: "Došao za pola sata u ponoć, rešio curenje. Car!", time: "pre mesec dana" }], photos: [],
  },
  {
    id: "demo-11", name: "Advokatska kancelarija Jović", category: "Advokat", types: ["lawyer"], address: "Kneza Miloša 7, Beograd", phone: "+381 11 323 4455",
    rating: 4.9, reviewCount: 39, openNow: false, lat: 44.8086, lng: 20.4625,
    summary: "Privredno, radno i porodično pravo.",
    hours: ["Ponedeljak–Petak: 9–17h", "Subota–Nedelja: Zatvoreno"], amenities: [],
    reviews: [{ author: "Nenad S.", rating: 5, text: "Stručno i jasno objašnjeno, predmet rešen brže nego što sam očekivao.", time: "pre 2 meseca" }], photos: [],
  },
  {
    id: "demo-12", name: "Veterinarska ambulanta Šapa", category: "Veterinar", types: ["veterinary_care"], address: "Bulevar oslobođenja 55, Novi Sad", phone: "+381 21 455 667",
    rating: 4.8, reviewCount: 142, openNow: true, lat: 45.2463, lng: 19.8417,
    summary: "Pregledi, vakcinacija, hirurgija i nega kućnih ljubimaca.",
    hours: ["Ponedeljak–Subota: 8–20h", "Nedelja: 10–14h"], amenities: ["Hitni slučajevi"],
    reviews: [{ author: "Ivana P.", rating: 5, text: "Doktorka je predivna prema našem psu, sve objasni strpljivo.", time: "pre 1 nedelje" }], photos: [],
  },
  {
    id: "demo-13", name: "Bistro Dorćol", category: "Restoran", types: ["restaurant"], address: "Cara Lazara 9, Beograd", phone: "+381 11 404 1020",
    rating: 4.8, reviewCount: 236, openNow: true, priceLevel: "$$", lat: 44.8204, lng: 20.4589,
    summary: "Sezonski meni, domaći hleb i prirodna vina u srcu Dorćola.",
    hours: ["Ponedeljak–Petak: 9–23h", "Subota–Nedelja: 10–24h"], amenities: ["Rezervacije", "Vegetarijanska jela", "Plaćanje karticom"],
    reviews: [{ author: "Ivana M.", rating: 5, text: "Pasta sa vrganjima je savršena, a vino preporuke odlične.", time: "pre 3 dana" }], photos: [],
  },
  {
    id: "demo-14", name: "Trattoria Sole", category: "Picerija", types: ["pizza_restaurant", "restaurant"], address: "Gospodar Jevremova 31, Beograd", phone: "+381 11 655 7788",
    rating: 4.6, reviewCount: 318, openNow: true, priceLevel: "$$", lat: 44.8199, lng: 20.4602,
    summary: "Napolitanska pica iz peći na drva i domaća pasta.",
    hours: ["Svaki dan: 12–24h"], amenities: ["Dostava", "Za poneti", "Bašta"],
    reviews: [{ author: "Luka R.", rating: 5, text: "Testo kao u Napulju, kora savršena.", time: "pre 1 nedelje" }], photos: [],
  },
  {
    id: "demo-15", name: "Roštiljnica Kod Žike", category: "Restoran", types: ["restaurant"], address: "Bulevar kralja Aleksandra 188, Beograd", phone: "+381 63 208 4411",
    rating: 4.5, reviewCount: 529, openNow: true, priceLevel: "$", lat: 44.8001, lng: 20.4801,
    summary: "Ćevapi, pljeskavice i lepinje sa kajmakom od 1998.",
    hours: ["Svaki dan: 8–23h"], amenities: ["Za poneti", "Dostava"],
    reviews: [{ author: "Stefan V.", rating: 5, text: "Najbolji ćevapi na Bulevaru, brzo i jeftino.", time: "pre 2 nedelje" }], photos: [],
  },
  {
    id: "demo-16", name: "Riblji restoran Sidro", category: "Restoran", types: ["restaurant"], address: "Kej oslobođenja 12, Beograd", phone: "+381 11 219 3030",
    rating: 4.4, reviewCount: 97, openNow: false, priceLevel: "$$$", lat: 44.8432, lng: 20.4101,
    summary: "Sveža riba sa Dunava i Jadrana, terasa na reci.",
    hours: ["Utorak–Nedelja: 12–23h", "Ponedeljak: Zatvoreno"], amenities: ["Terasa", "Rezervacije", "Parking"],
    reviews: [{ author: "Milica T.", rating: 4, text: "Pogled na Dunav i odlična riblja čorba.", time: "pre 1 meseca" }], photos: [],
  },
];

/** Demo examples are placed in the city that was searched, so the demo behaves like a real local search. */
export function inCity<T extends Business>(b: T, city: string): T {
  const c = city.trim().replace(/^./, (ch) => ch.toUpperCase());
  if (!c) return b;
  const street = b.address.split(",")[0];
  return { ...b, address: `${street}, ${c}` };
}

export function demoResults(cat: Category, city: string): Business[] {
  return DEMO.filter((b) => matchesCategory(b.types, cat))
    .map(({ reviews: _r, photos: _p, hours: _h, summary: _s, amenities: _a, ...b }) => inCity(b, city));
}
