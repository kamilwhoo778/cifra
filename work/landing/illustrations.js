/* Načas · ilustrácie dlaždíc „papier a atrament“.
   Jeden systém pre všetky dlaždice:
   - linka Deep Ink 1.5 px, zaoblené konce,
   - výplne: biela (papier), Warm Paper a o tón tmavší plochý tieň posunutý o 5 px (bez rozmazania),
   - Načas Blue iba pre výsledok akcie (sken, doplnenie, export),
   - stavové farby iba ako malá značka stavu, nikdy ako farebná plocha,
   - texty v SVG sú skutočné texty v písmach webu (Figtree / Inter).
   Opakované tvary idú cez triedy v product.css, aby HTML zostalo ľahké. */

const r = (x, y, w, h, c, rx = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`;
/* Papier s plochým tieňom. */
const sheet = (x, y, w, h, rx = 6) => r(x + 5, y + 5, w, h, "sh", rx) + r(x, y, w, h, "pa", rx);
const tx = (x, y, s, c = "t", a = "") => `<text x="${x}" y="${y}" class="${c}"${a ? ` text-anchor="${a}"` : ""}>${s}</text>`;
const line = (x, y, w) => `<path class="ln" d="M${x} ${y}h${w}"/>`;
/* Značka firmy na faktúre: vzorové logo dodávateľa, nie logo Načas. */
const mark = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="9" class="ink"/><path d="M-4.6 3.6 0-4.4l4.6 8z" fill="#fff"/></g>`;
const qr = (x, y, size) => `<use href="#qr-glyph" transform="translate(${x} ${y}) scale(${(size / 25).toFixed(3)})"/>`;
const svg = (w, h, body, cls = "") => `<svg class="ill${cls ? " " + cls : ""}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${body}</svg>`;

module.exports = function illustrations(t, esc) {
  const h = t.product.highlights, L = h.ill, d = t.demo;
  const rows = h.statusRows;

  /* 1 · QR: faktúra a telefón, ktorý z kódu predvyplnil platbu. */
  const qrScene = svg(440, 300,
    sheet(18, 22, 224, 258) +
    mark(44, 52) + line(62, 52, 54) +
    tx(36, 92, esc(`${d.invoice} ${d.number}`), "tb") +
    line(36, 114, 150) + line(36, 130, 118) + line(36, 146, 136) +
    tx(36, 222, esc(d.total), "tm") + tx(36, 246, esc(d.amount), "tb tl") +
    qr(160, 192, 62) +
    `<path class="bs m-scan" d="M152 200v-10h10M222 190h10v10M232 254v10h-10M162 264h-10v-10"/>` +
    `<path class="bs dash m-link" d="M238 214c14-6 20-22 26-40"/>` + `<g class="m-phone">` +
    sheet(266, 34, 152, 250, 22) +
    r(276, 50, 132, 218, "wa", 12) + r(322, 41, 40, 5, "ink", 2.5) +
    tx(290, 80, esc(L.pay), "tb") +
    tx(290, 106, esc(L.amount), "tm") + tx(290, 122, esc(d.amount), "tb") +
    tx(290, 146, "VS", "tm") + tx(290, 162, esc(d.number), "t") +
    tx(290, 186, esc(L.account), "tm") + tx(290, 202, esc(L.acc), "t") +
    r(290, 222, 104, 30, "bl", 7) + tx(342, 242, esc(L.payBtn), "tw", "middle") + `</g>`);

  /* 2 · Stav: termínová čiara (motív značky). Bodka je splatnosť faktúry, čiarkovaná čiara je dnešok:
     po splatnosti leží vľavo od dneška, čakajúca vpravo, uhradená má fajku. */
  const place = { paid: [8, 22, 34], late: [64, 74, 112], waiting: [190, 126, 238] };
  const icon = {
    paid: (x, y) => `<circle cx="${x}" cy="${y}" r="9" class="paid"/><path d="M${x - 4} ${y}l2.8 2.8 5.2-5.6" class="ck"/>`,
    waiting: (x, y) => `<circle cx="${x}" cy="${y}" r="8.5" class="pa"/><path class="s" d="M${x} ${y - 4.5}V${y}l3 2"/>`,
    late: (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" class="late"/>`
  };
  const dot = { paid: "paid", waiting: "ink", late: "late" };
  const timeline = svg(312, 214,
    `<path class="ln2" d="M6 182h300"/>` +
    Array.from({ length: 13 }, (_, i) => `<path class="tick" d="M${12 + i * 24} 178v8"/>`).join("") +
    `<path class="s dash" d="M178 12v176"/>` + tx(178, 206, esc(L.today), "tm", "middle") +
    rows.map(([, who, st, label], i) => {
      const [x, y, dx] = place[st];
      return `<g class="m-row" style="--i:${i}"><path class="s" d="M${dx} ${y + 44}V182"/><circle cx="${dx}" cy="182" r="4" class="${dot[st]}"/>` +
        sheet(x, y, 116, 44, 6) + tx(x + 12, y + 19, esc(who), "tb ts") + tx(x + 12, y + 34, esc(label), "tm ts2") + icon[st](x + 100, y + 16) + `</g>`;
    }).join(""));

  /* 3 · Odberatelia: kartotéka s indexovou záložkou. */
  const cards = svg(300, 196,
    r(50, 12, 226, 118, "sh", 8) + r(36, 26, 226, 122, "wa st", 8) +
    `<path class="pa" d="M184 46v-12a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v12"/>` + tx(205, 43, "A", "tb ts", "middle") +
    sheet(20, 44, 232, 134, 8) +
    `<circle cx="52" cy="80" r="17" class="wa st"/>` + tx(52, 85, esc(L.initials), "tb ts", "middle") +
    tx(80, 76, esc(L.client), "tb") + tx(80, 94, esc(L.clientId), "tm") +
    `<path class="ln3" d="M36 116h200"/>` +
    tx(36, 140, "studio@example.com", "t") + line(36, 160, 120) +
    `<path class="cur m-cur" d="M222 150l0 26 7-6 5 11 5-2-5-11 9-1z"/>`);

  /* 4 · PDF: dvojstrana faktúra s logom dodávateľa a zahnutým rohom. */
  const pdf = svg(300, 216,
    r(80, 10, 172, 194, "wa st", 5) +
    `<g class="m-page"><path class="sh" d="M57 25h132l28 28v160H57z"/><path class="pa" d="M52 20h132l28 28v160H52z"/><path class="fold" d="M184 20v28h28"/>` +
    mark(74, 46) + tx(90, 50, esc(h.logoName), "tb ts") +
    line(66, 72, 96) + line(66, 84, 64) +
    `<path class="ln3" d="M66 102h132"/>` +
    tx(66, 120, esc(d.item), "t ts2") + tx(198, 136, esc(d.amount), "tb ts", "end") +
    `<path class="ln3" d="M66 148h132"/>` +
    tx(66, 170, esc(d.total), "tm ts2") + tx(66, 190, esc(d.amount), "tb tmd") +
    qr(170, 160, 32) + `</g>`);

  /* 5 · IČO: osem políčok ako na úradnom tlačive, výsledok na vizitke. */
  const digits = "12345678".split("");
  const co = h.company;
  const ico = svg(300, 214,
    tx(14, 18, "IČO", "tb ts") +
    digits.map((n, i) => r(14 + i * 34, 28, 30, 40, "pa", 5) + `<g class="m-digit" style="--i:${i}">` + tx(29 + i * 34, 54, n, "tb tl", "middle") + `</g>`).join("") +
    `<g class="m-result"><path class="bs" d="M150 78v22m-6-6 6 6 6-6"/>` +
    sheet(14, 110, 268, 92, 8) +
    tx(32, 140, esc(co.name), "tb") + tx(32, 160, esc(co.address), "t") +
    `<path class="bs" d="M32 180l3.5 3.5 6.5-7"/>` + tx(48, 184, esc(co.source), "tbl ts2") + `</g>`);

  /* 6 · Súkromie: zapečatená obálka, pečať je ciferník zo značky. */
  const seal = svg(220, 150,
    `<rect x="14" y="20" width="192" height="116" rx="8" class="nl"/><path class="nl" d="M14 28l96 64 96-64"/>` +
    `<circle cx="110" cy="92" r="21" class="bl"/><circle cx="110" cy="92" r="15" class="nw"/><path class="nw" d="M110 92v-9M110 92l6 4"/>`,
    "ill-dark");

  /* 7 · Export: tabuľka sa uloží do dvoch súborov. */
  const cols = [10, 92, 186, 262];
  const exp = svg(470, 176,
    sheet(10, 16, 252, 142, 6) +
    `<path class="wa" d="M10 22a6 6 0 0 1 6-6h240a6 6 0 0 1 6 6v22H10z"/>` +
    [72, 100, 128].map((y) => `<path class="grid" d="M10 ${y}h252"/>`).join("") + `<path class="grid" d="M10 44h252M92 16v142M186 16v142"/>` +
    h.exportHead.map((c, i) => tx(i < 2 ? cols[i] + 10 : cols[3] - 10, 35, esc(c), "tm ts2", i < 2 ? "" : "end")).join("") +
    rows.map(([no, who, , , sum], i) => { const y = 63 + i * 28; return tx(20, y, no, "t ts2") + tx(102, y, esc(who), "t ts2") + tx(252, y, esc(sum), "tb ts2", "end"); }).join("") +
    `<path class="bs" d="M276 88h40m-7-7 7 7-7 7"/>` +
    [[334, 18, ".csv"], [370, 46, ".xlsx"]].map(([x, y, n]) =>
      `<path class="sh" d="M${x + 5} ${y + 5}h62l18 18v86h-80z"/><path class="pa" d="M${x} ${y}h62l18 18v86h-80z"/><path class="fold" d="M${x + 62} ${y}v18h18"/>` +
      tx(x + 10, y + 22, n, "tb ts") + line(x + 12, y + 44, 46) + line(x + 12, y + 56, 34) + line(x + 12, y + 68, 40)).join(""));

  return { qrScene, timeline, cards, pdf, ico, seal, exp };
};
