# Načas – audit aplikácie a rozhrania

**14. december 2026** · Slovenská a česká verzia

## Čo treba pri aktualizácii urobiť

1. Do koreňa repozitára vlož obsah ZIP súboru. Cloudflare Pages používa príkaz `npm run build` a výstupný priečinok `dist`. Priečinok `functions` nechaj vedľa `dist`. Obsahuje vyhľadávanie podľa IČO a kurz ECB.
2. V SQL Editore Supabase spusti chýbajúce migrácie v poradí podľa dátumu. Ak máš už nasadenú knižnicu log z 13. decembra, stačí [20261214_invoice_consistency.sql](supabase/migrations/20261214_invoice_consistency.sql). Migrácia pridáva poradie položiek a identifikátor série. Historické faktúry neprepisuje.
3. Over, či v Supabase beží pribalená verzia funkcie `send-reminder`. Nasadenie webu funkciu Supabase nezmení. Nastavenie odosielateľa a Resend opisuje [EMAIL.md](EMAIL.md).

## Výsledok kontroly

| Oblasť | Oprava a správanie po zmene |
| --- | --- |
| Prvý vstup | Prázdny účet ponúkne začatie prvej faktúry. Po doplnení povinných údajov dodávateľa otvorí editor. |
| Faktúry | Výpočet používa zaokrúhľovanie po riadkoch. Dva rovnaké riadky zostanú samostatné. Náhľad, súčet a PDF vychádzajú z rovnakých hodnôt. |
| Úhrada | Fajka pri stave označí úhradu. Šesť sekúnd je dostupná voľba Späť. Úprava faktúry zachová dátum úhrady. Zaplatený doklad už nezobrazuje platobný QR kód. |
| Dátumy a série | Dnešná splatnosť sa nepočíta ako omeškanie. Mesačná pripomienka rešpektuje dĺžku mesiaca. Ďalšia faktúra pre rovnakého klienta môže patriť do inej série. |
| Prehľad a financie | Príjmy vychádzajú z dátumu úhrady. Odvody možno zadať spätne. Filtre a exporty rešpektujú vybraný rozsah. Vedľa orientačného súčtu EUR a CZK ostávajú pôvodné sumy. |
| Klienti a položky | Vyhľadávanie funguje bez diakritiky. Oneskorená odpoveď registra neprepíše ručné zmeny. Cenu z katalógu v inej mene možno prepočítať po potvrdení alebo zadať ručne. |
| Firma a logo | Karty Firma, Logo a Šablóna sprístupňujú jednu časť naraz. Úpravy ostávajú v pamäti počas navigácie v aplikácii. Logo sa ukladá samostatne v náhľade. Každé z piatich log si pamätá svoju veľkosť. |
| Pripojenie | Rozpracovaná nová faktúra sa ukladá lokálne. Po návrate spojenia sa najskôr synchronizuje nový klient, potom jeho faktúra vrátane úhrady. Pri nedostupnom úložisku sa zobrazí chyba. |
| PDF a odkaz | Dlhé texty pokračujú na ďalších stranách. Verejný odkaz ukazuje len vybrané údaje vrátane aktívneho loga. E-mail a adresu odberateľa obsahuje úplné PDF z účtu. |
| E-mail | Pred odoslaním možno doplniť adresu. Pri chybe ostáva text v otvorenom formulári. Dvojité kliknutie nespúšťa dve odoslania. |
| Účet a ovládanie | Upravená obnova hesla, odhlásenie, návrat z dialógov, prepínanie jazyka, ovládanie klávesnicou a názvy tlačidiel pre čítačky obrazovky. |

## Overenie

- `npm run verify` vykonalo 102 testov pred zostavením a rovnakých 102 po ňom.
- Chromium a WebKit prešli scenármi s fiktívnymi účtami. Kontrola rozloženia zahŕňala šírky 320, 390, 768, 1 024 a 1 440 px. Testovali sa aj dlhé názvy a veľké sumy.
- V 28 kontrolách cez axe-core na šírkach 390 a 1 440 px nezostalo hlásené porušenie z kontrolovaných pravidiel WCAG A a AA. Automatická kontrola nepokrýva všetky požiadavky prístupnosti.
- Export do PDF prešiel s jednou aj jedenástimi stranami. Overené boli aj filtrované CSV a XLSX, oba druhy QR kódov a zmena veľkosti loga na 165 %.
- Lokálny PostgreSQL cez PGlite overil celú schému, 14 migrácií, opakované spustenie poslednej migrácie, oddelenie účtov, verejný výstup a vrátenie neúspešného zápisu.

## Hranice kontroly

Testy nepoužili živé účty ani skutočné odosielanie cez Resend. Úspech doručenia závisí od nasadenia funkcie, kľúča a overenej domény. Mobilné kontroly prebehli v emulovaných rozmeroch prehliadačov. Plynulosť na konkrétnom iPhone treba posúdiť na danom zariadení.

Pri starších faktúrach bez uloženého poradia nemožno vždy obnoviť pôvodné poradie rovnakých časových pečiatok. Nové poradie sa uloží pri najbližšom uložení faktúry po migrácii. Orientačný prepočet používa posledný dostupný referenčný kurz ECB, aj pri historických dokladoch. Počas výpadku bez platného kurzu sa sumy zobrazia oddelene.

## Opakovanie testov

Základná kontrola vyžaduje Node.js 24. Test databázy a prehliadačov má samostatné voliteľné závislosti.

```sh
npm ci
npm run verify
npm install --no-save --package-lock=false @electric-sql/pglite@0.6.3
npm run test:db
python3 -m pip install playwright pymupdf
python3 -m playwright install chromium webkit
npm run test:ui
```

Test rozhrania spúšťa dočasný server na lokálnej adrese a blokuje externé požiadavky. Ukážky sú v priečinku [ukazky](ukazky/).
