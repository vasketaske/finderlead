import type { BusinessDetails } from "./types";

type Theme = { primary: string; dark: string; soft: string; heading: string; services: [string, string][] };

const THEMES: [RegExp, Theme][] = [
  [/hotel|lodging|smeštaj|apartman|hostel/i, { primary: "#0F766E", dark: "#042F2E", soft: "#F0FDFA", heading: "DM Serif Display",
    services: [["Sobe i apartmani", "Udobne, čiste sobe za kraći ili duži boravak."], ["Doručak", "Bogat doručak uključen u cenu."], ["Parking", "Besplatan parking za goste."], ["Lokacija", "Blizu centra i glavnih znamenitosti."]] }],
  [/restor|kafan|pizz|hrana|food|bistro|grill|meal/i, { primary: "#B45309", dark: "#431407", soft: "#FFF7ED", heading: "Playfair Display",
    services: [["Domaća kuhinja", "Jela pripremljena od svežih, lokalnih namirnica."], ["Roštilj", "Specijaliteti sa žara po tradicionalnim receptima."], ["Proslave", "Rođendani, krštenja i poslovne večere."], ["Hrana za poneti", "Poručite telefonom i preuzmite kad vam odgovara."]] }],
  [/kafi|cafe|coffee|\bbar\b|pekar|bakery|poslast|dessert|torte/i, { primary: "#92400E", dark: "#292524", soft: "#FAF5F0", heading: "Fraunces",
    services: [["Kafa", "Pažljivo birana zrna i savršen espresso."], ["Doručak", "Svež doručak svakog jutra."], ["Kolači", "Domaći kolači i peciva."], ["Za poneti", "Kafa i grickalice u pokretu."]] }],
  [/friz|beauty_salon|hair|kozmet|nail|\bspa\b|masaž|massage|berber|barber/i, { primary: "#BE185D", dark: "#3B0A24", soft: "#FDF2F8", heading: "Cormorant Garamond",
    services: [["Šišanje i feniranje", "Moderne frizure prilagođene vašem stilu."], ["Farbanje i balayage", "Prirodni prelivi i intenzivne boje."], ["Nega kose", "Tretmani koji vraćaju sjaj i snagu."], ["Svečane frizure", "Za venčanja, mature i posebne prilike."]] }],
  [/periona|car_wash|pranje/i, { primary: "#0284C7", dark: "#082F49", soft: "#F0F9FF", heading: "Oswald",
    services: [["Spoljno pranje", "Ručno pranje i sušenje bez ogrebotina."], ["Dubinsko čišćenje", "Usisavanje i pranje sedišta i tepiha."], ["Poliranje", "Vosak i zaštita laka."], ["Bez čekanja", "Zakažite termin telefonom."]] }],
  [/auto|servis|car|mehani|vulkan|repair/i, { primary: "#DC2626", dark: "#111827", soft: "#F3F4F6", heading: "Oswald",
    services: [["Mali i veliki servis", "Ulje, filteri, kaiševi — sve na jednom mestu."], ["Kompjuterska dijagnostika", "Brzo i precizno pronalaženje kvara."], ["Trap i kočnice", "Bezbednost na prvom mestu."], ["Gume", "Zamena, balansiranje i skladištenje."]] }],
  [/stomat|zub|dent|ordinac|klinik|doktor|doctor|medic|apotek|pharmacy|fizio|physio/i, { primary: "#0E7490", dark: "#083344", soft: "#ECFEFF", heading: "Plus Jakarta Sans",
    services: [["Preventivni pregledi", "Redovne kontrole i čišćenje kamenca."], ["Estetska stomatologija", "Izbeljivanje i keramičke fasete."], ["Implanti", "Trajno rešenje za nedostajuće zube."], ["Dečja stomatologija", "Nežan pristup najmlađim pacijentima."]] }],
  [/cveć|flor|flower|cvec/i, { primary: "#7C3AED", dark: "#2E1065", soft: "#F5F3FF", heading: "Cormorant Garamond",
    services: [["Buketi", "Za rođendane, godišnjice i bez razloga."], ["Svadbeni aranžmani", "Buketi za mladu i dekoracija sale."], ["Dostava", "Cveće na vratima istog dana."], ["Saksijsko cveće", "Biljke koje traju i ulepšavaju dom."]] }],
  [/terete|gym|fitnes|fitness|sport|trening/i, { primary: "#EA580C", dark: "#0C0A09", soft: "#FFF7ED", heading: "Oswald",
    services: [["Teretana", "Moderna oprema za sve nivoe."], ["Grupni treninzi", "Energija grupe i stručni treneri."], ["Personalni trening", "Plan napravljen samo za vas."], ["Članarine", "Fleksibilni paketi po meri."]] }],
  [/vodoinst|plumb|elektri|electric|moler|painter|bravar|locksmith|krov|roof|građev|gradjev|contractor|selid|moving/i, { primary: "#CA8A04", dark: "#1C1917", soft: "#FEFCE8", heading: "Space Grotesk",
    services: [["Hitne intervencije", "Dolazimo brzo, i vikendom."], ["Besplatna procena", "Izlazak na teren i jasna ponuda pre početka rada."], ["Garancija", "Garancija na izvedene radove i materijal."], ["Iskusni majstori", "Godine iskustva i stotine završenih poslova."]] }],
  [/advokat|lawyer|knjigovo|accounting|računovod|osiguran|insurance|nekretnin|real_estate/i, { primary: "#1E3A8A", dark: "#0B1220", soft: "#EEF2FF", heading: "DM Serif Display",
    services: [["Konsultacije", "Prvi razgovor da razumemo vašu situaciju."], ["Stručnost", "Iskustvo u oblasti u kojoj radimo."], ["Diskrecija", "Vaši podaci ostaju poverljivi."], ["Jasne cene", "Unapred dogovoren obim i cena."]] }],
  [/veterin|pet_store|pet shop|kućni ljubim/i, { primary: "#059669", dark: "#022C22", soft: "#ECFDF5", heading: "Outfit",
    services: [["Pregledi", "Redovni pregledi i vakcinacija."], ["Ishrana", "Hrana i oprema za vašeg ljubimca."], ["Saveti", "Stručni saveti za negu i zdravlje."], ["Hitni slučajevi", "Pozovite nas kad je hitno."]] }],
  [/turist|travel|putovanj/i, { primary: "#0369A1", dark: "#0C1A2B", soft: "#F0F9FF", heading: "Fraunces",
    services: [["Letovanja", "Najlepše destinacije po proverenim cenama."], ["City break", "Kratka putovanja u evropske prestonice."], ["Grupna putovanja", "Organizovani obilasci uz vodiča."], ["Avio karte", "Rezervacija letova i transfera."]] }],
  [/vrtić|preschool|vrtic/i, { primary: "#DB2777", dark: "#3B0A24", soft: "#FDF2F8", heading: "Outfit",
    services: [["Celodnevni boravak", "Bezbedno i toplo okruženje za decu."], ["Radionice", "Kreativne i edukativne aktivnosti svaki dan."], ["Ishrana", "Zdravi i raznovrsni obroci."], ["Upis", "Pozovite nas i zakažite obilazak."]] }],
  [/butik|clothing|odeć|zlat|jewel|nameštaj|furniture|store|prodavn/i, { primary: "#9333EA", dark: "#1E1B2E", soft: "#FAF5FF", heading: "Cormorant Garamond",
    services: [["Ponuda", "Pažljivo odabrani proizvodi za svaki ukus."], ["Saveti", "Pomoći ćemo vam da izaberete pravo."], ["Poručivanje", "Rezervišite telefonom i preuzmite u radnji."], ["Akcije", "Redovni popusti za stalne kupce."]] }],
];

const DEFAULT: Theme = { primary: "#2563EB", dark: "#0F172A", soft: "#EFF6FF", heading: "Plus Jakarta Sans",
  services: [["Kvalitet", "Usluga na koju možete da se oslonite."], ["Iskustvo", "Godine rada i zadovoljni klijenti."], ["Brzina", "Poštujemo vaše vreme."], ["Fer cene", "Bez skrivenih troškova."]] };

const esc = (s = "") => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const star = `<svg viewBox="0 0 20 20" width="18" height="18" fill="#F59E0B" aria-hidden="true"><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"/></svg>`;
const stars = (n: number) => Array.from({ length: Math.round(n) }, () => star).join("");

export const SITE_FONTS = ["Playfair Display", "Fraunces", "Cormorant Garamond", "DM Serif Display", "Oswald", "Outfit", "Plus Jakarta Sans", "Space Grotesk"] as const;

export type SiteOptions = {
  primary: string;
  font: string;
  headline: string;
  tagline: string;
  aboutTitle: string;
  about: string;
  services: [string, string][];
  show: { services: boolean; reviews: boolean; gallery: boolean; hours: boolean; contact: boolean };
};

const themeFor = (b: BusinessDetails) => {
  const hay = `${b.category} ${(b.types ?? []).join(" ")} ${b.name}`;
  return THEMES.find(([re]) => re.test(hay))?.[1] ?? DEFAULT;
};

/** Starting values for the editor, derived from the business and its category. */
export function defaultSiteOptions(b: BusinessDetails): SiteOptions {
  const t = themeFor(b);
  const tagline = b.summary ?? `${b.category} u kome se ljudi osećaju kao kod kuće.`;
  const city = b.address.split(",").map((x) => x.trim()).filter((x) => x && !/^\d+$/.test(x) && x !== "Srbija").slice(-1)[0]?.replace(/\s*\d{5}$/, "") || "";
  return {
    primary: t.primary,
    font: t.heading,
    headline: b.name,
    tagline,
    aboutTitle: city ? `Vaše omiljeno mesto u gradu ${city}` : "O nama",
    about: `${b.name} je ${b.category.toLowerCase()} na adresi ${b.address}. ${tagline} Ponosni smo na poverenje koje su nam ukazali naši gosti i klijenti — to najbolje govore njihove ocene.`,
    services: t.services.map(([h, d]) => [h, d] as [string, string]),
    show: { services: true, reviews: true, gallery: true, hours: true, contact: true },
  };
}

/** Mixes a #rrggbb color toward black (amount < 0) or white (amount > 0). */
function mix(hex: string, amount: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const target = amount < 0 ? 0 : 255, a = Math.abs(amount);
  const c = [16, 8, 0].map((sh) => Math.round(((n >> sh) & 255) * (1 - a) + target * a));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function buildSite(b: BusinessDetails, opts?: Partial<SiteOptions>): string {
  const o: SiteOptions = { ...defaultSiteOptions(b), ...opts, show: { ...defaultSiteOptions(b).show, ...opts?.show } };
  const t = { primary: o.primary, dark: mix(o.primary, -0.72), soft: mix(o.primary, 0.93), heading: o.font, services: o.services };
  const tel = b.phone?.replace(/[^\d+]/g, "");
  const mapQ = encodeURIComponent(`${b.name} ${b.address}`);
  const mapsLink = b.mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${mapQ}`;
  const top = [...b.reviews].sort((a, z) => z.rating - a.rating);
  const tagline = o.tagline;
  const hero = b.photos[0];
  const gallery = b.photos.slice(1, 7);
  const font = t.heading.replace(/ /g, "+");

  const jsonLd = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: b.name, address: b.address,
    telephone: b.phone, image: b.photos[0],
    geo: b.lat ? { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng } : undefined,
    aggregateRating: b.rating ? { "@type": "AggregateRating", ratingValue: b.rating, reviewCount: b.reviewCount } : undefined,
  };

  return `<!doctype html>
<html lang="sr">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(b.name)} | ${esc(b.category)}</title>
<meta name="description" content="${esc(b.name)} – ${esc(tagline)} Ocena ${b.rating ?? ""}/5 na Google-u. ${esc(b.address)}">
<meta property="og:title" content="${esc(b.name)}"><meta property="og:description" content="${esc(tagline)}">${hero ? `<meta property="og:image" content="${esc(hero)}">` : ""}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${font}:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
:root{--p:${t.primary};--d:${t.dark};--s:${t.soft};--h:'${t.heading}',Georgia,serif}
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{font-family:Inter,system-ui,sans-serif;color:#1f2937;line-height:1.65;font-size:17px;background:#fff}
h1,h2,h3{font-family:var(--h);color:var(--d);line-height:1.15}
a{color:inherit}.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 24px;border-radius:999px;font-weight:600;text-decoration:none;transition:transform .2s,box-shadow .2s}
.btn:hover{transform:translateY(-2px);box-shadow:0 10px 24px -10px rgba(0,0,0,.35)}
.btn:focus-visible,a:focus-visible{outline:3px solid var(--p);outline-offset:3px}
.btn-p{background:var(--p);color:#fff}.btn-o{border:2px solid currentColor}
nav{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-bottom:1px solid #eee}
nav .wrap{display:flex;align-items:center;justify-content:space-between;height:68px}
.logo{font-family:var(--h);font-weight:700;font-size:22px;color:var(--d);text-decoration:none}
.links{display:flex;gap:28px;align-items:center}.links a{text-decoration:none;font-weight:500;font-size:15px}
.links a:not(.btn):hover{color:var(--p)}
.hero{position:relative;color:#fff;min-height:86vh;display:flex;align-items:center;overflow:hidden;
 background:${hero ? `linear-gradient(100deg,rgba(0,0,0,.78),rgba(0,0,0,.25)),url('${esc(hero)}') center/cover` : `radial-gradient(1200px 600px at 80% 10%,${t.primary}cc,transparent),linear-gradient(135deg,${t.dark},${t.primary})`}}
.hero h1{color:#fff;font-size:clamp(40px,7vw,76px);max-width:14ch;margin:18px 0}
.hero p{font-size:20px;max-width:46ch;opacity:.92}
.pill{display:inline-flex;gap:8px;align-items:center;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.3);padding:8px 16px;border-radius:999px;font-size:15px;backdrop-filter:blur(6px)}
.cta{display:flex;flex-wrap:wrap;gap:14px;margin-top:34px}
section{padding:96px 0}.eyebrow{color:var(--p);font-weight:600;text-transform:uppercase;letter-spacing:.12em;font-size:13px}
h2{font-size:clamp(32px,4.5vw,48px);margin:10px 0 18px}
.grid{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.card{background:#fff;border:1px solid #eceff3;border-radius:20px;padding:28px;transition:transform .25s,box-shadow .25s}
.card:hover{transform:translateY(-4px);box-shadow:0 20px 40px -24px rgba(0,0,0,.25)}
.ico{width:48px;height:48px;border-radius:14px;background:var(--s);color:var(--p);display:grid;place-items:center;margin-bottom:16px}
.card h3{font-size:22px;margin-bottom:6px}.soft{background:var(--s)}
.about{display:grid;gap:48px;grid-template-columns:1.1fr 1fr;align-items:center}
.stat{display:flex;gap:36px;margin-top:28px}.stat b{display:block;font-family:var(--h);font-size:40px;color:var(--p)}
.ph{border-radius:24px;aspect-ratio:4/3;background:${hero ? `url('${esc(b.photos[1] ?? hero)}') center/cover` : `linear-gradient(135deg,${t.primary},${t.dark})`};box-shadow:0 30px 60px -30px rgba(0,0,0,.4)}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}.chip{background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:8px 14px;font-size:14px;font-weight:500}
.rev p{margin:12px 0 16px;font-size:16px}.rev .who{font-weight:600;color:var(--d)}.rev .when{color:#6b7280;font-size:14px}
.gal{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:18px}
.visit{display:grid;gap:32px;grid-template-columns:1fr 1.3fr}
table{width:100%;border-collapse:collapse}td{padding:12px 0;border-bottom:1px solid #e5e7eb}td:last-child{text-align:right;font-weight:500}
iframe{width:100%;height:100%;min-height:360px;border:0;border-radius:24px}
.contact{background:var(--d);color:#fff;border-radius:32px;padding:64px 40px;text-align:center}
.contact h2{color:#fff}.contact p{opacity:.85;max-width:50ch;margin:0 auto}
footer{padding:36px 0;color:#6b7280;font-size:14px;text-align:center}
.float{display:none}
.reveal{opacity:0;transform:translateY(24px);transition:opacity .7s,transform .7s}.reveal.on{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}.reveal{opacity:1;transform:none}}
@media (max-width:820px){.links a:not(.btn){display:none}.about,.visit{grid-template-columns:1fr}section{padding:64px 0}
 .float{display:flex;position:fixed;bottom:16px;left:16px;right:16px;z-index:30;justify-content:center}.contact{padding:48px 22px}}
</style>
</head>
<body>
<nav><div class="wrap"><a class="logo" href="#">${esc(b.name)}</a>
<div class="links">${o.show.services ? `<a href="#usluge">Usluge</a>` : ""}${o.show.reviews && b.reviews.length ? `<a href="#recenzije">Recenzije</a>` : ""}${o.show.hours ? `<a href="#lokacija">Lokacija</a>` : ""}
${tel ? `<a class="btn btn-p" href="tel:${tel}">Pozovi</a>` : `<a class="btn btn-p" href="${esc(mapsLink)}" target="_blank" rel="noopener">Mapa</a>`}</div></div></nav>

<header class="hero"><div class="wrap">
${b.rating ? `<span class="pill">${stars(b.rating)} <strong>${b.rating}</strong> · ${b.reviewCount} recenzija na Google-u</span>` : ""}
<h1>${esc(o.headline)}</h1>
<p>${esc(tagline)}</p>
<div class="cta">${tel ? `<a class="btn btn-p" href="tel:${tel}">Pozovi ${esc(b.phone)}</a>` : ""}<a class="btn btn-o" href="${esc(mapsLink)}" target="_blank" rel="noopener">Kako do nas</a></div>
</div></header>

<section><div class="wrap about">
<div class="reveal"><span class="eyebrow">O nama</span><h2>${esc(o.aboutTitle)}</h2>
<p>${esc(o.about)}</p>
<div class="stat">${b.rating ? `<div><b>${b.rating}</b>prosečna ocena</div>` : ""}${b.reviewCount ? `<div><b>${b.reviewCount}+</b>recenzija</div>` : ""}</div>
${b.amenities?.length ? `<div class="chips">${b.amenities.map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</div>` : ""}
</div><div class="ph reveal" role="img" aria-label="${esc(b.name)}"></div></div></section>

${o.show.services ? `<section id="usluge" class="soft"><div class="wrap"><span class="eyebrow">Ponuda</span><h2>Šta nudimo</h2>
<div class="grid">${t.services.map(([h, d]) => `<div class="card reveal"><div class="ico"><svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div><h3>${esc(h)}</h3><p>${esc(d)}</p></div>`).join("")}</div>
</div></section>` : ""}

${o.show.reviews && top.length ? `<section id="recenzije"><div class="wrap"><span class="eyebrow">Recenzije</span><h2>Šta kažu naši gosti</h2>
<div class="grid">${top.slice(0, 6).map((r) => `<figure class="card rev reveal"><div>${stars(r.rating)}</div><p>“${esc(r.text.length > 320 ? r.text.slice(0, 317) + "…" : r.text)}”</p><figcaption><span class="who">${esc(r.author)}</span> <span class="when">· ${esc(r.time)}</span></figcaption></figure>`).join("")}</div>
</div></section>` : ""}

${o.show.gallery && gallery.length ? `<section class="soft"><div class="wrap"><span class="eyebrow">Galerija</span><h2>Pogledajte nas</h2>
<div class="gal">${gallery.map((p, i) => `<img src="${esc(p)}" alt="${esc(b.name)} – fotografija ${i + 1}" loading="lazy">`).join("")}</div></div></section>` : ""}

${o.show.hours ? `<section id="lokacija"><div class="wrap visit">
<div class="reveal"><span class="eyebrow">Posetite nas</span><h2>Radno vreme</h2>
${b.hours?.length ? `<table>${b.hours.map((h) => { const [d, ...rest] = h.split(":"); return `<tr><td>${esc(d)}</td><td>${esc(rest.join(":").trim())}</td></tr>`; }).join("")}</table>` : "<p>Pozovite nas za informacije o radnom vremenu.</p>"}
<p style="margin-top:20px"><strong>Adresa:</strong> ${esc(b.address)}</p></div>
<iframe class="reveal" title="Mapa – ${esc(b.name)}" loading="lazy" src="https://www.google.com/maps?q=${mapQ}&output=embed"></iframe>
</div></section>` : ""}

${o.show.contact ? `<section style="padding-top:0"><div class="wrap"><div class="contact reveal">
<h2>Vidimo se uskoro!</h2><p>Pozovite nas ili svratite — rado ćemo vam pomoći.</p>
<div class="cta" style="justify-content:center">${tel ? `<a class="btn btn-p" href="tel:${tel}">Pozovi ${esc(b.phone)}</a>` : ""}<a class="btn btn-o" href="${esc(mapsLink)}" target="_blank" rel="noopener">Otvori u Google Maps</a></div>
</div></div></section>` : ""}

<footer>© ${new Date().getFullYear()} ${esc(b.name)} · ${esc(b.address)}</footer>
${tel ? `<div class="float"><a class="btn btn-p" style="width:100%;justify-content:center" href="tel:${tel}">Pozovi odmah</a></div>` : ""}
<script>
const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting){x.target.classList.add('on');io.unobserve(x.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
// In-page links scroll inside this page (also when it is shown in a preview frame, where "#..." would otherwise load the parent site).
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const id=a.getAttribute('href').slice(1);const el=id&&document.getElementById(id);window.scrollTo({top:el?el.getBoundingClientRect().top+scrollY-72:0,behavior:'smooth'})});
</script>
</body></html>`;
}
