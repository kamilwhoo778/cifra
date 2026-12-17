# Načas 1.1.0 pre web a iPhone

V aplikácii otvor **Prehľad → Doklady**. Rovnaké záznamy sa dajú spracovať na webe aj v aplikácii po prihlásení do rovnakého účtu a nasadení databázovej migrácie. Na iPhone je ďalší vstup v karte **Viac**. Vzhľad sa dá nastaviť v **Doklady → Vzhľad a zabezpečenie**.

## Nasadenie webu

1. Vlož celý obsah webového ZIP do koreňa repozitára. Ponechaj adresáre `work`, `functions`, `assets` a `supabase` aj aktualizovaný `.gitignore`. V `work` musia byť aj `books.js`, `desk*.js`, `desk.css` a `theme.css`.
2. V Cloudflare Pages použi Node.js 20 alebo novší, príkaz `npm run build` a výstupný priečinok `dist`. Na lokálne zostavenie najprv spusti `npm ci`. Priečinok `functions` zostáva vedľa `dist`. Aplikácia je na ceste `/app`.
3. Na iPhone podpíš IPA vo Featheri rovnakým profilom a identifikátorom ako predchádzajúcu verziu. Pred preinštalovaním synchronizuj údaje a zálohuj záznamy, ktoré zostávajú v zariadení. Web a IPA majú vlastné kópie rozhrania. Aktualizácia webu nevymení rozhranie v už nainštalovanej IPA.

## Databáza účtu

Najprv zálohuj aktuálny projekt Supabase. Existujúca aplikácia používa pôvodnú konfiguráciu verejného klienta. V Supabase SQL Editore spusti chýbajúce migrácie podľa dátumu. Po `20261214_invoice_consistency.sql` aplikuj [20261214_lock_handle_new_user.sql](supabase/migrations/20261214_lock_handle_new_user.sql) a potom [20261217_books.sql](supabase/migrations/20261217_books.sql). Pri prázdnej databáze začni `supabase/schema.sql` a aplikuj migrácie postupne.

- Migrácia pridáva tabuľky `nacas_books` a `nacas_jobs`, riadenie prístupu podľa vlastníka, verzie záznamov, funkcie pre plánovač a dodatočnú ochranu tabuliek pri zapnutom druhom faktore. Používateľom s aktívnym druhým faktorom vydá server údaje až po jeho overení. Pred zapnutím druhého faktora aktualizuj všetky používané klienty a povoľ TOTP v Supabase Auth.
- Bez migrácie zostávajú nové typy dokladov a prílohy v IndexedDB konkrétneho účtu a zariadenia. Pôvodná fakturácia používa pôvodné tabuľky. Po migrácii otvor **Doklady → Synchronizácia** a vyber **Synchronizovať**. Pri konflikte dvoch úprav vyber verziu, ktorú chceš zachovať.
- Funkcia **Záloha** exportuje nové lokálne záznamy vrátane príloh do JSON. Uchovávaj súbor súkromne. Obnova doplní chýbajúce doklady rovnakého účtu. Pravidlá, nastavenia a pohyby priamo z Fio sa z JSON neobnovujú. Pôvodné faktúry, klientov a profil zálohuj samostatne v Supabase.
- Prílohy sa ukladajú spolu s dokladom. Limity sú 2,5 MB pre PDF a 15 MB pre vstupnú fotku, ktorú aplikácia pred uložením zmenší. Pri veľkom archíve sleduj veľkosť databázy a úložiska zariadenia.

## Automatizácia na serveri

Pravidlá sú predvolene vypnuté. Na automatické vystavovanie musí bežať plánovač aj vtedy, keď je mobil vypnutý. Postup pre správcu Supabase je nasledujúci.

1. V správe Edge Functions nastav `NACAS_CRON_SECRET` na náhodnú hodnotu s aspoň 32 znakmi. Použi napríklad výstup `openssl rand -hex 32`. Rovnakú hodnotu ulož v Supabase Vault pod názvom `nacas_cron_secret`. Do Vault pridaj aj `nacas_project_url` s hodnotou URL vlastného projektu Supabase bez koncovej lomky. Žiadne súkromné hodnoty nepridávaj do GitHubu, HTML ani do IPA.
2. Pre pripomienky nastav v Edge Functions aj `RESEND_API_KEY` a `REMINDER_FROM_EMAIL` s adresou z overenej domény. Štandardné serverové hodnoty `SUPABASE_URL` a `SUPABASE_SERVICE_ROLE_KEY` dodáva Supabase. Manuálne odosielanie cez vlastnú e-mailovú aplikáciu opisuje [EMAIL.md](EMAIL.md).
3. V adresári webu použi prihlásenú Supabase CLI pre správny projekt a spusti `supabase functions deploy nacas-jobs --no-verify-jwt`. Funkcia prijíma iba POST a vyžaduje samostatný tajný údaj v hlavičke `x-nacas-secret`. Voľbu pre JWT používaj iba pri tejto funkcii.
4. V Supabase povoľ Cron, Vault a rozšírenie `pg_net`. Po uložení oboch hodnôt vo Vault spusti [schedule.sql](supabase/schedule.sql). Úloha volá funkciu každých 15 minút. V časti Edge Functions skontroluj výsledok nasledujúceho volania. Návratový stav 502 znamená čiastočnú chybu. Stav 403 znamená, že treba skontrolovať tajný údaj.
5. Úspešný beh sprístupní vytváranie pravidiel v časti **Doklady**. Pre pripomienky sa vyžaduje aj konfigurácia e-mailu. Pravidlo sa aktivuje výslovným zaškrtnutím v aplikácii. Vypnutie alebo zmazanie pravidla sa na serveri prejaví až po synchronizácii. V núdzi zastav úlohu v Cron.

Pravidelná faktúra vznikne z aktuálnych údajov vzorovej faktúry, so samostatným číslom začínajúcim na `R-` a novým variabilným symbolom. Termíny sa počítajú v pásme Europe/Prague. Pri výpadku sa doplní najviac jeden vynechaný termín na jedno pravidlo za beh. Vystavenie faktúry a odoslanie e-mailom sú oddelené úkony. Upomienka je jednorazová, iba na neuhradenú faktúru s nezmenenou adresou. Pri nejasnom výsledku odoslania skontroluj Resend ešte pred prípadným ručným odoslaním.

## Banka, sklad a štatistiky

- V časti **Bankové pohyby** môžeš zadať pohyb ručne alebo importovať výpis CSV či XLSX. Vzor je v okne importu. Použi stĺpce `ID, Datum, Suma, Mena, VS, Protistrana`. Záporná suma znamená výdaj. Pri podobných pohyboch je dôležité jedinečné ID. Limit jedného súboru je 2 000 pohybov a 3 MB.
- Pre voliteľný automatický import z Fio ulož v Edge Functions premennú `FIO_ACCOUNTS`. Je to objekt JSON, ktorého kľúč je UUID používateľa Supabase Auth a hodnotou je bankový token len na čítanie. Jeden záznam patrí jednému používateľovi a účtu. Funkcia načítava posledných sedem dní v EUR a CZK. Staršie obdobia importuj samostatne. Fio a ručný import rovnakého obdobia môžu vytvoriť duplicitné pohyby.
- Aplikácia navrhuje zhodu prichádzajúcej platby podľa sumy, meny a variabilného symbolu. Označenie faktúry za uhradenú vyžaduje potvrdenie. Upozornenie na nový pohyb sa zobrazuje v otvorenej aplikácii po synchronizácii. Pri zrušení väzby zostane stav úhrady zachovaný.
- Sklad spája položky predajok, prijatých faktúr a dobropisov podľa názvu a jednotky. Ostatné príjmy a výdaje sa zapisujú ručne. Na Výsledkoch podnikania sa zobrazujú zaevidované úhrady a odvody. Samotné riadky výpisu nepridávajú ďalší príjem. Zmiešané meny sa prepočítavajú aktuálnym kurzom ECB orientačne.
- Prevod zaplatenej zálohy na faktúru podporuje plnú úhradu v rovnakej sume aj mene. Pred ostrým použitím skontroluj vlastný číselný rad, daňové náležitosti a typ dokladu. Predajky a pokladničné doklady slúžia na internú evidenciu. Integrácia s eKasa, kvalifikovaný elektronický podpis, automatické vyčítanie dát z fotografií a podávanie daňových priznaní nie sú súčasťou tejto verzie.
