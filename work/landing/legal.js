/* Načas · stránka Ochrana údajov a podmienky použitia (CZ /ochrana-udaju/, SK /sk/ochrana-udajov/). */
const EMAIL = "kamil.hortik@gmail.com";
module.exports = {
  cs: {
    path: "/ochrana-udaju/",
    title: "Ochrana osobních údajů a podmínky použití — Načas",
    description: "Jaké údaje Načas zpracovává, kde jsou uložené, komu je předává a jaká máš práva. Plus stručné podmínky použití.",
    h1: "Ochrana údajů a podmínky",
    lead: "Krátce a bez právničiny: co o tobě Načas ukládá, proč a co s tím můžeš dělat.",
    updated: "Platné od 10. 12. 2026",
    sections: [
      ["Kdo údaje zpracovává", [`Správcem údajů je provozovatel služby Načas. Ozvat se můžeš na ${EMAIL}.`]],
      ["Jaké údaje ukládáme", [
        "Účet: e-mail a údaje z přihlášení (u přihlášení přes Google také jméno).",
        "Tvoje firma: název, adresa, IČO, DIČ, bankovní účet, logo a nastavení faktur.",
        "Odběratelé, položky a faktury, které v aplikaci vytvoříš.",
        "Nic dalšího: žádnou analytiku, reklamní ani sledovací skripty."]],
      ["Proč je potřebujeme", ["Jen abychom ti mohli poskytovat službu: ukládat faktury, vytvářet PDF a QR platbu a na tvůj pokyn odeslat e-mail (čl. 6 odst. 1 písm. b GDPR). Údaje neprodáváme a nepoužíváme k marketingu."]],
      ["Kde jsou uložené a kdo další je vidí", [
        "Supabase: databáze a přihlášení, servery v EU (Frankfurt).",
        "Cloudflare: provoz webu a aplikace.",
        "Resend: odeslání e-mailu s fakturou nebo upomínkou, jen když ho sám odešleš.",
        "ARES a Register právnických osôb SR: při doplnění firmy se odešle jen zadané IČO.",
        "Data jsou vázaná na tvůj účet; jiný uživatel se k nim nedostane."]],
      ["Jak dlouho", ["Dokud máš účet. Když nás požádáš o zrušení účtu, data smažeme. Faktury jsi ze zákona povinen archivovat sám (u daňových dokladů obvykle 10 let), proto si je před zrušením stáhni do PDF nebo exportuj do CSV či Excelu."]],
      ["Prohlížeč a cookies", ["Prohlížeč si pamatuje jen přihlášení, jazyk a měnu. Nepoužíváme cookies třetích stran, proto se tě na nic neptáme."]],
      ["Tvoje práva", [
        "Můžeš požádat o přístup ke svým údajům, jejich opravu, výmaz nebo omezení zpracování a vznést námitku.",
        "Přenositelnost: faktury kdykoli exportuješ do CSV nebo Excelu.",
        "Stížnost můžeš podat u Úřadu pro ochranu osobních údajů (uoou.gov.cz)."]]
    ],
    termsTitle: "Podmínky použití",
    terms: [
      "Načas je zdarma a poskytujeme ho tak, jak je. Snažíme se, aby fungoval spolehlivě, ale nemůžeme zaručit nepřetržitý provoz.",
      "Za správnost údajů na fakturách a za své daňové povinnosti odpovídáš ty. Načas nenahrazuje účetního ani daňového poradce.",
      "Odesílání e-mailů nesmíš používat ke spamu ani k obtěžování.",
      "Službu můžeme měnit. O podstatných změnách těchto pravidel dáme vědět e-mailem předem.",
      `Dotazy, žádosti o smazání účtu nebo export údajů posílej na ${EMAIL}.`
    ],
    footerLink: "Ochrana údajů a podmínky"
  },
  sk: {
    path: "/sk/ochrana-udajov/",
    title: "Ochrana osobných údajov a podmienky používania — Načas",
    description: "Aké údaje Načas spracúva, kde sú uložené, komu ich odovzdáva a aké máš práva. Plus stručné podmienky používania.",
    h1: "Ochrana údajov a podmienky",
    lead: "Stručne a bez právničiny: čo o tebe Načas ukladá, prečo a čo s tým môžeš robiť.",
    updated: "Platné od 10. 12. 2026",
    sections: [
      ["Kto údaje spracúva", [`Prevádzkovateľom je prevádzkovateľ služby Načas. Ozvať sa môžeš na ${EMAIL}.`]],
      ["Aké údaje ukladáme", [
        "Účet: e-mail a údaje z prihlásenia (pri prihlásení cez Google aj meno).",
        "Tvoja firma: názov, adresa, IČO, DIČ, IČ DPH, bankový účet, logo a nastavenia faktúr.",
        "Odberatelia, položky a faktúry, ktoré v aplikácii vytvoríš.",
        "Nič ďalšie: žiadnu analytiku, reklamné ani sledovacie skripty."]],
      ["Prečo ich potrebujeme", ["Len aby sme ti mohli poskytovať službu: ukladať faktúry, vytvárať PDF a QR platbu a na tvoj pokyn odoslať e-mail (čl. 6 ods. 1 písm. b GDPR). Údaje nepredávame a nepoužívame na marketing."]],
      ["Kde sú uložené a kto ďalší ich vidí", [
        "Supabase: databáza a prihlásenie, servery v EÚ (Frankfurt).",
        "Cloudflare: prevádzka webu a aplikácie.",
        "Resend: odoslanie e-mailu s faktúrou alebo upomienkou, len keď ho sám odošleš.",
        "Register právnických osôb SR a ARES: pri doplnení firmy sa odošle iba zadané IČO.",
        "Dáta sú viazané na tvoj účet; iný používateľ sa k nim nedostane."]],
      ["Ako dlho", ["Kým máš účet. Keď nás požiadaš o zrušenie účtu, dáta vymažeme. Faktúry si zo zákona archivuješ sám (pri daňových dokladoch spravidla 10 rokov), preto si ich pred zrušením stiahni do PDF alebo exportuj do CSV či Excelu."]],
      ["Prehliadač a cookies", ["Prehliadač si pamätá len prihlásenie, jazyk a menu. Nepoužívame cookies tretích strán, preto sa ťa na nič nepýtame."]],
      ["Tvoje práva", [
        "Môžeš požiadať o prístup k svojim údajom, ich opravu, vymazanie alebo obmedzenie spracúvania a namietať.",
        "Prenosnosť: faktúry kedykoľvek exportuješ do CSV alebo Excelu.",
        "Sťažnosť môžeš podať na Úrade na ochranu osobných údajov SR (dataprotection.gov.sk)."]]
    ],
    termsTitle: "Podmienky používania",
    terms: [
      "Načas je zadarmo a poskytujeme ho tak, ako je. Snažíme sa, aby fungoval spoľahlivo, no nevieme zaručiť nepretržitú prevádzku.",
      "Za správnosť údajov na faktúrach a za svoje daňové povinnosti zodpovedáš ty. Načas nenahrádza účtovníka ani daňového poradcu.",
      "Odosielanie e-mailov nesmieš používať na spam ani obťažovanie.",
      "Službu môžeme meniť. O podstatných zmenách týchto pravidiel dáme vedieť e-mailom vopred.",
      `Otázky, žiadosti o zrušenie účtu alebo export údajov posielaj na ${EMAIL}.`
    ],
    footerLink: "Ochrana údajov a podmienky"
  }
};
