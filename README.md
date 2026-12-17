# Načas

**Verzia 1.1.0** · [Nasadenie nových dokladov, synchronizácie, 2FA a plánovača](NASADENIE-1.1.md)

Webová aplikácia pre vystavovanie faktúr v Česku a na Slovensku. Podporuje firemné profily, klientov, uložené položky, EUR/CZK, DPH, PDF, českú QR Platbu, slovenský PAY by square, export a synchronizáciu cez Supabase.

## Aktualizácia existujúcej aplikácie

Obsah archívu vlož do koreňa repozitára vrátane priečinkov `work/`, `functions/`, `assets/` a `supabase/`. Projekt zostaví Cloudflare Pages príkazom `npm run build` do priečinka `dist`. Použi Node.js 24.

**Supabase sa aktualizuje samostatne.** Po migráciách [20261214_invoice_consistency.sql](supabase/migrations/20261214_invoice_consistency.sql) a [20261214_lock_handle_new_user.sql](supabase/migrations/20261214_lock_handle_new_user.sql) aplikuj [20261217_books.sql](supabase/migrations/20261217_books.sql). Pri staršej verzii postupuj podľa [návodu k verzii 1.1](NASADENIE-1.1.md).

[Zmeny v aplikácii a výsledky testovania](AUDIT.md)

- V Nastaveniach na karte **Logo** vyber logo alebo nahraj nové. V náhľade faktúry sa dá nastaviť veľkosť od 40 do 200 %. Každé z najviac piatich log má vlastnú veľkosť. Stlač **Uložiť zmeny**. Verejný odkaz na faktúru používa aktuálne vybrané logo z profilu. Ostatné logá zostanú súkromné. Bez novej migrácie sa knižnica a mierka uchovajú iba v danom prehliadači.
- Na Prehľade aj vo Faktúrach označíš faktúru ako uhradenú fajkou pri stave. Uloží sa dnešný dátum. Voľba **Späť** je dostupná šesť sekúnd.
- Na Prehľade vyber rok. Kliknutím na mesiac zobrazíš sumy za daný mesiac, opätovným kliknutím sa vrátiš k celému roku. Rebríček klientov je za celý vybraný rok. Pri starších uhradených faktúrach bez dátumu platby používa graf ako náhradný dátum deň vystavenia.
- Cez **Zapísať odvody** na Prehľade alebo vo Financiách zadaj typ, sumu a dátum skutočnej platby. Funguje aj zápis ôsmich číslic bez bodiek, napríklad `08032025`. Minulé platby sa dajú upraviť vo Financiách. Menu zvoľ pri každom zápise samostatne.

## Spoločný prehľad EUR a CZK

Menu vyber priamo na faktúre vedľa DPH. Jeden klient môže mať faktúry v oboch menách. Pri zmiešaných sumách sa zobrazí rozpis v pôvodných menách a orientačný súčet označený ≈ v mene podľa krajiny firmy (SK → EUR, CZ → CZK). Ak krajina chýba, použije sa jazyk rozhrania. Zmena meny na novej faktúre nemení uložené doklady.

Prehľad používa aj pri starších obdobiach posledný dostupný referenčný kurz ECB. Dátum a kurz sú uvedené pri prehľade. Nejde o účtovný prepočet ku dňu platby. Pri výpadku sa použije uložený kurz mladší ako sedem dní. Bez platného kurzu sa sumy aj grafy zobrazia oddelene.

Do koreňa repozitára nahraj aj priečinok `functions/`. Cloudflare Pages nasadí `functions/api/eur-czk.js` ako `/api/eur-czk`. Funkcia číta verejný kurz ECB bez údajov z faktúr. Po nasadení over, že cesta vracia JSON s hodnotami `date` a `czk`. Samotný statický priečinok `dist/` ani lokálna ukážka cez Python túto funkciu nespúšťajú.

## Lokálny vývoj

Požiadavka: Node.js 24 alebo novší.

```bash
npm ci
npm run verify
```

Príkaz skontroluje syntax, spustí regresné testy, vytvorí produkčný build a testy zopakuje nad výsledným zdrojom. Výstupom sú:

- `index.html` a `sk/index.html` – česká a slovenská úvodná stránka
- `app.html` – aplikácia, na webe dostupná na `/app` (`noindex`)
- `404.html`, `robots.txt`, `sitemap.xml`
- `outputs/faktury-dashboard.html` – kópia aplikácie

## Architektúra webu

| URL | Súbor | Obsah |
| --- | --- | --- |
| `/` | `index.html` | landing page v češtine |
| `/sk/` | `sk/index.html` | landing page v slovenčine |
| `/app` | `app.html` | prihlásenie a aplikácia |
| `/faktura/<id>` | `app.html` (rewrite) | verejný náhľad faktúry |
| `/kontakt` | `app.html` (rewrite) | kontaktný formulár |
| `/qr-platba/` | `qr-platba/index.html` | bezplatný generátor PAY by square a QR Platby |
| `/vzor-faktury/` | `vzor-faktury/index.html` | povinné údaje faktúry SK/CZ so vzorom |

Pravidlá sú v `_redirects` a `_headers` (Cloudflare Pages). Landing page presmeruje odkazy z e-mailov Supabase (`#access_token`, `?code=`) do `/app`, prihlásenému používateľovi ukáže „Otvoriť aplikáciu“.

Zdroj marketingového webu je v `work/landing/`: texty (`copy.js`, `copy-extra.js`), štýly (`landing.css`) a generátor (`build-landing.js`), ktorý vytvorí obe jazykové verzie so štruktúrovanými dátami (Organization, WebSite, SoftwareApplication, FAQPage), `hreflang` a Open Graph obrázkami (`assets/og-sk.png`, `assets/og-cs.png`).

## Dizajnový systém

- **Logo:** slovná značka NAČAS s ciferníkom v Č (`assets/brand/nacas-logo.svg`), symbol samostatne (`assets/brand/nacas-icon.svg`, `favicon.svg`). Rovnaké na webe, v aplikácii aj v OG obrázkoch.
- **Farby:** Načas Blue `#3157D5` (jediný akcent, aj v logu), Deep Ink `#172033`, Warm Paper `#F6F5F1` (web), App Background `#F7F8FA`; stavové farby len pre stav faktúry.
- **Písmo:** Figtree (nadpisy, tlačidlá, sumy), Inter (rozhranie a text od 16 px nižšie). Obe self-hosted v `assets/fonts` vrátane latin-ext pre č, ř, ľ, ŕ.
- **Tlačidlá:** primárne (jedno na plochu) → sekundárne → textové → ikonové; nebezpečné akcie sú tichý text alebo v ponuke. Výšky 32 / 40 / 44 px.
- **Pohyb:** Posúvaním sa faktúra vysunie z obálky. Po otvorení notebooku sa automaticky spustí ukážka editora. Podrobnosti sú v [POHYB.md](POHYB.md). Stránka rešpektuje `prefers-reduced-motion`.
- Vrstva identity v aplikácii: `work/nacas-identity.css` (prepisuje staršie témy na jednu paletu).

## Supabase

SQL súbory spúšťaj v Supabase SQL Editore v tomto poradí:

1. `supabase/schema.sql`
2. migrácie v `supabase/migrations` podľa dátumu

Migrácia `20260731_security_and_atomic_invoices.sql`:

- sprísňuje RLS položiek faktúr,
- pridáva index podľa používateľa,
- pridáva transakčné uloženie faktúry spolu s položkami.

Používaj iba verejný publishable kľúč v klientovi. Service-role kľúč ani databázové heslo nesmú byť súčasťou repozitára.

## Cloudflare Pages

- Build command: `npm run build`
- Výstup: `dist/` – určuje ho `wrangler.toml` (`pages_build_output_dir`). Na web ide iba verejný web; zdrojáky, testy, SQL a `outputs/` zostávajú len v repozitári.
- Knižnice tretích strán sú pripnuté a hostované v `assets/vendor/` (Supabase 2.120.0, jsPDF 2.5.1, SheetJS 0.18.5, bysquare 4.1.4, qrcode-generator 1.4.4). Žiadne CDN za behu.
- jsPDF, PDF písma (`assets/vendor/pdf-fonts.js`, generuje build) a SheetJS sa načítajú až pri prvom PDF alebo exporte.
- Bezpečnostné hlavičky a CSP sú v `_headers`; prehliadač načítava kurz z vlastnej domény a používateľské údaje z projektu Supabase.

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

Idempotentná migrácia je `supabase/migrations/20260803_backend_reliability.sql`. Doplňuje chýbajúce stĺpce, RLS, atómové uloženie faktúr, validačné triggery a aktualizáciu časových značiek.

## Faktúry a pripomienky e-mailom

Aplikácia používa funkciu Supabase `send-reminder` s oprávneniami prihláseného používateľa a službu Resend. [Postup nasadenia a overenia doručenia](EMAIL.md) zahŕňa nastavenie overeného odosielateľa, kontrolu databázy a samostatné nasadenie funkcie. Samotné nahratie súborov na GitHub aktualizuje iba webovú časť.

## Opakované faktúry a verejný odkaz

Zaškrtni **Pripomenúť vystavenie o mesiac**. Na Prehľade sa v príslušný deň objaví voľba **Vystaviť znova**. Ak v ďalšom mesiaci rovnaký deň neexistuje, pripomienka sa zobrazí posledný deň mesiaca. Aplikácia pripraví kópiu na kontrolu s novým číslom, dátumami a pôvodnou dĺžkou splatnosti. Odoslanie vždy potvrdzuje používateľ.

V detaile cez **Viac → Kopírovať verejný odkaz** získaš odkaz `/faktura/<token>` na doklad bez prihlásenia. Odkaz môže otvoriť každý, kto ho má. Zdieľaj ho len so zamýšľaným príjemcom. Verejný náhľad a jeho PDF zobrazujú z odberateľa len názov. Kompletné PDF s fakturačnými údajmi klienta stiahni po prihlásení alebo odošli cez **E-mail**. Po označení úhrady sa QR kód skryje.
