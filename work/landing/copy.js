/* Načas · texty landing page. sk = slovenčina (/), cs = čeština (/cz/). */
module.exports = {
  sk: {
    lang: "sk", path: "/", other: "/cz/", otherLabel: "CZ", label: "SK", ogLocale: "sk_SK",
    title: "Načas — fakturácia pre živnostníkov s QR platbou",
    description: "Vystav faktúru s PAY by square alebo českou QR Platbou, pošli ju e-mailom a sleduj, čo je zaplatené. Pre Slovensko aj Česko, v eurách aj korunách. Účet zadarmo.",
    skip: "Preskočiť na obsah",
    nav: { features: "Funkcie", start: "Ako začať", faq: "Otázky", login: "Prihlásiť sa", signup: "Vytvoriť účet", open: "Otvoriť aplikáciu", menu: "Menu", close: "Zavrieť menu" },
    hero: {
      h1: "Od práce k platbe. Načas.",
      lead: "Faktúra s QR platbou za pár minút. Klient naskenuje kód v banke a ty vidíš, kedy prišli peniaze. Pre živnostníkov a malé firmy na Slovensku aj v Česku.",
      cta: "Vystaviť prvú faktúru", secondary: "Pozrieť, ako to funguje",
      note: "Zadarmo, bez platobnej karty."
    },
    demo: {
      invoice: "Faktúra", number: "2026-0142", client: "Ateliér Lipa s.r.o.", item: "Návrh vizuálnej identity",
      due: "Splatnosť", dueDate: "14. 12. 2026", total: "Na úhradu", amount: "1 240,00 €", vs: "VS 20260142",
      waiting: "Čaká na úhradu", paid: "Uhradená", qr: "PAY by square",
      issued: "Vystavená", issuedDate: "1. 12.", sent: "Odoslaná e-mailom", sentDate: "1. 12.", paidLabel: "Uhradená", paidDate: "9. 12.",
      early: "5 dní pred splatnosťou",
      aria: "Ukážka: faktúra vystavená 1. decembra, uhradená 9. decembra, 5 dní pred splatnosťou."
    },
    features: {
      h2: "Všetko, čo faktúra potrebuje. Nič navyše.",
      items: [
        { id: "faktura", h3: "Faktúra hotová za pár minút", p: "Klient, položky, DPH a splatnosť. Uložených klientov a položky nabudúce len vyberieš, podobnú faktúru zduplikuješ. PDF má tvoje logo aj pečiatku." },
        { id: "qr-platba", h3: "QR platba pre obe krajiny", p: "Na Slovensku PAY by square v eurách, v Česku QR Platba v korunách. Suma, účet aj variabilný symbol sú v kóde, klient nič neprepisuje." },
        { id: "stav", h3: "Vieš, čo je zaplatené", p: "Každá faktúra má stav: čaká na úhradu, po splatnosti alebo uhradená. Jedným ťuknutím ju označíš ako zaplatenú, klientovi pošleš pripomienku." },
        { id: "financie", h3: "Príjmy a odvody na jednom mieste", p: "Prehľad uhradených faktúr a zapísaných odvodov v eurách alebo korunách. Faktúry kedykoľvek exportuješ do CSV alebo Excelu." }
      ],
      qrToggle: "Krajina účtu", sk: "Slovensko", cz: "Česko",
      qrSk: { name: "PAY by square", cur: "1 240,00 €", acc: "SK31 1100 0000 0029 4000 0007" },
      qrCz: { name: "QR Platba", cur: "31 000,00 Kč", acc: "123456789/0800" },
      qrSample: "Ukážka kódu",
      statusRows: [["2026-0142", "Ateliér Lipa", "waiting", "Čaká na úhradu", "1 240,00 €"], ["2026-0141", "Studio Sever", "paid", "Uhradená", "860,00 €"], ["2026-0139", "Ján Horák", "late", "Po splatnosti", "640,00 €"]],
      finance: [["Príjem z faktúr", "18 600,00 €"], ["Čaká na úhradu", "2 480,00 €"], ["Zapísané odvody", "4 950,00 €"]]
    },
    steps: {
      h2: "Prvá faktúra ešte dnes",
      items: [
        ["Vytvor účet", "E-mailom alebo cez Google. Platobnú kartu nepotrebuješ."],
        ["Doplň firmu a účet", "IČO, adresa a číslo účtu. Zadávaš ich iba raz."],
        ["Vystav a pošli", "Skontroluj náhľad, stiahni PDF alebo ho pošli klientovi e-mailom."]
      ]
    },
    trust: {
      h2: "Tvoje dáta patria tebe",
      items: [
        ["Uložené v tvojom účte", "Faktúry, klienti a firemné údaje sú v cloude (Supabase), oddelené od ostatných používateľov."],
        ["Bez sledovania", "Žiadna analytika ani reklamné skripty. Prehliadač si pamätá len prihlásenie a jazyk."],
        ["Export kedykoľvek", "Faktúry si stiahneš do CSV alebo Excelu, keď ich potrebuješ inde."],
        ["Podpora od tvorcu", "Keď niečo nefunguje alebo chýba, napíšeš priamo človeku, ktorý Načas robí."]
      ],
      privacyTitle: "Ochrana údajov",
      privacy: ["Faktúry, klienti a firemné údaje sú uložené v cloude (Supabase) a viazané výhradne na tvoj účet. Iný používateľ sa k nim nedostane.", "V prehliadači sa ukladá iba prihlásenie a jazykové nastavenie. Analytiku ani sledovacie skripty nepoužívame."],
      contact: "Otázky k údajom pošli na"
    },
    faq: {
      h2: "Časté otázky",
      items: [
        ["Funguje Načas na Slovensku aj v Česku?", "Áno. Rozhranie prepneš medzi slovenčinou a češtinou. Slovenský účet dostane kód PAY by square v eurách, český účet QR Platbu v korunách."],
        ["Koľko Načas stojí?", "Účet si vytvoríš zadarmo a bez platobnej karty."],
        ["Môžem zadať číslo účtu namiesto IBAN?", "Pri českom účte áno: predčíslie, číslo účtu a kód banky. Načas z nich pripraví údaje pre QR Platbu."],
        ["Dostanem faktúru ako PDF?", "Áno. Pred odoslaním vidíš náhľad a stiahneš PDF s logom, položkami a platobnými údajmi."],
        ["Pošle Načas faktúru klientovi?", "Áno, e-mailom priamo z aplikácie. Pri faktúre po splatnosti pošleš pripomienku jedným kliknutím."],
        ["Môžem si dáta exportovať?", "Áno, faktúry kedykoľvek stiahneš do CSV alebo Excelu."]
      ]
    },
    final: { h2: "Pošli faktúru, ktorú klient zaplatí načas.", cta: "Vytvoriť účet zadarmo", login: "Už mám účet" },
    footer: { tagline: "Fakturácia pre živnostníkov a malé firmy na Slovensku a v Česku.", product: "Produkt", contact: "Kontakt", privacy: "Ochrana údajov", language: "Jazyk", rights: "Načas" },
    notFound: { title: "Stránka sa nenašla — Načas", h1: "Táto stránka neexistuje.", p: "Odkaz je možno starý alebo obsahuje preklep.", cta: "Späť na úvod" }
  },
  cs: {
    lang: "cs", path: "/cz/", other: "/", otherLabel: "SK", label: "CZ", ogLocale: "cs_CZ",
    title: "Načas — fakturace pro OSVČ s QR platbou",
    description: "Vystav fakturu s QR Platbou nebo slovenským PAY by square, pošli ji e-mailem a sleduj, co je zaplacené. Pro Česko i Slovensko, v korunách i eurech. Účet zdarma.",
    skip: "Přeskočit na obsah",
    nav: { features: "Funkce", start: "Jak začít", faq: "Otázky", login: "Přihlásit se", signup: "Vytvořit účet", open: "Otevřít aplikaci", menu: "Menu", close: "Zavřít menu" },
    hero: {
      h1: "Od práce k platbě. Načas.",
      lead: "Faktura s QR platbou za pár minut. Klient naskenuje kód v bance a ty vidíš, kdy přišly peníze. Pro OSVČ a malé firmy v Česku i na Slovensku.",
      cta: "Vystavit první fakturu", secondary: "Podívat se, jak to funguje",
      note: "Zdarma, bez platební karty."
    },
    demo: {
      invoice: "Faktura", number: "2026-0142", client: "Ateliér Lípa s.r.o.", item: "Návrh vizuální identity",
      due: "Splatnost", dueDate: "14. 12. 2026", total: "K úhradě", amount: "31 000,00 Kč", vs: "VS 20260142",
      waiting: "Čeká na úhradu", paid: "Uhrazená", qr: "QR Platba",
      issued: "Vystavená", issuedDate: "1. 12.", sent: "Odeslaná e-mailem", sentDate: "1. 12.", paidLabel: "Uhrazená", paidDate: "9. 12.",
      early: "5 dní před splatností",
      aria: "Ukázka: faktura vystavená 1. prosince, uhrazená 9. prosince, 5 dní před splatností."
    },
    features: {
      h2: "Všechno, co faktura potřebuje. Nic navíc.",
      items: [
        { id: "faktura", h3: "Faktura hotová za pár minut", p: "Odběratel, položky, DPH a splatnost. Uložené odběratele a položky příště jen vybereš, podobnou fakturu zduplikuješ. PDF má tvoje logo i razítko." },
        { id: "qr-platba", h3: "QR platba pro obě země", p: "V Česku QR Platba v korunách, na Slovensku PAY by square v eurech. Částka, účet i variabilní symbol jsou v kódu, klient nic nepřepisuje." },
        { id: "stav", h3: "Víš, co je zaplacené", p: "Každá faktura má stav: čeká na úhradu, po splatnosti nebo uhrazená. Jedním ťuknutím ji označíš jako zaplacenou, klientovi pošleš upomínku." },
        { id: "financie", h3: "Příjmy a odvody na jednom místě", p: "Přehled uhrazených faktur a zapsaných odvodů v korunách nebo eurech. Faktury kdykoli exportuješ do CSV nebo Excelu." }
      ],
      qrToggle: "Země účtu", sk: "Slovensko", cz: "Česko",
      qrSk: { name: "PAY by square", cur: "1 240,00 €", acc: "SK31 1100 0000 0029 4000 0007" },
      qrCz: { name: "QR Platba", cur: "31 000,00 Kč", acc: "123456789/0800" },
      qrSample: "Ukázka kódu",
      statusRows: [["2026-0142", "Ateliér Lípa", "waiting", "Čeká na úhradu", "31 000,00 Kč"], ["2026-0141", "Studio Sever", "paid", "Uhrazená", "21 500,00 Kč"], ["2026-0139", "Jan Horák", "late", "Po splatnosti", "16 000,00 Kč"]],
      finance: [["Příjem z faktur", "465 000,00 Kč"], ["Čeká na úhradu", "62 000,00 Kč"], ["Zapsané odvody", "99 300,00 Kč"]]
    },
    steps: {
      h2: "První faktura ještě dnes",
      items: [
        ["Vytvoř účet", "E-mailem nebo přes Google. Platební kartu nepotřebuješ."],
        ["Doplň firmu a účet", "IČO, adresa a číslo účtu. Zadáváš je jen jednou."],
        ["Vystav a pošli", "Zkontroluj náhled, stáhni PDF nebo ho pošli klientovi e-mailem."]
      ]
    },
    trust: {
      h2: "Tvoje data patří tobě",
      items: [
        ["Uložená v tvém účtu", "Faktury, odběratelé a firemní údaje jsou v cloudu (Supabase), oddělené od ostatních uživatelů."],
        ["Bez sledování", "Žádná analytika ani reklamní skripty. Prohlížeč si pamatuje jen přihlášení a jazyk."],
        ["Export kdykoli", "Faktury si stáhneš do CSV nebo Excelu, když je potřebuješ jinde."],
        ["Podpora od tvůrce", "Když něco nefunguje nebo chybí, napíšeš přímo člověku, který Načas dělá."]
      ],
      privacyTitle: "Ochrana údajů",
      privacy: ["Faktury, odběratelé a firemní údaje jsou uložené v cloudu (Supabase) a vázané výhradně na tvůj účet. Jiný uživatel se k nim nedostane.", "V prohlížeči se ukládá jen přihlášení a jazykové nastavení. Analytiku ani sledovací skripty nepoužíváme."],
      contact: "Dotazy k údajům pošli na"
    },
    faq: {
      h2: "Časté otázky",
      items: [
        ["Funguje Načas v Česku i na Slovensku?", "Ano. Rozhraní přepneš mezi češtinou a slovenštinou. Český účet dostane QR Platbu v korunách, slovenský účet kód PAY by square v eurech."],
        ["Kolik Načas stojí?", "Účet si vytvoříš zdarma a bez platební karty."],
        ["Můžu zadat číslo účtu místo IBAN?", "Ano: předčíslí, číslo účtu a kód banky. Načas z nich připraví údaje pro QR Platbu."],
        ["Dostanu fakturu jako PDF?", "Ano. Před odesláním vidíš náhled a stáhneš PDF s logem, položkami a platebními údaji."],
        ["Pošle Načas fakturu klientovi?", "Ano, e-mailem přímo z aplikace. U faktury po splatnosti pošleš upomínku jedním kliknutím."],
        ["Můžu si data exportovat?", "Ano, faktury kdykoli stáhneš do CSV nebo Excelu."]
      ]
    },
    final: { h2: "Pošli fakturu, kterou klient zaplatí načas.", cta: "Vytvořit účet zdarma", login: "Už mám účet" },
    footer: { tagline: "Fakturace pro OSVČ a malé firmy v Česku a na Slovensku.", product: "Produkt", contact: "Kontakt", privacy: "Ochrana údajů", language: "Jazyk", rights: "Načas" },
    notFound: { title: "Stránka nenalezena — Načas", h1: "Tahle stránka neexistuje.", p: "Odkaz je možná starý nebo obsahuje překlep.", cta: "Zpět na úvod" }
  }
};
