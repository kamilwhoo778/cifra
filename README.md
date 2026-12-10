# Načas

Webová aplikácia pre vystavovanie faktúr v Česku a na Slovensku. Podporuje firemné profily, klientov, uložené položky, EUR/CZK, DPH, PDF, českú QR Platbu, slovenský PAY by square, export a synchronizáciu cez Supabase.

## Lokálny vývoj

Požiadavka: Node.js 20 alebo novší.

```bash
npm run verify
```

Príkaz skontroluje syntax, spustí regresné testy, vytvorí produkčný build a testy zopakuje nad výsledným zdrojom. Výstupom sú:

- `index.html` a `cz/index.html` – statická landing page (SK a CZ), ~64 kB, bez externých skriptov
- `app.html` – aplikácia, na webe dostupná na `/app` (`noindex`)
- `404.html`, `robots.txt`, `sitemap.xml`
- `outputs/faktury-dashboard.html` – kópia aplikácie

## Architektúra webu

| URL | Súbor | Obsah |
| --- | --- | --- |
| `/` | `index.html` | landing page v slovenčine |
| `/cz/` | `cz/index.html` | landing page v češtine |
| `/app` | `app.html` | prihlásenie a aplikácia |
| `/faktura/<id>` | `app.html` (rewrite) | verejný náhľad faktúry |
| `/kontakt` | `app.html` (rewrite) | kontaktný formulár |
| `/qr-platba/` | `qr-platba/index.html` | bezplatný generátor PAY by square a QR Platby |
| `/vzor-faktury/` | `vzor-faktury/index.html` | povinné údaje faktúry SK/CZ so vzorom |
| `/cz/qr-platba/` | `cz/qr-platba/index.html` | česká verzia generátora QR platby |
| `/cz/vzor-faktury/` | `cz/vzor-faktury/index.html` | česká verzia vzoru faktúry (CZ ukážka, Kč) |

Pravidlá sú v `_redirects` a `_headers` (Cloudflare Pages). Landing page presmeruje odkazy z e-mailov Supabase (`#access_token`, `?code=`) do `/app`, prihlásenému používateľovi ukáže „Otvoriť aplikáciu“.

Zdroj marketingového webu je v `work/landing/`: texty (`copy.js`, `copy-extra.js`), štýly (`landing.css`) a generátor (`build-landing.js`), ktorý vytvorí obe jazykové verzie so štruktúrovanými dátami (Organization, WebSite, SoftwareApplication, FAQPage), `hreflang` a Open Graph obrázkami (`assets/og-sk.png`, `assets/og-cs.png`).

## Dizajnový systém

- **Logo:** slovná značka NAČAS s ciferníkom v Č (`assets/brand/nacas-logo.svg`), symbol samostatne (`assets/brand/nacas-icon.svg`, `favicon.svg`). Rovnaké na webe, v aplikácii aj v OG obrázkoch.
- **Farby:** Načas Blue `#3157D5` (jediný akcent, aj v logu), Deep Ink `#172033`, Warm Paper `#F6F5F1` (web), App Background `#F7F8FA`; stavové farby len pre stav faktúry.
- **Písmo:** Instrument Sans (nadpisy, sumy), Inter (rozhranie). Obe self-hosted v `assets/fonts` vrátane latin-ext pre č, ř, ľ, ŕ.
- **Tlačidlá:** primárne (jedno na plochu) → sekundárne → textové → ikonové; nebezpečné akcie sú tichý text alebo v ponuke. Výšky 32 / 40 / 44 px.
- **Pohyb:** jediný orchestrovaný moment – časová os faktúry na úvode dobehne k úhrade pred splatnosťou („načas“). Rešpektuje `prefers-reduced-motion`.
- Vrstva identity v aplikácii: `work/nacas-identity.css` (prepisuje staršie témy na jednu paletu).

## Supabase

SQL súbory spúšťaj v Supabase SQL Editore v tomto poradí:

1. `supabase/schema.sql`
2. migrácie v `supabase/migrations` podľa dátumu

Najnovšia migrácia `20260731_security_and_atomic_invoices.sql`:

- sprísňuje RLS položiek faktúr,
- pridáva index podľa používateľa,
- pridáva transakčné uloženie faktúry spolu s položkami.

Používaj iba verejný publishable kľúč v klientovi. Service-role kľúč ani databázové heslo nesmú byť súčasťou repozitára.

## Cloudflare Pages

- Build command: `npm run build`
- Výstup: `dist/` – určuje ho `wrangler.toml` (`pages_build_output_dir`). Na web ide iba verejný web; zdrojáky, testy, SQL a `outputs/` zostávajú len v repozitári.
- Knižnice tretích strán sú pripnuté a hostované v `assets/vendor/` (Supabase 2.120.0, jsPDF 2.5.1, SheetJS 0.18.5, bysquare 4.1.4, qrcode-generator 1.4.4). Žiadne CDN za behu.
- jsPDF, PDF písma (`assets/vendor/pdf-fonts.js`, generuje build) a SheetJS sa načítajú až pri prvom PDF alebo exporte.
- Bezpečnostné hlavičky a CSP sú v `_headers`; aplikácia smie volať iba svoj Supabase projekt.

## Testy

```bash
npm test
npm run check
npm run build
```

Automatické testy pokrývajú zaokrúhľovanie peňazí, DPH, desatinné množstvá, oddelenie cache používateľov, databázové hardening pravidlá a jazykový kód.

## Kontrola živého backendu

Po nasadení migrácií over živý Supabase projekt príkazom:

```bash
npm run backend:smoke
```

Najnovšia idempotentná migrácia je `supabase/migrations/20260803_backend_reliability.sql`. Doplňuje chýbajúce stĺpce, RLS, atómové uloženie faktúr, validačné triggery a aktualizáciu časových značiek.

## Pripomienky platby

Migrácia `supabase/migrations/20260806_payment_reminders.sql` dopĺňa stĺpec `invoices.reminder_sent_at`. Tlačidlo „Poslať pripomienku" v detaile faktúry (viditeľné iba pri faktúre po splatnosti so zadaným e-mailom klienta) volá Edge Function `supabase/functions/send-reminder`, ktorá odošle e-mail cez Resend a označí čas odoslania.

Nasadenie (jednorazovo, mimo tohto repozitára):

1. Vytvor si účet na [resend.com](https://resend.com) a over doménu, z ktorej sa budú pripomienky odosielať (alebo dočasne použi sandbox adresu `onboarding@resend.dev`).
2. `supabase login` a `supabase link --project-ref <tvoj-project-ref>` (ak ešte nie je CLI napárované na projekt).
3. `supabase secrets set RESEND_API_KEY=<tvoj_kluc>` — voliteľne aj `supabase secrets set REMINDER_FROM_EMAIL=<over-a-adresa>`.
4. `supabase functions deploy send-reminder`
5. Spusti `supabase/migrations/20260806_payment_reminders.sql` v Supabase SQL Editore (rovnaký postup ako pri predošlých migráciách vyššie).

Function nikdy nepoužíva service-role kľúč — pracuje s JWT prihláseného používateľa, takže rovnaké RLS pravidlá ako v aplikácii platia aj tu.

## Opakované faktúry, prehľad podľa veku a verejný odkaz

Migrácia `supabase/migrations/20260807_recurring_and_public_invoices.sql`:

- pridáva `invoices.is_recurring` (checkbox „Opakovaná faktúra" vo formulári faktúry) a `invoices.public_token` (náhodné UUID, jedinečné pre každú faktúru),
- znovu vytvára `save_invoice_with_items` s podporou `is_recurring`,
- pridáva funkciu `get_public_invoice(p_token)` — jediné miesto, kde má anonymný návštevník prístup k dátam faktúry, iba na základe presnej zhody tokenu. Žiadna tabuľka nemá RLS politiku pre `anon`, prístup ide vždy len cez túto funkciu.

Táto migrácia nevyžaduje žiadnu novú Edge Function ani nový secret — stačí ju spustiť v Supabase SQL Editore rovnako ako predošlé.

Na dashboarde pribudol prehľad neuhradených faktúr podľa veku (do splatnosti / 1–30 / 31–60 / 60+ dní) a panel s opakovanými faktúrami, ktoré je čas zopakovať (tlačidlo použije už existujúcu funkciu duplikácie faktúry). V detaile faktúry pribudlo tlačidlo „Kopírovať verejný odkaz" — skopíruje `/faktura/<token>`, verejne dostupnú, needitovateľnú stránku s náhľadom faktúry a QR platbou, bez prihlásenia.
