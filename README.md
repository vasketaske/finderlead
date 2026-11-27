# FinderLead

Pronađi lokalne biznise na Google Maps koji **nemaju sajt** i napravi im ga jednim klikom.

## Šta radi
1. **Skenira** Google Maps (Places API) za delatnost + grad, do 60 biznisa po pretrazi
2. **Filtrira** samo one bez websajta i rangira ih po *lead skoru* (broj recenzija × ocena × ima telefon)
3. **Detalji**: adresa, telefon, radno vreme, pogodnosti, prave recenzije i fotografije
4. **Napravi sajt**: gotov one-page sajt (tema po delatnosti, recenzije, mapa, SEO, JSON-LD), pregled + preuzimanje HTML-a
5. **AI prompt**: detaljan prompt sa svim podacima, za Claude Code, Cursor, Lovable, v0, Bolt…
6. *(opciono)* **Claude AI** pravi potpuno unikatan sajt direktno u aplikaciji

## Pokretanje
```bash
npm install
cp .env.example .env.local   # upiši ključeve
npm run dev                  # http://localhost:3000
```
Bez ključa aplikacija radi u **demo režimu** sa izmišljenim primerima.

## Nalozi
- Registracija i prijava (email + lozinka). Lozinke se čuvaju heširane (scrypt), a sesija u potpisanom httpOnly cookie-ju.
- Postavi `AUTH_SECRET` u `.env.local` na dug nasumičan string.
- Bez podešavanja se korisnici i lidovi čuvaju u `data/db.json` (lokalno). Kad su postavljeni `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`, sve ide u Supabase (obavezno na Vercelu).
- Generisanje sajta i prompta i čuvanje lidova traže nalog. Pretraga ne traži.

## Browser demo (jedan HTML fajl)
`artifact/build.sh dist` pravi `dist/finderlead.html` koji radi bez servera, sa demo podacima. Nalog se u toj verziji čuva samo u browseru.

## Google Maps API ključ (prava pretraga)
Bez ključa aplikacija radi u demo režimu sa izmišljenim primerima. Sa ključem skenira prave biznise:

1. https://console.cloud.google.com → napravi projekat
2. APIs & Services → Library → uključi **Places API (New)**
3. Credentials → Create credentials → API key → upiši u `GOOGLE_MAPS_API_KEY`
4. Preporuka: ograniči ključ samo na Places API (New)

Google daje mesečni besplatni kredit; jedna pretraga = do 3 Text Search poziva, otvaranje biznisa = 1 Place Details + do 8 foto poziva.

## Claude AI (opciono)
Upiši `ANTHROPIC_API_KEY` (https://console.anthropic.com) i pojaviće se dugme „Generiši unikatan sajt sa Claude AI".

## Tehnologije
Next.js 15 · Tailwind CSS 4 · lucide-react · Outfit + Inter · svetla i tamna tema · tokeni po **UI UX Pro Max** pravilima · obrazac pretrage iz **21st.dev** („Search Bar with Category Filter").

## Struktura
- `src/app/page.tsx` – ceo interfejs
- `src/lib/places.ts` – Google Places API (pretraga + detalji)
- `src/lib/site-template.ts` – generator sajta
- `src/lib/prompt.ts` – generator AI prompta
- `src/components/Logo.tsx` + `brand-paths.ts` – FinderLead logo (vektor), favicon u `src/app/icon.svg`
- `src/lib/categories.ts` – delatnost → Google tip (npr. Stomatolozi → `dentist`), pretraga vraća samo tu delatnost

## Objava na Vercel (sa Supabase bazom)

**1. Supabase (baza za naloge i lidove)**
1. https://supabase.com → New project (region: Frankfurt / `eu-central-1`).
2. SQL Editor → nalepi sadržaj `supabase/schema.sql` → Run.
3. Project Settings → API: kopiraj **Project URL** i **service_role** ključ (tajni ključ, nikad ga ne stavljaj u kod).

**2. Vercel**
1. https://vercel.com → Add New → Project → izaberi GitHub repo `finderlead` → Import (Next.js se prepoznaje sam).
2. Pre klika na Deploy otvori **Environment Variables** i dodaj:

| Ime | Vrednost |
|---|---|
| `GOOGLE_MAPS_API_KEY` | Google ključ sa uključenim Places API (New) |
| `AUTH_SECRET` | dug nasumičan string (npr. `openssl rand -hex 32`) |
| `SUPABASE_URL` | Project URL iz Supabase-a |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role ključ iz Supabase-a |
| `ANTHROPIC_API_KEY` | (opciono) za dugme „Generiši unikatan sajt sa Claude AI" |

3. Deploy. Svaki sledeći push na `main` automatski objavljuje novu verziju.

**3. Google ključ – zaštita**
U Google Cloud → Credentials → tvoj ključ → API restrictions: dozvoli samo **Places API (New)**. Ključ se koristi samo na serveru, nikad ne ide u browser.

## Planovi (Free / Pro / Ultra)

| | Free | Pro $4.99 | Ultra $9.99 |
|---|---|---|---|
| Otključani lidovi po skenu | 3 | 20 | svi |
| Editor sajta + preuzimanje | – | ✓ | ✓ |
| Objavljeni sajtovi (`/s/ime-sajta`) | – | 3 | neograničeno |

- Limiti su u `src/lib/plans.ts`. Zaključani lidovi se šalju bez imena, adrese i telefona (`src/lib/gate.ts`).
- **Nadogradnja baze:** pokreni `supabase/migrations/002_plans_and_sites.sql` u Supabase SQL Editoru (dodaje kolonu `plan` i tabelu `sites`).
- **Tvoj nalog = Ultra:** u Vercel dodaj `ADMIN_EMAILS=tvoj@email.com`.
- **Ručna aktivacija plana:** Supabase → Table Editor → `users` → kolona `plan` → upiši `pro` ili `ultra`.
- **Kontakt za nadogradnju (opciono):** `NEXT_PUBLIC_CONTACT_EMAIL` – prikazuje se u prozoru za nadogradnju dok online plaćanje nije povezano.

## Uloge, admin i pokloni
- **Uloge:** `user`, `admin`, `dev` (kolona `role` u tabeli `users`). Najsigurnije: u Vercel dodaj `DEV_EMAILS=tvoj@email.com` (Dev) ili `ADMIN_EMAILS=...` (Admin) i uradi Redeploy. Admin i Dev vide stranicu **Admin** i uvek imaju Ultra. Samo Dev može da menja uloge.
- **Pokloni:** Admin → Korisnici → **Pokloni** → plan, trajanje i poruka. Korisnik pri sledećem otvaranju sajta dobija prozor sa poklonom (od koga je, koji plan i koliko traje). Kad poklon istekne, plan se vraća na Free.
- **Nadogradnja baze:** pokreni `supabase/migrations/003_roles_gifts_billing.sql`. Ona i nalogu `VaskeDev` daje ulogu Dev.

## Naplata (Lemon Squeezy)
Bez mesečne pretplate: Lemon Squeezy uzima procenat po prodaji i kao „merchant of record“ sam rešava PDV za kupce iz celog sveta.
1. Napravi nalog na lemonsqueezy.com i prodavnicu.
2. Napravi proizvod **FinderLead** sa dve mesečne pretplate: **Pro $4.99** i **Ultra $9.99**.
3. Za svaku varijantu kopiraj **Share link** (checkout URL) i **Variant ID**.
4. Settings → Webhooks → dodaj `https://TVOJ-DOMEN/api/billing/webhook`, izaberi sve `subscription_*` događaje i upiši tajnu (signing secret).
5. U Vercel dodaj:

| Ime | Vrednost |
|---|---|
| `LEMONSQUEEZY_CHECKOUT_PRO` | checkout link za Pro |
| `LEMONSQUEEZY_CHECKOUT_ULTRA` | checkout link za Ultra |
| `LEMONSQUEEZY_VARIANT_PRO` | Variant ID za Pro |
| `LEMONSQUEEZY_VARIANT_ULTRA` | Variant ID za Ultra |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | signing secret iz koraka 4 |

Dok ovo nije podešeno, dugme „Izaberi Pro/Ultra“ prikazuje ručnu aktivaciju.
