/* Stránky /ochrana-udajov/ a /podmienky/ (CZ na koreni, SK pod /sk/).
   Obsah je zložený iba z faktov, ktoré web a aplikácia už uvádzajú (copy.js: trust, faq).
   Chýbajúce právne náležitosti doplní vlastník; zoznam je v popise PR. */
module.exports = (t) => {
  const cz = t.lang === "cs", tr = t.trust, faq = t.faq.items;
  const price = faq.find(([q]) => /stoj/i.test(q));
  const exportItem = tr.items[2], noTracking = tr.items[1], support = tr.items[3];
  const base = cz ? "" : "/sk";
  return {
    privacy: {
      path: base + "/ochrana-udajov/",
      other: (cz ? "/sk" : "") + "/ochrana-udajov/",
      title: cz ? "Ochrana údajů - Načas" : "Ochrana údajov - Načas",
      description: cz ? "Jak Načas ukládá faktury, odběratele a firemní údaje." : "Ako Načas ukladá faktúry, klientov a firemné údaje.",
      h1: tr.privacyTitle,
      lead: cz ? "Jak Načas zachází s tvými údaji." : "Ako Načas zaobchádza s tvojimi údajmi.",
      sections: [
        [cz ? "Kde jsou tvá data" : "Kde sú tvoje dáta", [tr.privacy[0]]],
        [cz ? "Co zůstává v prohlížeči" : "Čo zostáva v prehliadači", [tr.privacy[1]]],
        [noTracking[0], [noTracking[1]]],
        [cz ? "Přihlášení" : "Prihlásenie", [cz ? "Přihlásit se můžeš e-mailem a heslem, nebo účtem Google." : "Prihlásiť sa môžeš e-mailom a heslom alebo účtom Google."]],
        [exportItem[0], [exportItem[1]]]
      ]
    },
    terms: {
      path: base + "/podmienky/",
      other: (cz ? "/sk" : "") + "/podmienky/",
      title: cz ? "Podmínky užívání - Načas" : "Podmienky používania - Načas",
      description: cz ? "Co je Načas, kolik stojí a jak se dostaneš ke svým datům." : "Čo je Načas, koľko stojí a ako sa dostaneš k svojim dátam.",
      h1: cz ? "Podmínky užívání" : "Podmienky používania",
      lead: t.footer.tagline,
      sections: [
        [cz ? "Co je Načas" : "Čo je Načas", [t.description]],
        [price ? price[0] : (cz ? "Cena" : "Cena"), [price ? price[1] : ""]],
        [cz ? "Tvá data" : "Tvoje dáta", [tr.privacy[0], exportItem[1]]],
        [support[0], [support[1]]]
      ]
    },
    labels: {
      privacy: tr.privacyTitle,
      terms: cz ? "Podmínky užívání" : "Podmienky používania",
      contact: tr.contact,
      related: cz ? "Související" : "Súvisiace"
    }
  };
};
