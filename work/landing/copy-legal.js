/* Stránky /ochrana-udajov/ a /podmienky/ (CZ na koreni, SK pod /sk/).
   Každé tvrdenie zodpovedá tomu, čo aplikácia naozaj robí (supabase/, functions/api/, work/*.js).
   Údaje, ktoré pozná iba vlastník, sú v hranatých zátvorkách; zoznam je v popise PR.
   Sekcia: [nadpis, [odsek | [položky zoznamu]]]. */
const UPDATED = { cs: "31. 12. 2026", sk: "31. 12. 2026" };
const EMAIL = "kamil.hortik@gmail.com";

const SK = {
  operator: "[obchodné meno alebo meno a priezvisko], IČO [IČO], so sídlom [adresa sídla]",
  privacy: [
    ["Kto spracúva tvoje údaje", [
      `Prevádzkovateľom služby Načas (nacas.pages.dev) a prevádzkovateľom tvojich osobných údajov je {op}. Napísať nám môžeš na ${EMAIL}.`,
      "Zodpovednú osobu (DPO) sme nevymenovali, naša činnosť to nevyžaduje. So všetkým sa obráť priamo na nás."
    ]],
    ["Aké údaje spracúvame", [
      [
        "Účet: e-mail a heslo (heslo ukladáme iba ako šifrovaný odtlačok), pri prihlásení cez Google aj meno, e-mail a identifikátor účtu Google, a nastavenie dvojfázového overenia.",
        "Firemné údaje, ktoré zadáš: meno, obchodné meno, IČO, DIČ, IČ DPH, adresa, e-mail, telefón, web, IBAN alebo číslo účtu, logo a pečiatka.",
        "Doklady: faktúry a ich položky, sumy, DPH, dátumy, variabilný symbol, stav úhrady, pravidelné faktúry, pripomienky a ďalšie záznamy, ktoré si v aplikácii vedieš (napríklad odvody).",
        "Klienti: názov, kontaktná osoba, adresa, IČO, DIČ, IČ DPH, e-mail, telefón a web.",
        "Technické údaje: IP adresa, typ prehliadača a čas požiadavky v záznamoch serverov a záznam o odoslaní e-mailu."
      ],
      "Nespracúvame platobné karty, nepoužívame analytiku, reklamné ani sledovacie skripty a nerobíme profilovanie ani automatizované rozhodovanie."
    ]],
    ["Prečo a na akom základe", [
      [
        "Vedenie účtu a poskytovanie služby (vystavenie, uloženie a odoslanie dokladov, export): plnenie zmluvy, čl. 6 ods. 1 písm. b) GDPR.",
        "Bezpečnosť, ochrana pred zneužitím a technické záznamy: náš oprávnený záujem, čl. 6 ods. 1 písm. f) GDPR.",
        "Odpovede na tvoje otázky a podpora: plnenie zmluvy a náš oprávnený záujem.",
        "Dôležité oznámenia o službe (zmena podmienok, bezpečnostný incident): plnenie zmluvy a právna povinnosť. Marketingové e-maily neposielame.",
        "Plnenie zákonných povinností, napríklad voči orgánom verejnej moci: čl. 6 ods. 1 písm. c) GDPR."
      ]
    ]],
    ["Údaje tvojich klientov", [
      "Údaje klientov a doklady, ktoré do Načasu zadáš, spracúvame v tvojom mene. Pre tieto údaje si prevádzkovateľom ty a Načas je sprostredkovateľ podľa čl. 28 GDPR. Pravidlá spracúvania sú v Podmienkach používania.",
      "Používame ich iba na to, aby si mohol doklad vystaviť, uložiť a poslať. Keď pošleš faktúru alebo pripomienku e-mailom, dostane ju adresa, ktorú zadáš. Pravidelné faktúry a pripomienky odchádzajú automaticky, iba ak ich zapneš.",
      "Faktúru môžeš zdieľať aj verejným odkazom. Kto má odkaz, faktúru uvidí, preto ho posielaj iba príjemcovi."
    ]],
    ["Komu údaje odovzdávame", [
      [
        "Supabase Inc.: databáza, prihlásenie a serverové funkcie. Údaje sú uložené v regióne [región Supabase].",
        "Cloudflare, Inc.: hosting webu a aplikácie a serverové funkcie na vyhľadanie firmy a kurz meny.",
        "Resend: odosielanie faktúr a pripomienok e-mailom.",
        "Google Ireland Limited: iba ak sa prihlásiš účtom Google.",
        "Verejné registre: keď vyhľadáš firmu podľa IČO, pošleme samotné IČO do českého registra ARES alebo do registra právnických osôb Štatistického úradu SR.",
        "Európska centrálna banka: odtiaľ načítame kurz eura. Neposielame jej žiadne osobné údaje."
      ],
      "Údaje nepredávame a nepoužívame ich na reklamu. Orgánom ich poskytneme, iba ak to vyžaduje zákon."
    ]],
    ["Prenos mimo EÚ", [
      "Supabase, Cloudflare a Resend sú americké spoločnosti a k údajom môžu mať prístup aj mimo EÚ. Prenos je chránený rozhodnutím o primeranosti pre rámec EÚ a USA na ochranu údajov alebo štandardnými zmluvnými doložkami Európskej komisie (čl. 45 a 46 GDPR)."
    ]],
    ["Ako dlho údaje uchovávame", [
      [
        "Účet, firemné údaje, doklady a klientov, kým máš účet. Po zrušení účtu ich zmažeme do 30 dní, zo záloh zmiznú najneskôr o ďalších 30 dní.",
        "Technické záznamy serverov obvykle najviac 30 dní.",
        "E-mailovú komunikáciu s nami, kým je potrebná, najviac 3 roky."
      ],
      "Faktúry musíš ako podnikateľ uchovávať 10 rokov (§ 76 zákona č. 222/2004 Z. z. o DPH, v Česku § 35 zákona č. 235/2004 Sb.). To je tvoja povinnosť, preto si ich pred zrušením účtu stiahni."
    ]],
    ["Prehliadač a cookies", [
      "Cookies nenastavujeme. V úložisku prehliadača (localStorage) si Načas pamätá iba to, čo potrebuje na fungovanie, takže na to nepotrebuje tvoj súhlas:",
      [
        "prihlásenie (token prihlásenia Supabase),",
        "jazyk a vzhľad aplikácie,",
        "naposledy načítaný kurz eura,",
        "že si už videl oznámenie o úložisku."
      ]
    ]],
    ["Zabezpečenie", [
      "Spojenie je šifrované (HTTPS). Pravidlá v databáze dovolia každému používateľovi čítať iba jeho vlastné údaje. Heslá neukladáme v čitateľnej podobe a účet si môžeš chrániť dvojfázovým overením."
    ]],
    ["Tvoje práva", [
      "Máš právo na prístup k údajom, ich opravu, vymazanie, obmedzenie spracúvania, prenosnosť a právo namietať proti spracúvaniu na základe oprávneného záujmu. Faktúry si sám kedykoľvek stiahneš do CSV alebo Excelu.",
      `Stačí napísať na ${EMAIL}. Odpovieme najneskôr do jedného mesiaca.`,
      "Sťažnosť môžeš podať dozornému orgánu:",
      [
        "Slovensko: Úrad na ochranu osobných údajov Slovenskej republiky (ÚOOU), Hraničná 12, 820 07 Bratislava 27, dataprotection.gov.sk.",
        "Česko: Úřad pro ochranu osobních údajů (ÚOOÚ), Pplk. Sochora 27, 170 00 Praha 7, uoou.gov.cz."
      ]
    ]],
    ["Zmeny", [
      "Ak sa spôsob spracúvania zmení, upravíme túto stránku. O podstatných zmenách ti vopred dáme vedieť e-mailom alebo v aplikácii."
    ]]
  ],
  terms: [
    ["Čo tieto podmienky upravujú", [
      `Podmienky upravujú používanie webu a aplikácie Načas (nacas.pages.dev) medzi prevádzkovateľom, ktorým je {op}, a tebou. Vytvorením účtu s nimi súhlasíš.`
    ]],
    ["Čo je Načas", [
      "Načas je online nástroj na vystavovanie faktúr pre živnostníkov a malé firmy na Slovensku a v Česku. Pomôže ti vystaviť doklad s QR kódom PAY by square alebo QR Platba, poslať ho e-mailom, pripomenúť platbu, sledovať úhrady a dáta exportovať.",
      "Načas nie je účtovný softvér a neposkytuje daňové ani právne poradenstvo."
    ]],
    ["Účet", [
      [
        "Načas je určený na podnikanie. Účet si môžeš založiť, ak máš aspoň 18 rokov a smieš konať za firmu, ktorej doklady vystavuješ.",
        "Uvádzaj pravdivé údaje a chráň svoje heslo. Odporúčame zapnúť dvojfázové overenie.",
        "Za činnosť vo svojom účte zodpovedáš ty. Ak zistíš zneužitie, hneď nám napíš."
      ]
    ]],
    ["Cena", [
      "Načas je teraz zadarmo a nepotrebuješ platobnú kartu.",
      "Ak zavedieme platené funkcie, oznámime cenu aspoň 30 dní vopred. Bez tvojho výslovného súhlasu ti nič nenaúčtujeme a k doterajším dátam sa dostaneš aj potom."
    ]],
    ["Tvoje dáta a doklady", [
      "Dáta, ktoré do Načasu zadáš, patria tebe. Za ich obsah zodpovedáš ty, najmä:",
      [
        "za správnosť dokladov: údaje o firme a klientovi, sadzby DPH, sumy, číslovanie, dátumy a ďalšie náležitosti podľa zákona o DPH,",
        "za uchovávanie dokladov tak dlho, ako vyžaduje zákon,",
        "za to, že smieš spracúvať údaje svojich klientov a posielať im e-maily."
      ],
      "Načas ti so zákonnými náležitosťami pomáha, ale každý doklad si pred odoslaním skontroluj. Dôležité dáta si pravidelne exportuj."
    ]],
    ["Spracúvanie údajov v tvojom mene", [
      "Pre údaje klientov a doklady si prevádzkovateľom ty a my sme sprostredkovateľ. Táto časť je zmluvou o spracúvaní podľa čl. 28 GDPR.",
      [
        "Predmet a účel: uloženie, zobrazenie, export a odoslanie dokladov, ktoré v aplikácii vytvoríš.",
        "Údaje a osoby: identifikačné a kontaktné údaje tvojich klientov a ich kontaktných osôb a údaje na dokladoch.",
        "Doba: kým máš účet. Potom údaje zmažeme podľa Ochrany údajov.",
        "Údaje spracúvame iba podľa tvojich pokynov, ktorými je používanie aplikácie, a zachovávame o nich mlčanlivosť.",
        "Používame ďalších sprostredkovateľov uvedených v Ochrane údajov. S nimi súhlasíš; o zmene ťa vopred informujeme a môžeš namietať.",
        "Pomôžeme ti vybaviť žiadosti dotknutých osôb a porušenie zabezpečenia ti oznámime bez zbytočného odkladu.",
        "Na požiadanie ti dáme informácie potrebné na preukázanie, že povinnosti plníme."
      ]
    ]],
    ["Čo nie je dovolené", [
      [
        "používať Načas na nezákonnú činnosť alebo na vystavovanie fiktívnych či podvodných dokladov,",
        "posielať cez Načas nevyžiadané správy,",
        "obchádzať zabezpečenie, preťažovať službu alebo pristupovať k cudzím účtom,",
        "kopírovať alebo ďalej predávať aplikáciu alebo jej časti."
      ]
    ]],
    ["Dostupnosť a zmeny služby", [
      "Načas poskytujeme tak, ako je. Snažíme sa, aby fungoval nepretržite, ale nezaručujeme to. Služba môže byť nedostupná pri údržbe alebo výpadku dodávateľov. Funkcie môžeme meniť, pridávať aj odoberať."
    ]],
    ["Zodpovednosť", [
      "V rozsahu, ktorý zákon dovoľuje, nezodpovedáme za ušlý zisk, nepriame škody, škody z nesprávnych údajov, ktoré si zadal, ani za škody z nedostupnosti služby. Celková zodpovednosť je obmedzená na sumu, ktorú si nám za služby zaplatil za posledných 12 mesiacov.",
      "Obmedzenie neplatí pre škody spôsobené úmyselne alebo hrubou nedbanlivosťou a tam, kde ho zákon nedovoľuje."
    ]],
    ["Práva k aplikácii", [
      "Aplikácia, jej kód, dizajn a značka Načas patria prevádzkovateľovi. Dostávaš nevýhradné a neprenosné právo ich používať podľa týchto podmienok. Tvoje dáta a logá zostávajú tvoje; ukladáme a zobrazujeme ich iba preto, aby služba fungovala."
    ]],
    ["Zrušenie účtu", [
      `Účet môžeš kedykoľvek zrušiť správou na ${EMAIL}. Údaje zmažeme do 30 dní, preto si predtým stiahni, čo potrebuješ.`,
      "Ak porušíš tieto podmienky, môžeme účet obmedziť alebo zrušiť. Ak by sme Načas ukončili celý, oznámime to aspoň 60 dní vopred, aby si si mohol dáta stiahnuť."
    ]],
    ["Zmeny podmienok", [
      "Podmienky môžeme zmeniť. O podstatnej zmene ti dáme vedieť e-mailom alebo v aplikácii aspoň 14 dní vopred. Ak so zmenou nesúhlasíš, môžeš účet zrušiť."
    ]],
    ["Rozhodné právo", [
      "Podmienky sa riadia právom Slovenskej republiky. Spory rozhodujú príslušné súdy Slovenskej republiky. Ak si spotrebiteľ, ochrana podľa práva tvojej krajiny zostáva zachovaná."
    ]]
  ]
};

const CS = {
  operator: "[obchodní firma nebo jméno a příjmení], IČO [IČO], se sídlem [adresa sídla]",
  privacy: [
    ["Kdo zpracovává tvé údaje", [
      `Provozovatelem služby Načas (nacas.pages.dev) a správcem tvých osobních údajů je {op}. Napsat nám můžeš na ${EMAIL}.`,
      "Pověřence pro ochranu osobních údajů (DPO) jsme nejmenovali, naše činnost to nevyžaduje. Se vším se obrať přímo na nás."
    ]],
    ["Jaké údaje zpracováváme", [
      [
        "Účet: e-mail a heslo (heslo ukládáme jen jako šifrovaný otisk), při přihlášení přes Google také jméno, e-mail a identifikátor účtu Google, a nastavení dvoufázového ověření.",
        "Firemní údaje, které zadáš: jméno, obchodní firma, IČO, DIČ, IČ DPH, adresa, e-mail, telefon, web, IBAN nebo číslo účtu, logo a razítko.",
        "Doklady: faktury a jejich položky, částky, DPH, data, variabilní symbol, stav úhrady, pravidelné faktury, upomínky a další záznamy, které si v aplikaci vedeš (například odvody).",
        "Odběratelé: název, kontaktní osoba, adresa, IČO, DIČ, IČ DPH, e-mail, telefon a web.",
        "Technické údaje: IP adresa, typ prohlížeče a čas požadavku v záznamech serverů a záznam o odeslání e-mailu."
      ],
      "Nezpracováváme platební karty, nepoužíváme analytiku, reklamní ani sledovací skripty a neprovádíme profilování ani automatizované rozhodování."
    ]],
    ["Proč a na jakém základě", [
      [
        "Vedení účtu a poskytování služby (vystavení, uložení a odeslání dokladů, export): plnění smlouvy, čl. 6 odst. 1 písm. b) GDPR.",
        "Bezpečnost, ochrana před zneužitím a technické záznamy: náš oprávněný zájem, čl. 6 odst. 1 písm. f) GDPR.",
        "Odpovědi na tvé dotazy a podpora: plnění smlouvy a náš oprávněný zájem.",
        "Důležitá oznámení o službě (změna podmínek, bezpečnostní incident): plnění smlouvy a právní povinnost. Marketingové e-maily neposíláme.",
        "Plnění zákonných povinností, například vůči orgánům veřejné moci: čl. 6 odst. 1 písm. c) GDPR."
      ]
    ]],
    ["Údaje tvých odběratelů", [
      "Údaje odběratelů a doklady, které do Načasu zadáš, zpracováváme tvým jménem. Pro tyto údaje jsi správcem ty a Načas je zpracovatel podle čl. 28 GDPR. Pravidla zpracování jsou v Podmínkách užívání.",
      "Používáme je jen k tomu, abys mohl doklad vystavit, uložit a poslat. Když pošleš fakturu nebo upomínku e-mailem, dostane ji adresa, kterou zadáš. Pravidelné faktury a upomínky odcházejí automaticky, jen pokud je zapneš.",
      "Fakturu můžeš sdílet i veřejným odkazem. Kdo má odkaz, fakturu uvidí, proto ho posílej jen příjemci."
    ]],
    ["Komu údaje předáváme", [
      [
        "Supabase Inc.: databáze, přihlášení a serverové funkce. Údaje jsou uložené v regionu [region Supabase].",
        "Cloudflare, Inc.: hosting webu a aplikace a serverové funkce pro vyhledání firmy a kurz měny.",
        "Resend: odesílání faktur a upomínek e-mailem.",
        "Google Ireland Limited: jen pokud se přihlásíš účtem Google.",
        "Veřejné rejstříky: když vyhledáš firmu podle IČO, pošleme samotné IČO do rejstříku ARES nebo do registru právnických osob Statistického úřadu SR.",
        "Evropská centrální banka: odtud načítáme kurz eura. Neposíláme jí žádné osobní údaje."
      ],
      "Údaje neprodáváme a nepoužíváme je k reklamě. Úřadům je poskytneme, jen pokud to vyžaduje zákon."
    ]],
    ["Předávání mimo EU", [
      "Supabase, Cloudflare a Resend jsou americké společnosti a k údajům mohou mít přístup i mimo EU. Předání je chráněné rozhodnutím o odpovídající ochraně pro rámec EU a USA pro ochranu osobních údajů nebo standardními smluvními doložkami Evropské komise (čl. 45 a 46 GDPR)."
    ]],
    ["Jak dlouho údaje uchováváme", [
      [
        "Účet, firemní údaje, doklady a odběratele, dokud máš účet. Po zrušení účtu je smažeme do 30 dní, ze záloh zmizí nejpozději o dalších 30 dní.",
        "Technické záznamy serverů obvykle nejvýše 30 dní.",
        "E-mailovou komunikaci s námi, dokud je potřeba, nejvýše 3 roky."
      ],
      "Faktury musíš jako podnikatel uchovávat 10 let (§ 35 zákona č. 235/2004 Sb., o DPH, na Slovensku § 76 zákona č. 222/2004 Z. z.). To je tvoje povinnost, proto si je před zrušením účtu stáhni."
    ]],
    ["Prohlížeč a cookies", [
      "Cookies nenastavujeme. V úložišti prohlížeče (localStorage) si Načas pamatuje jen to, co potřebuje ke svému fungování, takže k tomu nepotřebuje tvůj souhlas:",
      [
        "přihlášení (token přihlášení Supabase),",
        "jazyk a vzhled aplikace,",
        "naposledy načtený kurz eura,",
        "že už jsi viděl oznámení o úložišti."
      ]
    ]],
    ["Zabezpečení", [
      "Spojení je šifrované (HTTPS). Pravidla v databázi dovolí každému uživateli číst jen jeho vlastní údaje. Hesla neukládáme v čitelné podobě a účet si můžeš chránit dvoufázovým ověřením."
    ]],
    ["Tvá práva", [
      "Máš právo na přístup k údajům, jejich opravu, výmaz, omezení zpracování, přenositelnost a právo vznést námitku proti zpracování na základě oprávněného zájmu. Faktury si sám kdykoli stáhneš do CSV nebo Excelu.",
      `Stačí napsat na ${EMAIL}. Odpovíme nejpozději do jednoho měsíce.`,
      "Stížnost můžeš podat dozorovému úřadu:",
      [
        "Česko: Úřad pro ochranu osobních údajů (ÚOOÚ), Pplk. Sochora 27, 170 00 Praha 7, uoou.gov.cz.",
        "Slovensko: Úrad na ochranu osobných údajov Slovenskej republiky (ÚOOU), Hraničná 12, 820 07 Bratislava 27, dataprotection.gov.sk."
      ]
    ]],
    ["Změny", [
      "Pokud se způsob zpracování změní, upravíme tuto stránku. O podstatných změnách ti předem dáme vědět e-mailem nebo v aplikaci."
    ]]
  ],
  terms: [
    ["Co tyto podmínky upravují", [
      `Podmínky upravují užívání webu a aplikace Načas (nacas.pages.dev) mezi provozovatelem, kterým je {op}, a tebou. Vytvořením účtu s nimi souhlasíš.`
    ]],
    ["Co je Načas", [
      "Načas je online nástroj na vystavování faktur pro OSVČ a malé firmy v Česku a na Slovensku. Pomůže ti vystavit doklad s QR Platbou nebo kódem PAY by square, poslat ho e-mailem, připomenout platbu, sledovat úhrady a data exportovat.",
      "Načas není účetní software a neposkytuje daňové ani právní poradenství."
    ]],
    ["Účet", [
      [
        "Načas je určený k podnikání. Účet si můžeš založit, pokud ti je aspoň 18 let a smíš jednat za firmu, jejíž doklady vystavuješ.",
        "Uváděj pravdivé údaje a chraň své heslo. Doporučujeme zapnout dvoufázové ověření.",
        "Za činnost ve svém účtu odpovídáš ty. Pokud zjistíš zneužití, hned nám napiš."
      ]
    ]],
    ["Cena", [
      "Načas je teď zdarma a nepotřebuješ platební kartu.",
      "Pokud zavedeme placené funkce, oznámíme cenu aspoň 30 dní předem. Bez tvého výslovného souhlasu ti nic neúčtujeme a k dosavadním datům se dostaneš i potom."
    ]],
    ["Tvá data a doklady", [
      "Data, která do Načasu zadáš, patří tobě. Za jejich obsah odpovídáš ty, zejména:",
      [
        "za správnost dokladů: údaje o firmě a odběrateli, sazby DPH, částky, číslování, data a další náležitosti podle zákona o DPH,",
        "za uchovávání dokladů tak dlouho, jak vyžaduje zákon,",
        "za to, že smíš zpracovávat údaje svých odběratelů a posílat jim e-maily."
      ],
      "Načas ti se zákonnými náležitostmi pomáhá, ale každý doklad si před odesláním zkontroluj. Důležitá data si pravidelně exportuj."
    ]],
    ["Zpracování údajů tvým jménem", [
      "Pro údaje odběratelů a doklady jsi správcem ty a my jsme zpracovatel. Tato část je smlouvou o zpracování podle čl. 28 GDPR.",
      [
        "Předmět a účel: uložení, zobrazení, export a odeslání dokladů, které v aplikaci vytvoříš.",
        "Údaje a osoby: identifikační a kontaktní údaje tvých odběratelů a jejich kontaktních osob a údaje na dokladech.",
        "Doba: dokud máš účet. Potom údaje smažeme podle Ochrany údajů.",
        "Údaje zpracováváme jen podle tvých pokynů, kterými je užívání aplikace, a zachováváme o nich mlčenlivost.",
        "Používáme další zpracovatele uvedené v Ochraně údajů. S nimi souhlasíš; o změně tě předem informujeme a můžeš vznést námitku.",
        "Pomůžeme ti vyřídit žádosti subjektů údajů a porušení zabezpečení ti oznámíme bez zbytečného odkladu.",
        "Na požádání ti dáme informace potřebné k doložení, že povinnosti plníme."
      ]
    ]],
    ["Co není dovoleno", [
      [
        "používat Načas k nezákonné činnosti nebo k vystavování fiktivních či podvodných dokladů,",
        "posílat přes Načas nevyžádané zprávy,",
        "obcházet zabezpečení, přetěžovat službu nebo přistupovat k cizím účtům,",
        "kopírovat nebo dále prodávat aplikaci nebo její části."
      ]
    ]],
    ["Dostupnost a změny služby", [
      "Načas poskytujeme tak, jak je. Snažíme se, aby fungoval nepřetržitě, ale nezaručujeme to. Služba může být nedostupná při údržbě nebo výpadku dodavatelů. Funkce můžeme měnit, přidávat i odebírat."
    ]],
    ["Odpovědnost", [
      "V rozsahu, který zákon dovoluje, neodpovídáme za ušlý zisk, nepřímé škody, škody z nesprávných údajů, které jsi zadal, ani za škody z nedostupnosti služby. Celková odpovědnost je omezená na částku, kterou jsi nám za služby zaplatil za posledních 12 měsíců.",
      "Omezení neplatí pro škody způsobené úmyslně nebo hrubou nedbalostí a tam, kde ho zákon nedovoluje."
    ]],
    ["Práva k aplikaci", [
      "Aplikace, její kód, design a značka Načas patří provozovateli. Dostáváš nevýhradní a nepřenosné právo je užívat podle těchto podmínek. Tvá data a loga zůstávají tvoje; ukládáme a zobrazujeme je jen proto, aby služba fungovala."
    ]],
    ["Zrušení účtu", [
      `Účet můžeš kdykoli zrušit zprávou na ${EMAIL}. Údaje smažeme do 30 dní, proto si předtím stáhni, co potřebuješ.`,
      "Pokud porušíš tyto podmínky, můžeme účet omezit nebo zrušit. Pokud bychom Načas ukončili celý, oznámíme to aspoň 60 dní předem, aby sis mohl data stáhnout."
    ]],
    ["Změny podmínek", [
      "Podmínky můžeme změnit. O podstatné změně ti dáme vědět e-mailem nebo v aplikaci aspoň 14 dní předem. Pokud se změnou nesouhlasíš, můžeš účet zrušit."
    ]],
    ["Rozhodné právo", [
      "Podmínky se řídí právem Slovenské republiky. Spory rozhodují příslušné soudy Slovenské republiky. Pokud jsi spotřebitel, ochrana podle práva tvé země zůstává zachovaná."
    ]]
  ]
};

/* {op} -> údaje prevádzkovateľa, aby boli na oboch stránkach rovnaké. */
const fill = (sections, op) => sections.map(([h, items]) => [h, items.map((x) => Array.isArray(x) ? x : x.replace("{op}", op))]);

module.exports = (t) => {
  const cz = t.lang === "cs", src = cz ? CS : SK;
  const base = cz ? "" : "/sk";
  const updated = (cz ? "Naposledy aktualizováno " : "Naposledy aktualizované ") + UPDATED[cz ? "cs" : "sk"];
  return {
    privacy: {
      path: base + "/ochrana-udajov/",
      other: (cz ? "/sk" : "") + "/ochrana-udajov/",
      title: cz ? "Ochrana údajů - Načas" : "Ochrana údajov - Načas",
      description: cz ? "Jaké údaje Načas zpracovává, proč, kde jsou uložené, komu je předává a jaká máš práva." : "Aké údaje Načas spracúva, prečo, kde sú uložené, komu ich odovzdáva a aké máš práva.",
      h1: t.trust.privacyTitle,
      lead: cz ? "Jak Načas zachází s tvými údaji a s údaji tvých odběratelů." : "Ako Načas zaobchádza s tvojimi údajmi a s údajmi tvojich klientov.",
      updated,
      sections: fill(src.privacy, src.operator)
    },
    terms: {
      path: base + "/podmienky/",
      other: (cz ? "/sk" : "") + "/podmienky/",
      title: cz ? "Podmínky užívání - Načas" : "Podmienky používania - Načas",
      description: cz ? "Pravidla užívání Načasu: účet, cena, odpovědnost za doklady, dostupnost, zrušení a rozhodné právo." : "Pravidlá používania Načasu: účet, cena, zodpovednosť za doklady, dostupnosť, zrušenie a rozhodné právo.",
      h1: cz ? "Podmínky užívání" : "Podmienky používania",
      lead: t.footer.tagline,
      updated,
      sections: fill(src.terms, src.operator)
    },
    labels: {
      privacy: t.trust.privacyTitle,
      terms: cz ? "Podmínky užívání" : "Podmienky používania",
      contact: t.trust.contact,
      related: cz ? "Související" : "Súvisiace"
    }
  };
};
