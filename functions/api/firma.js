/* Načas · vyhľadanie firmy podľa IČO (Cloudflare Pages Function, GET /api/firma?ico=…&country=CZ|SK).
   Česko: ARES (Ministerstvo financií ČR). Slovensko: Register právnických osôb (Štatistický úrad SR).
   Oba zdroje sú verejné a bez kľúča; prehliadač ich nemôže volať priamo (CSP connect-src 'self'). */

const json = (data, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
    },
  });

const zipFmt = (z) => { const s = String(z || "").replace(/\s/g, ""); return s.length === 5 ? `${s.slice(0, 3)} ${s.slice(3)}` : s; };
const current = (list) => (Array.isArray(list) ? list.find((x) => !x.validTo) || list[list.length - 1] : null);

async function getJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" }, cf: { cacheTtl: 86400 } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return res.json();
}

async function fromAres(ico) {
  const d = await getJson(`https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/${ico}`);
  if (!d || !d.obchodniJmeno) return null;
  const s = d.sidlo || {};
  const num = [s.cisloDomovni, s.cisloOrientacni ? `${s.cisloOrientacni}${s.cisloOrientacniPismeno || ""}` : ""].filter(Boolean).join("/");
  const street = [s.nazevUlice || s.nazevCastiObce || s.nazevObce || "", num].filter(Boolean).join(" ");
  const city = s.nazevMestskehoObvodu && /^Praha/.test(s.nazevMestskehoObvodu) ? s.nazevMestskehoObvodu : s.nazevObce || "";
  return { source: "ARES", country: "CZ", ico: d.ico, name: d.obchodniJmeno, dissolved: Boolean(d.datumZaniku), street, city, zip: zipFmt(s.psc), dic: d.dic || "" };
}

async function fromRpo(ico) {
  const d = await getJson(`https://api.statistics.sk/rpo/v1/search?identifier=${ico}`);
  const r = d && Array.isArray(d.results) ? d.results[0] : null;
  if (!r) return null;
  const name = current(r.fullNames)?.value;
  if (!name) return null;
  const a = current(r.addresses) || {};
  const num = [a.regNumber ? String(a.regNumber) : "", a.buildingNumber || ""].filter(Boolean).join("/");
  const street = [a.street || a.municipality?.value || "", num].filter(Boolean).join(" ");
  const dissolved = Array.isArray(r.fullNames) && r.fullNames.every((n) => n.validTo);
  return { source: "RPO", country: "SK", ico, name, dissolved, street, city: a.municipality?.value || "", zip: zipFmt(a.postalCodes?.[0]), dic: "" };
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const ico = (url.searchParams.get("ico") || "").replace(/\s/g, "");
  const country = (url.searchParams.get("country") || "").toUpperCase();
  if (!/^\d{6,8}$/.test(ico)) return json({ error: "invalid_ico" }, 400);
  const order = country === "SK" ? [fromRpo, fromAres] : [fromAres, fromRpo];
  let failed = false;
  for (const look of order) {
    try {
      const hit = await look(look === fromAres ? ico.padStart(8, "0") : ico);
      if (hit) return json(hit, 200, 86400);
    } catch (e) {
      failed = true; // jeden register nedostupný: skúsime druhý
    }
  }
  return failed ? json({ error: "upstream_unavailable" }, 502) : json({ error: "not_found" }, 404, 3600);
}
