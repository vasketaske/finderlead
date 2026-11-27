import type { BusinessDetails } from "./types";

export function buildAgentPrompt(b: BusinessDetails): string {
  const reviews = b.reviews.slice(0, 5)
    .map((r) => `- ${"★".repeat(Math.round(r.rating))} ${r.author} (${r.time}): "${r.text.replace(/\s+/g, " ").trim()}"`)
    .join("\n");

  return `# Zadatak
Napravi moderan, brz i responzivan jednostranični (one-page) sajt za lokalni biznis "${b.name}". Biznis trenutno NEMA sajt — ovo mu je prvo prisustvo na internetu, i treba da ubedi vlasnika da ga kupi i posetioce da pozovu / dođu.

# Podaci o biznisu (iz Google Maps — koristi TAČNO ove podatke, ne izmišljaj kontakt)
- Naziv: ${b.name}
- Delatnost: ${b.category}
- Adresa: ${b.address}
- Telefon: ${b.phone ?? "nije dostupan — prikaži dugme 'Pronađi nas na mapi' umesto poziva"}
- Ocena: ${b.rating ?? "—"} / 5 (${b.reviewCount ?? 0} recenzija na Google-u)
${b.priceLevel ? `- Cenovni rang: ${b.priceLevel}\n` : ""}${b.summary ? `- Opis: ${b.summary}\n` : ""}${b.amenities?.length ? `- Pogodnosti: ${b.amenities.join(", ")}\n` : ""}${b.mapsUrl ? `- Google Maps link: ${b.mapsUrl}\n` : ""}${b.lat ? `- Koordinate: ${b.lat}, ${b.lng}\n` : ""}
# Radno vreme
${b.hours?.length ? b.hours.map((h) => `- ${h}`).join("\n") : "- Nije dostupno (izostavi sekciju)"}

# Prave recenzije kupaca (koristi ih kao testimonijale, citiraj doslovno)
${reviews || "- Nema recenzija (izostavi sekciju)"}
${b.photos.length ? `\n# Fotografije (prave, sa Google Maps)\n${b.photos.map((p, i) => `- Foto ${i + 1}: ${p}`).join("\n")}\n` : "\n# Fotografije\n- Nema pravih fotografija: koristi apstraktne gradijente/ilustracije u bojama brenda, NE lažne stock fotke ljudi.\n"}
# Struktura sajta
1. Navigacija (logo-tekst + linkovi + istaknuto dugme "Pozovi")
2. Hero: jak naslov koji izražava glavnu vrednost (izvedi ga iz recenzija), podnaslov, CTA "Pozovi ${b.phone ?? ""}" + "Kako do nas", ocena ★ ${b.rating ?? ""} kao social proof
3. O nama: 2–3 rečenice toplog, lokalnog teksta zasnovanog na podacima i recenzijama
4. Usluge/ponuda: 4–6 kartica tipičnih za delatnost "${b.category}" (označi ih da vlasnik može da ih izmeni)
5. Zašto mi: 3 prednosti izvučene iz onoga što kupci najčešće hvale u recenzijama
6. Recenzije: kartice sa zvezdicama i imenima
7. Radno vreme + lokacija: tabela radnog vremena i ugrađena Google mapa (iframe: https://www.google.com/maps?q=${encodeURIComponent(`${b.name} ${b.address}`)}&output=embed)
8. Kontakt: telefon (tel: link), adresa, dugme "Otvori u Google Maps"
9. Footer + sticky dugme "Pozovi" na mobilnom

# Dizajn
- Stil i paleta prilagođeni delatnosti (${b.category}); profesionalno, toplo, lokalno — ne generički template
- Tipografija: Google Fonts par (naslovi sa karakterom + čitljiv sans za tekst), osnovni tekst 16px+, line-height 1.6
- Mobile-first, bez horizontalnog skrolovanja, dodirni elementi min 44px
- Kontrast teksta najmanje 4.5:1, vidljiv fokus za tastaturu, alt tekst na slikama
- Suptilne animacije pri skrolu (poštuj prefers-reduced-motion), bez emoji ikonica (koristi SVG / Lucide)
- SEO: title, meta description, Open Graph, i JSON-LD LocalBusiness šema sa adresom, telefonom, radnim vremenom i ocenom

# Tehnički
- Jedan samostalan index.html sa Tailwind CSS (CDN) ili čistim CSS-om, bez build koraka
- Jezik sajta: srpski (latinica)
- Brzo učitavanje (lazy-load slike), validan HTML

Vrati kompletan kod sajta.`;
}
