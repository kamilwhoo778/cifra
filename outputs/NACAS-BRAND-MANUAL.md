# Načas — brand manuál

Načas je pokojná fakturačná aplikácia pre živnostníkov a malé firmy v Česku a na Slovensku. Značka nehrá na „účtovnícky softvér“. Jej prísľub je jednoduchší: práca sa zmení na profesionálny doklad a platbu bez zdržania.

## 1. Značková myšlienka

**Od práce k platbe. Načas.**

Názov sa píše `Načas`. Verzálky používame iba tam, kde sú prirodzenou súčasťou exportovaného loga. V texte nikdy nepíšeme `NAČAS` ako krikľavý nadpis.

Hodnoty značky:

- presnosť bez úradníckeho tónu,
- pokoj namiesto zahltenia,
- rýchlosť bez pocitu lacnej skratky,
- lokálnosť pre české a slovenské podnikanie.

## 2. Logo a symbol

Primárne logo je slovná značka `NAČAS` z geometrických verzálok. Mäkčeň a písmeno Č tvorí modrý ciferník s ručičkami: presný termín, „načas“. Verzálky patria iba logu; v texte sa značka píše `Načas`.

- Primárne logo: `assets/brand/nacas-logo.svg` (písmená Deep Ink, ciferník Načas Blue).
- Samostatný symbol (favicon, ikona aplikácie): `assets/brand/nacas-icon.svg`, `favicon.svg`.
- To isté logo používa web, prihlásenie, bočný panel aplikácie, verejná faktúra aj OG obrázky.
- Minimálna výška loga: 16 px. Ochranná zóna: aspoň výška písmena zo všetkých strán.
- Logo nenaťahujeme, neotáčame, nevkladáme do farebného štvorca a nepridávame tieň.

## 3. Farby

| Úloha | Farba | Použitie |
| --- | --- | --- |
| Načas Blue | `#3157D5` | primárne akcie, aktívny stav, linky |
| Deep Ink | `#172033` | nadpisy, navigácia, tmavé plochy |
| Warm Paper | `#F6F5F1` | marketingové pozadie a dokumentový tón |
| App Background | `#F7F8FA` | pracovná plocha aplikácie |
| White | `#FFFFFF` | formuláre, tabuľky, PDF |
| Rule | `#E3E4E8` (web) / `#E4E8EF` (aplikácia) | deliace čiary a hranice |
| Muted | `#667085` | sekundárny text |
| Paid | `#087A55` | uhradené |
| Waiting | `#A65C00` | čaká na úhradu |
| Overdue | `#C43D36` | po splatnosti a chyby |

Nepoužívame tyrkysové akcenty, gradienty ani náhodné dekoratívne farby. Stavové farby označujú iba stav, nie značku.

## 4. Typografia

- **Figtree** používame na nadpisy, tlačidlá a veľké sumy v rezoch 600 až 700. Hovorí za značku.
- **Inter** v rezoch 400 až 600 používame na text, popisky, polia a tabuľky od 16 px nižšie. V PDF používame rezy Regular a Bold s rovnakou šírkou číslic.
- Hranica: od 18 px vyššie Figtree, od 16 px nižšie Inter. Rovnaký princíp ako Revolut (Aeonik Pro a Inter) alebo Wise (Wise Sans a Inter).
- Čísla vo faktúrach používajú tabuľkové číslice, kde ich prehliadač podporuje.
- Na webe má čítaný text 17 až 21 px, v aplikácii 15 až 16 px. Štítky a údaje v tabuľkách majú vlastnú mierku podľa dostupného priestoru.
- Titulky vo Figtree majú rozostup písmen od −0,03 em po −0,015 em. Dĺžne a mäkčene musia mať voľný priestor aj medzi riadkami.

## 5. Jazyk značky

Píšeme priamo, ľudsky a konkrétne. Jedna veta má niesť jednu informáciu.

**Áno:** „Pridať klienta“, „Skontrolovať doklad“, „Stiahnuť PDF“, „Čaká na úhradu“.

**Nie:** „Odomknite svoj finančný potenciál“, „Revolučná fakturácia“, „Váš ultimátny nástroj“.

Slovenský produktový slogan: **Faktúry načas. Platby bez prepisovania.**

Český produktový slogan: **Faktury včas. Platby bez přepisování.**

## 6. Rozhranie

- Jedna primárna modrá akcia na pohľad.
- Hierarchiu tvorí typografia, priestor a tenké deliace čiary, nie tiene a karty v kartách.
- Rohy sú striedme: 8 px ovládacie prvky, 12–14 px väčšie plochy.
- Ikony sú jednoduché líniové SVG s jednotnou hrúbkou 1.75–2 px.
- Prázdne stavy vždy vysvetlia situáciu a ponúknu jeden ďalší krok.
- Landing používa reálne produktové rozhranie, nie falošný browser chrome, 3D objekty alebo stockové fotografie.

## 7. Pohyb

Pohyb vysvetľuje zmenu stavu. Charakteristickým motívom je termínová čiara, ktorá sa krátko doplní pri potvrdení alebo prechode.

- Mikrointerakcie: 140–170 ms.
- Zmena obrazovky, menu, dialóg: 200–260 ms.
- Landing reveal: najviac 420 ms.
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Bez poskakovania, nekonečných animácií a veľkého parallaxu.
- `prefers-reduced-motion` vypína všetok nepodstatný pohyb.

## 8. Faktúry a PDF

Na faktúre má prednosť značka dodávateľa. Symbol Načas je malý, monochromatický a umiestnený vľavo hore ako podpis nástroja. Nikdy nesmie súperiť s logom firmy, sumou ani QR platbou.

Dokument používa biely papier, jasnú typografickú hierarchiu, dostatok miesta a minimum farebných plôch. Stav faktúry nesie zelenú, oranžovú alebo červenú iba v digitálnom náhľade.

## 9. Kontrolný zoznam

- Je názov napísaný `Načas`?
- Je hlavná akcia modrá a jediná dominantná?
- Je text čitateľný bez malých kapitálok a technického žargónu?
- Má každý stav jasnú odozvu?
- Je rozhranie funkčné pri 320 px aj na veľkom monitore?
- Je pri animáciách rešpektovaný reduced motion?
