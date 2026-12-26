/* Načas · texty produktovej stránky: prehľad funkcií, čísla a záverečná výzva.
   Všetky tvrdenia vychádzajú z existujúcich textov (copy.js, copy-extra.js) a z funkcií aplikácie. */
module.exports = {
  sk: {
    lead: "Vystav faktúru s QR platbou, pošli ju e-mailom a maj prehľad, čo je zaplatené.",
    cta: "Vystaviť faktúru zadarmo",
    more: "Ako to funguje",
    highlights: {
      h2: "Všetko, čo faktúra potrebuje. Nič navyše.",
      nav: "Funkcie",
      qr: { h3: "Klient naskenuje. Ty dostaneš zaplatené.", p: "Suma, účet aj variabilný symbol sú v kóde. Na Slovensku PAY by square v eurách, v Česku QR Platba v korunách." },
      status: { h3: "Hneď vidíš, kto ešte nezaplatil.", p: "Čaká na úhradu, po splatnosti alebo uhradená. Pripomienku pošleš jedným kliknutím." },
      clients: { h3: "Odberateľov zadáš raz.", p: "Nabudúce ich len vyberieš. Podobnú faktúru skopíruješ a číslo aj dátumy sa doplnia samy." },
      pdf: { h3: "PDF s tvojím logom.", p: "Pred odoslaním vidíš presne to, čo dostane klient. Faktúru mu pošleš e-mailom priamo z aplikácie." },
      ico: { h3: "Zadaj IČO, zvyšok doplníme.", p: "Názov a adresu firmy načítame z registra." },
      privacy: { h3: "Tvoje dáta patria tebe.", p: "Žiadna analytika ani reklamné skripty. Faktúry sú viazané výhradne na tvoj účet." },
      export: { h3: "Export kedykoľvek.", p: "Faktúry stiahneš do CSV alebo Excelu." },
      ill: { pay: "Platba", amount: "Suma", account: "IBAN", acc: "SK31 1100 0000 0029…", payBtn: "Zaplatiť", today: "Dnes", initials: "AL", client: "Ateliér Lipa s.r.o.", clientId: "IČO 87 654 321" },
      statusRows: [["20260143", "Štúdio Sever", "waiting", "Čaká na úhradu", "860,00 €"], ["20260142", "Ateliér Lipa", "paid", "Uhradená", "1 240,00 €"], ["20260139", "Ján Horák", "late", "Po splatnosti", "640,00 €"]],
      company: { name: "Tvoja firma s.r.o.", address: "Hlavná 1, 811 01 Bratislava", source: "Doplnené z registra" },
      logoName: "Tvoja firma",
      exportHead: ["Číslo", "Odberateľ", "Suma"],
      qrCaptions: ["PAY by square v eurách", "QR Platba v korunách"]
    },
    stats: {
      label: "Načas v číslach",
      items: [["0 €", "za účet, bez platobnej karty"], ["2 krajiny", "Slovensko aj Česko, EUR aj CZK"], ["3 kroky", "od odberateľa po odoslanú faktúru"]]
    },
    toolsCta: "Otvoriť",
    closing: { note: "Zadarmo, bez platobnej karty." }
  },
  cs: {
    lead: "Vystav fakturu s QR platbou, pošli ji e-mailem a měj přehled, co je zaplacené.",
    cta: "Vystavit fakturu zdarma",
    more: "Jak to funguje",
    highlights: {
      h2: "Všechno, co faktura potřebuje. Nic navíc.",
      nav: "Funkce",
      qr: { h3: "Klient naskenuje. Ty dostaneš zaplaceno.", p: "Částka, účet i variabilní symbol jsou v kódu. V Česku QR Platba v korunách, na Slovensku PAY by square v eurech." },
      status: { h3: "Hned vidíš, kdo ještě nezaplatil.", p: "Čeká na úhradu, po splatnosti, nebo uhrazená. Upomínku pošleš jedním kliknutím." },
      clients: { h3: "Odběratele zadáš jednou.", p: "Příště je jen vybereš. Podobnou fakturu zkopíruješ a číslo i data se doplní samy." },
      pdf: { h3: "PDF s tvým logem.", p: "Před odesláním vidíš přesně to, co dostane klient. Fakturu mu pošleš e-mailem přímo z aplikace." },
      ico: { h3: "Zadej IČO, zbytek doplníme.", p: "Název a adresu firmy načteme z ARES." },
      privacy: { h3: "Tvoje data patří tobě.", p: "Žádná analytika ani reklamní skripty. Faktury jsou vázané výhradně na tvůj účet." },
      export: { h3: "Export kdykoli.", p: "Faktury stáhneš do CSV nebo Excelu." },
      ill: { pay: "Platba", amount: "Částka", account: "Účet", acc: "123456789/0800", payBtn: "Zaplatit", today: "Dnes", initials: "AL", client: "Ateliér Lípa s.r.o.", clientId: "IČO 87654321" },
      statusRows: [["20260143", "Studio Sever", "waiting", "Čeká na úhradu", "21 500,00 Kč"], ["20260142", "Ateliér Lípa", "paid", "Uhrazená", "31 000,00 Kč"], ["20260139", "Jan Horák", "late", "Po splatnosti", "16 000,00 Kč"]],
      company: { name: "Tvoje firma s.r.o.", address: "Hlavní 1, 110 00 Praha 1", source: "Doplněno z ARES" },
      logoName: "Tvoje firma",
      exportHead: ["Číslo", "Odběratel", "Částka"],
      qrCaptions: ["QR Platba v korunách", "PAY by square v eurech"]
    },
    stats: {
      label: "Načas v číslech",
      items: [["0 Kč", "za účet, bez platební karty"], ["2 země", "Česko i Slovensko, CZK i EUR"], ["3 kroky", "od odběratele k odeslané faktuře"]]
    },
    toolsCta: "Otevřít",
    closing: { note: "Zdarma, bez platební karty." }
  }
};
