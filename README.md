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

| | Free | Pro $24.99 | Ultra $64.99 |
|---|---|---|---|
| Otključani lidovi po skenu | 3 | svi | svi |
| Editor sajta + preuzimanje | – | ✓ | ✓ |
| Objavljeni sajtovi (`/s/ime-sajta`) | – | 25 | 100 |
| CSV izvoz sačuvanih lidova | – | ✓ | ✓ |

- Limiti su u `src/lib/plans.ts`. Stavke u `soon` se na sajtu prikazuju sa oznakom „uskoro“ dok se ne naprave. Zaključani lidovi se šalju bez imena, adrese i telefona (`src/lib/gate.ts`).
- **Nadogradnja baze:** pokreni `supabase/migrations/002_plans_and_sites.sql` u Supabase SQL Editoru (dodaje kolonu `plan` i tabelu `sites`).
- **Tvoj nalog = Ultra:** u Vercel dodaj `ADMIN_EMAILS=tvoj@email.com`.
- **Ručna aktivacija plana:** Supabase → Table Editor → `users` → kolona `plan` → upiši `pro` ili `ultra`.
- **Kontakt za nadogradnju (opciono):** `NEXT_PUBLIC_CONTACT_EMAIL` – prikazuje se u prozoru za nadogradnju dok online plaćanje nije povezano.

## Uloge, admin i pokloni
- **Uloge:** `user`, `admin`, `dev` (kolona `role` u tabeli `users`). Najsigurnije: u Vercel dodaj `DEV_EMAILS=tvoj@email.com` (Dev) ili `ADMIN_EMAILS=...` (Admin) i uradi Redeploy. Admin i Dev vide stranicu **Admin** i uvek imaju Ultra. Samo Dev može da menja uloge.
- **Pokloni:** Admin → Korisnici → **Pokloni** → plan, trajanje i poruka. Korisnik pri sledećem otvaranju sajta dobija prozor sa poklonom (od koga je, koji plan i koliko traje). Kad poklon istekne, plan se vraća na Free.
- **Nadogradnja baze:** pokreni `supabase/migrations/003_roles_gifts_billing.sql`. Ona i nalogu `VaskeDev` daje ulogu Dev.

## Naplata (Paddle)
Paddle je „merchant of record“: naplaćuje kupcu, sam rešava PDV za kupce iz celog sveta i isplaćuje tebi (Srbija je podržana). Nema mesečne pretplate, uzima procenat po prodaji.
1. Napravi nalog na paddle.com (za probu prvo sandbox-vendors.paddle.com: isto, ali sa test karticama).
2. **Catalog → Products:** proizvod **FinderLead Pro** sa mesečnom cenom **$24.99** i **FinderLead Ultra** sa **$64.99**. Kopiraj **Price ID** (`pri_…`) obe cene.
3. **Checkout → Checkout settings:** za *Default payment link* upiši adresu sajta (npr. `https://finderlead.vercel.app`). Domen mora biti odobren u **Checkout → Website approval**.
4. **Developer tools → Authentication:** napravi **Client-side token** (`live_…` ili `test_…`) i **API key** (`pdl_…`).
5. **Developer tools → Notifications → New destination:** URL `https://TVOJ-DOMEN/api/billing/webhook`, izaberi sve `subscription.*` događaje, sačuvaj i kopiraj **Secret key**.
6. U Vercel dodaj pa uradi Redeploy:

| Ime | Vrednost |
|---|---|
| `PADDLE_CLIENT_TOKEN` | client-side token iz koraka 4 |
| `PADDLE_API_KEY` | API key iz koraka 4 (za portal: kartica, računi, otkazivanje) |
| `PADDLE_PRICE_PRO` | Price ID za Pro |
| `PADDLE_PRICE_ULTRA` | Price ID za Ultra |
| `PADDLE_WEBHOOK_SECRET` | secret key iz koraka 5 |

Sandbox i live se prepoznaju sami po ključevima (`test_…` / `pdl_sdbx_…`). Dev panel pokazuje šta je podešeno.

Dok ovo nije podešeno, dugme „Izaberi Pro/Ultra“ prikazuje ručnu aktivaciju.

## Promo kodovi (besplatni probni period)
Pokreni `supabase/migrations/004_promo_codes_paddle.sql`. U Dev panelu → **Promo kodovi** napravi kod (npr. `ULTRA24`, Ultra, 24h). Ljudi ga upisuju ispod cena ili u Podešavanja → Plan, ili otvore link `https://TVOJ-DOMEN/?promo=ULTRA24`. Bez kartice; plan se sam vrati na Free kad istekne. Svako može da iskoristi isti kod samo jednom.
