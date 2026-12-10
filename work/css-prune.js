/* Načas · odstráni z CSS aplikácie pravidlá starej landing page (triedy v3-…v6-, landing),
   ktoré už v aplikácii neexistujú, a animácie (@keyframes), na ktoré potom nič neodkazuje.
   Bezpečné: pravidlo padne, len ak jeho selektor vyžaduje takú triedu, ktorú markup ani JS nikde nepoužíva. */
const PREFIX = /^(v[3-6]-|landing)/;
function split(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) { out.push({ raw: css.slice(i) }); break; }
    const head = css.slice(i, open);
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
    out.push({ head, body: css.slice(open + 1, j - 1) });
    i = j;
  }
  return out;
}
function prune(css, used) {
  const dead = (sel) => (sel.match(/\.[A-Za-z0-9_-]+/g) || []).some((c) => PREFIX.test(c.slice(1)) && !used.has(c.slice(1)));
  const walk = (src) => split(src).map((n) => {
    if (n.raw !== undefined) return n.raw;
    const h = n.head.trim();
    if (/^@(media|supports|layer|container)/.test(h)) { const inner = walk(n.body); return inner.trim() ? n.head + "{" + inner + "}" : ""; }
    if (h.startsWith("@")) return n.head + "{" + n.body + "}";
    const sels = h.replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((s) => s.trim()).filter(Boolean);
    const keep = sels.filter((s) => !dead(s));
    if (!keep.length) return "";
    return (keep.length === sels.length ? n.head : keep.join(",")) + "{" + n.body + "}";
  }).join("");
  let out = walk(css);
  const frames = [...out.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  for (const f of frames) {
    const refs = out.split(f).length - 1;
    if (refs <= 1) out = out.replace(new RegExp("@keyframes\\s+" + f + "\\s*\\{(?:[^{}]*\\{[^{}]*\\})*[^{}]*\\}"), "");
  }
  return out;
}
function usedClasses(...sources) {
  const used = new Set();
  for (const s of sources) for (const m of s.matchAll(/[A-Za-z0-9_-]+/g)) if (PREFIX.test(m[0])) used.add(m[0]);
  return used;
}
module.exports = { prune, usedClasses };
