# Ako sa pohybuje úvodná stránka Načas

## Čo som porovnával

Na [stránke Intraprenör](https://intraprenoer.de/en/) som sledoval pohyb v oboch smeroch pri rozmeroch 1366 × 820 a 390 × 844. Číselné prahy vychádzajú z logiky verejnej stránky pri kontrole 13. decembra 2026.

| Referencia | Spracovanie v Načas |
| --- | --- |
| Úvod drží kompozíciu na mieste. Jednotlivé vrstvy sa pohybujú rôznou rýchlosťou. | Faktúra sa vysunie z obálky, čítačka prejde cez QR kód a objaví sa potvrdenie platby. |
| Pri čítaní listu sa text odhaľuje postupne. | Každý krok má pod notebookom vyhradený rovnaký priestor. Pri prechode sa zmení opis a zvýrazní sa príslušná položka vľavo. |
| Pri príchode kapitoly do 70 % výšky okna sa začína otvárať veko. | Veko sa otvára pri posune približne o 66 % výšky okna. Uhol pohľadu klesne zo 16° na 8° a mierka rastie z 90 % na 100 %. |
| V spodných 30 % rozsahu pohybu prechádza obrazovka do pohľadu zhora na zatvorený počítač. | Veko je jedna nepriehľadná plocha. Pri otočení o 90° sa displej skryje a na tom istom mieste sa ukáže vonkajší kryt. |
| Obraz sa rozsvieti tesne pred úplným otvorením. Fotografie sa následne menia po 3,4 sekundy. | Po otvorení beží editor sám približne 15 sekúnd. Posun nadol prehrávanie zrýchli, pomalý pohyb nahor ho spomalí a rýchlejší vráti späť. Tlačidlo pri kroku pozastaví čas alebo po dokončení prehrá ukážku znova. |
| Pri konci textu sa veko rýchlo zatvorí a celá zostava odchádza nahor. | Po potvrdení odoslania sa veko zavrie pri posune približne o tretinu výšky okna a uvoľní miesto častým otázkam. |

Pohyb oboch častí obálky vychádza z rovnakej hodnoty. Krátke vyhladenie medzi snímkami tlmí skoky pri posúvaní prstom. Výška úseku sa viaže na stabilnú výšku okna (svh), aby skrytie mobilnej lišty neposunulo animáciu.

Načas nepoužíva časované zastavovanie kolieska, hudbu, padajúce logá ani fotogalériu z referencie. Pohyb sa dá riadiť aj klávesnicou a pri obmedzení pohybu zostáva obsah čitateľný bez animácie.

## Väzba na aplikáciu

Generátor v `work/landing/build-demo.js` zostaví izolovaný modul z formulára aplikácie, funkcie na čítanie polí, finančných výpočtov a šablóny faktúry. Pri posúvaní sa menia skutočné hodnoty polí. Modul prepočítava sumu a vytvára náhľad dokumentu. Kurzor a záverečné odoslanie sú ukážkové. Modul sa neprihlasuje, nepristupuje k údajom používateľa a neodosiela e-maily.

- `work/landing/journey.js` určuje pohyb obálky, veka, displeja a krokov.
- `work/landing/journey.css` určuje rozloženie a perspektívu.
- `work/landing/editor.js` a `editor.css` určujú postup a vzhľad ukážky.
- `npm run verify` zostaví produkčné súbory a spustí testy.
