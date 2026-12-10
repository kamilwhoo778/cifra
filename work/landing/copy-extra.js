/* Načas · doplnkové texty: nové sekcie landingu a bezplatné nástroje (QR generátor, vzor faktúry). */
module.exports = {
  sk: {
    nav: { pricing: "Cena", tools: "Nástroje", qr: "QR generátor", template: "Vzor faktúry" },
    heroKicker: "Pre živnostníkov a malé firmy na Slovensku a v Česku",
    facts: [
      ["PAY by square", "aj česká QR Platba"],
      ["EUR aj CZK", "na jednej faktúre podľa krajiny"],
      ["PDF s tvojím logom", "pripravené na odoslanie"],
      ["CSV a Excel", "export kedykoľvek"]
    ],
    qrBand: {
      h2: "Klient naskenuje. Ty dostaneš zaplatené.",
      p: "Každá faktúra má QR kód so sumou, účtom aj variabilným symbolom. Na Slovensku PAY by square, v Česku QR Platba. Klient nič neprepisuje, takže nič nepomýli.",
      link: "Vyskúšať QR generátor zadarmo"
    },
    pricing: {
      h2: "Cena",
      price: "0 €",
      per: "účet zadarmo, bez platobnej karty",
      lead: "Vytvoríš si účet a hneď vystavuješ. V cene je všetko, čo je na tejto stránke:",
      items: ["Faktúry, klienti a uložené položky", "QR platba PAY by square aj QR Platba", "PDF s logom a pečiatkou", "Odoslanie e-mailom a pripomienka po splatnosti", "Prehľad príjmov a odvodov", "Export do CSV a Excelu"],
      cta: "Vytvoriť účet zadarmo"
    },
    tools: {
      h2: "Nástroje zadarmo, aj bez účtu",
      items: [
        { href: "/qr-platba/", h3: "Generátor QR platby", p: "Zadaj IBAN a sumu, dostaneš PAY by square alebo QR Platbu na stiahnutie." },
        { href: "/vzor-faktury/", h3: "Vzor faktúry", p: "Čo musí faktúra obsahovať na Slovensku a v Česku, pre platiteľov DPH aj neplatiteľov." }
      ]
    },
    footer: { tools: "Nástroje" },
    qrPage: {
      path: "/qr-platba/",
      title: "Generátor QR platby — PAY by square aj QR Platba | Načas",
      description: "Zadarmo vytvor QR kód na platbu: PAY by square pre slovenské účty v eurách alebo českú QR Platbu v korunách. Bez registrácie, priamo v prehliadači.",
      h1: "Generátor QR platby",
      lead: "PAY by square pre Slovensko, QR Platba pre Česko. Vyplň účet a sumu, kód sa vytvorí priamo v tvojom prehliadači. Nikam ho neposielame.",
      country: "Krajina účtu", sk: "Slovensko · EUR", cz: "Česko · CZK",
      iban: "IBAN príjemcu", ibanHint: "Napríklad SK31 1200 0000 1987 4263 7541",
      name: "Meno príjemcu", nameHint: "Nepovinné",
      amount: "Suma", vs: "Variabilný symbol", vsHint: "Najviac 10 číslic",
      msg: "Správa pre príjemcu", msgHint: "Nepovinné",
      download: "Stiahnuť PNG", copy: "Kopírovať údaje", copied: "Skopírované",
      copyAmount: "Suma", copyMsg: "Správa", defaultName: "Príjemca", qrAria: "QR kód platby", ibanPlaceholder: "SK31 1200 0000 1987 4263 7541",
      empty: "Vyplň IBAN a sumu. Kód sa zobrazí tu.",
      scan: "Naskenuj v aplikácii banky",
      errIban: "IBAN nie je platný. Skontroluj číslice a kód krajiny.",
      errCountry: "Pre slovenskú platbu zadaj slovenský IBAN (SK…), pre českú český (CZ…).",
      errAmount: "Zadaj sumu väčšiu ako 0.",
      errVs: "Variabilný symbol môže mať najviac 10 číslic.",
      errEncoder: "PAY by square sa nepodarilo vytvoriť. Obnov stránku a skús znova.",
      how: "Ako to funguje",
      howItems: [
        ["PAY by square", "Slovenský štandard Slovenskej bankovej asociácie. Údaje sú skomprimované a zakódované, aplikácie slovenských bánk ich načítajú do platobného príkazu."],
        ["QR Platba", "Český formát SPAYD (Short Payment Descriptor) od České bankovní asociace. Kód obsahuje IBAN, sumu, menu a variabilný symbol v čitateľnom texte."],
        ["Súkromie", "Všetko sa počíta v prehliadači. Formulár sa neodosiela a nič neukladáme."]
      ],
      ctaTitle: "QR kód na každej faktúre automaticky",
      ctaText: "V Načas sa QR platba pridá na faktúru sama, aj s číslom faktúry ako variabilným symbolom.",
      cta: "Vytvoriť účet zadarmo"
    },
    templatePage: {
      path: "/vzor-faktury/",
      title: "Vzor faktúry 2026 — čo musí faktúra obsahovať | Načas",
      description: "Povinné údaje na faktúre na Slovensku a v Česku pre platiteľov DPH aj neplatiteľov. Prehľadný vzor so všetkými náležitosťami a QR platbou.",
      h1: "Vzor faktúry a jej povinné údaje",
      lead: "Čo musí obsahovať faktúra živnostníka alebo firmy na Slovensku a v Česku. Prehľad podľa zákona, bez zbytočností.",
      sampleTitle: "Ukážka faktúry",
      sampleNote: "Ukážka s vymyslenými údajmi. Číselné údaje nie sú skutočné.",
      sections: [
        { h2: "Slovensko: platiteľ DPH", source: "§ 74 ods. 1 zákona č. 222/2004 Z. z. o dani z pridanej hodnoty", items: [
          "Meno a adresa dodávateľa a jeho IČ DPH",
          "Meno a adresa odberateľa a jeho IČ DPH, ak ho má pridelené",
          "Poradové číslo faktúry",
          "Dátum dodania tovaru alebo služby a dátum vyhotovenia faktúry",
          "Množstvo a druh tovaru alebo rozsah a druh služby",
          "Základ dane, jednotková cena bez dane a prípadné zľavy",
          "Sadzba dane alebo odkaz na oslobodenie od dane",
          "Výška dane spolu v eurách"
        ] },
        { h2: "Slovensko: neplatiteľ DPH", source: "§ 10 zákona č. 431/2002 Z. z. o účtovníctve a § 3a Obchodného zákonníka", items: [
          "Označenie dokladu (napríklad Faktúra č. 2026-0142)",
          "Obchodné meno, sídlo alebo miesto podnikania a IČO dodávateľa",
          "Údaj o zápise v obchodnom alebo živnostenskom registri",
          "Odberateľ a obsah dodávky",
          "Suma na úhradu a dátum vyhotovenia",
          "Odporúčame uviesť aj „Nie som platiteľ DPH“, splatnosť a platobné údaje"
        ] },
        { h2: "Česko: plátce DPH", source: "§ 29 zákona č. 235/2004 Sb. o dani z přidané hodnoty", items: [
          "Označení dodavatele a jeho DIČ",
          "Označení odběratele a jeho DIČ",
          "Evidenční číslo daňového dokladu",
          "Rozsah a předmět plnění",
          "Den vystavení a den uskutečnění plnění, pokud se liší",
          "Jednotková cena bez daně a sleva, pokud není obsažena v ceně",
          "Základ daně, sazba daně a výše daně v korunách"
        ] },
        { h2: "Česko: neplátce DPH", source: "§ 11 zákona č. 563/1991 Sb. o účetnictví a § 435 občanského zákoníku", items: [
          "Označení dokladu a jeho číslo",
          "Jméno nebo název, sídlo a IČO dodavatele",
          "Údaj o zápisu ve veřejném rejstříku, pokud tam je zapsán",
          "Odběratel, obsah plnění a částka",
          "Datum vystavení a datum uskutečnění plnění",
          "Doporučujeme uvést „Nejsem plátce DPH“, splatnost a platební údaje"
        ] }
      ],
      disclaimer: "Prehľad je informatívny a vychádza z uvedených zákonov. Pri nezvyčajných situáciách (prenesenie daňovej povinnosti, dodanie do zahraničia) sa poraď s účtovníkom.",
      ctaTitle: "Všetky povinné údaje vyplní Načas za teba",
      ctaText: "Firemné údaje zadáš raz. Každá ďalšia faktúra ich má automaticky, aj s QR platbou.",
      cta: "Vystaviť faktúru zadarmo"
    }
  },
  cs: {
    nav: { pricing: "Cena", tools: "Nástroje", qr: "QR generátor", template: "Vzor faktury" },
    heroKicker: "Pro OSVČ a malé firmy v Česku a na Slovensku",
    facts: [
      ["QR Platba", "i slovenské PAY by square"],
      ["CZK i EUR", "na jedné faktuře podle země"],
      ["PDF s tvým logem", "připravené k odeslání"],
      ["CSV a Excel", "export kdykoli"]
    ],
    qrBand: {
      h2: "Klient naskenuje. Ty dostaneš zaplaceno.",
      p: "Každá faktura má QR kód s částkou, účtem i variabilním symbolem. V Česku QR Platba, na Slovensku PAY by square. Klient nic nepřepisuje, takže se nic nesplete.",
      link: "Vyzkoušet QR generátor zdarma"
    },
    pricing: {
      h2: "Cena",
      price: "0 Kč",
      per: "účet zdarma, bez platební karty",
      lead: "Vytvoříš si účet a hned fakturuješ. V ceně je všechno, co je na této stránce:",
      items: ["Faktury, odběratelé a uložené položky", "QR Platba i PAY by square", "PDF s logem a razítkem", "Odeslání e-mailem a upomínka po splatnosti", "Přehled příjmů a odvodů", "Export do CSV a Excelu"],
      cta: "Vytvořit účet zdarma"
    },
    tools: {
      h2: "Nástroje zdarma, i bez účtu",
      items: [
        { href: "/qr-platba/", h3: "Generátor QR platby", p: "Zadej IBAN a částku, dostaneš QR Platbu nebo PAY by square ke stažení." },
        { href: "/vzor-faktury/", h3: "Vzor faktury", p: "Co musí faktura obsahovat v Česku a na Slovensku, pro plátce DPH i neplátce." }
      ]
    },
    footer: { tools: "Nástroje" },
    qrPage: {
      path: "/cz/qr-platba/",
      title: "Generátor QR platby — QR Platba i PAY by square | Načas",
      description: "Zdarma vytvoř QR kód pro platbu: českou QR Platbu v korunách nebo slovenský PAY by square v eurech. Bez registrace, přímo v prohlížeči.",
      h1: "Generátor QR platby",
      lead: "QR Platba pro Česko, PAY by square pro Slovensko. Vyplň účet a částku, kód se vytvoří přímo v tvém prohlížeči. Nikam ho neposíláme.",
      country: "Země účtu", sk: "Slovensko · EUR", cz: "Česko · CZK",
      iban: "IBAN příjemce", ibanHint: "Například CZ65 0800 0000 1920 0014 5399",
      ibanPlaceholder: "CZ65 0800 0000 1920 0014 5399",
      name: "Jméno příjemce", nameHint: "Nepovinné",
      amount: "Částka", vs: "Variabilní symbol", vsHint: "Nejvýše 10 číslic",
      msg: "Zpráva pro příjemce", msgHint: "Nepovinné",
      download: "Stáhnout PNG", copy: "Kopírovat údaje", copied: "Zkopírováno",
      copyAmount: "Částka", copyMsg: "Zpráva", defaultName: "Příjemce", qrAria: "QR kód platby",
      empty: "Vyplň IBAN a částku. Kód se zobrazí tady.",
      scan: "Naskenuj v aplikaci banky",
      errIban: "IBAN není platný. Zkontroluj číslice a kód země.",
      errCountry: "Pro českou platbu zadej český IBAN (CZ…), pro slovenskou slovenský (SK…).",
      errAmount: "Zadej částku větší než 0.",
      errVs: "Variabilní symbol může mít nejvýše 10 číslic.",
      errEncoder: "PAY by square se nepodařilo vytvořit. Obnov stránku a zkus to znovu.",
      how: "Jak to funguje",
      howItems: [
        ["QR Platba", "Formát SPAYD (Short Payment Descriptor) České bankovní asociace. Kód obsahuje IBAN, částku, měnu a variabilní symbol jako čitelný text."],
        ["PAY by square", "Standard Slovenské bankovní asociace. Údaje jsou zkomprimované a zakódované, aplikace slovenských bank je načtou do platebního příkazu."],
        ["Soukromí", "Všechno se počítá v prohlížeči. Formulář se neodesílá a nic neukládáme."]
      ],
      ctaTitle: "QR kód na každé faktuře automaticky",
      ctaText: "V Načas se QR platba přidá na fakturu sama, i s číslem faktury jako variabilním symbolem.",
      cta: "Vytvořit účet zdarma"
    },
    templatePage: {
      path: "/cz/vzor-faktury/",
      title: "Vzor faktury 2026 — co musí faktura obsahovat | Načas",
      description: "Povinné údaje na faktuře v Česku a na Slovensku pro plátce DPH i neplátce. Přehledný vzor se všemi náležitostmi a QR platbou.",
      h1: "Vzor faktury a její povinné údaje",
      lead: "Co musí obsahovat faktura OSVČ nebo firmy v Česku a na Slovensku. Přehled podle zákona, bez zbytečností.",
      sampleTitle: "Ukázka faktury",
      sampleNote: "Ukázka s vymyšlenými údaji. Čísla nejsou skutečná.",
      sectionOrder: [2, 3, 0, 1],
      sectionTitles: ["Slovensko: plátce DPH", "Slovensko: neplátce DPH", "Česko: plátce DPH", "Česko: neplátce DPH"],
      disclaimer: "Přehled je informativní a vychází z uvedených zákonů. V neobvyklých situacích (přenesení daňové povinnosti, dodání do zahraničí) se poraď s účetním.",
      ctaTitle: "Všechny povinné údaje vyplní Načas za tebe",
      ctaText: "Firemní údaje zadáš jednou. Každá další faktura je má automaticky, i s QR platbou.",
      cta: "Vystavit fakturu zdarma"
    }
  }
};
