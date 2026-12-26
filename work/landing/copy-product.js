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
      pdf: { h3: "PDF s tvojím logom.", p: "Pred odoslaním vidíš náhľad. Klientovi ho pošleš e-mailom priamo z aplikácie." },
      ico: { h3: "Zadaj IČO, zvyšok doplníme.", p: "Názov a adresu firmy načítame z registra." },
      privacy: { h3: "Tvoje dáta patria tebe.", p: "Žiadna analytika ani reklamné skripty. Faktúry sú viazané výhradne na tvoj účet." },
      export: { h3: "Export kedykoľvek.", p: "Faktúry stiahneš do CSV alebo Excelu." },
      clientNames: ["Ateliér Lipa", "Štúdio Sever", "Ján Horák"],
      pdfName: "Faktúra 20260142.pdf",
      qrCaptions: ["PAY by square · EUR", "QR Platba · CZK"]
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
      pdf: { h3: "PDF s tvým logem.", p: "Před odesláním vidíš náhled. Klientovi ho pošleš e-mailem přímo z aplikace." },
      ico: { h3: "Zadej IČO, zbytek doplníme.", p: "Název a adresu firmy načteme z ARES." },
      privacy: { h3: "Tvoje data patří tobě.", p: "Žádná analytika ani reklamní skripty. Faktury jsou vázané výhradně na tvůj účet." },
      export: { h3: "Export kdykoli.", p: "Faktury stáhneš do CSV nebo Excelu." },
      clientNames: ["Ateliér Lípa", "Studio Sever", "Jan Horák"],
      pdfName: "Faktura 20260142.pdf",
      qrCaptions: ["QR Platba · CZK", "PAY by square · EUR"]
    },
    stats: {
      label: "Načas v číslech",
      items: [["0 Kč", "za účet, bez platební karty"], ["2 země", "Česko i Slovensko, CZK i EUR"], ["3 kroky", "od odběratele k odeslané faktuře"]]
    },
    toolsCta: "Otevřít",
    closing: { note: "Zdarma, bez platební karty." }
  }
};
