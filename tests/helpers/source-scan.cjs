/* Source scanner for the redesign guard tests.
   Finds JS string literals and named function bodies without a parser dependency. */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(__dirname, "..", "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n?/g, "\n");
const sha256 = text => crypto.createHash("sha256").update(text).digest("hex");

const REGEX_BEFORE = new Set([..."(,=:[!&|?{};+-*%<>~^"]);
const REGEX_WORDS = new Set(["return", "typeof", "case", "in", "of", "new", "delete", "void", "throw", "else", "do", "yield", "await"]);

/* Walks JS source. Calls onString(value) for every string literal and every static part of a template.
   Returns the index where scanning stopped (used for brace matching). */
function walk(src, start = 0, { onString = () => {}, stopAtDepth = -1 } = {}) {
  let i = start, depth = 0, prev = "", prevWord = "";
  const regexAllowed = () => prev === "" || REGEX_BEFORE.has(prev) || REGEX_WORDS.has(prevWord);
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === "/" && n === "/") { const e = src.indexOf("\n", i); i = e < 0 ? src.length : e; continue; }
    if (c === "/" && n === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? src.length : e + 2; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1, out = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\") { out += unescape(src, j); j += escapeLength(src, j); continue; }
        if (src[j] === "\n") break;
        out += src[j++];
      }
      onString(out); i = j + 1; prev = c; prevWord = ""; continue;
    }
    if (c === "`") {
      let j = i + 1, out = "";
      while (j < src.length && src[j] !== "`") {
        if (src[j] === "\\") { out += unescape(src, j); j += escapeLength(src, j); continue; }
        if (src[j] === "$" && src[j + 1] === "{") {
          onString(out); out = "";
          j = walk(src, j + 2, { onString, stopAtDepth: 0 }) + 1;
          continue;
        }
        out += src[j++];
      }
      onString(out); i = j + 1; prev = "`"; prevWord = ""; continue;
    }
    if (c === "/" && regexAllowed()) {
      let j = i + 1, cls = false;
      while (j < src.length && src[j] !== "\n") {
        if (src[j] === "\\") { j += 2; continue; }
        if (src[j] === "[") cls = true; else if (src[j] === "]") cls = false;
        else if (src[j] === "/" && !cls) break;
        j++;
      }
      j++; while (/[a-z]/i.test(src[j] || "")) j++;
      i = j; prev = ")"; prevWord = ""; continue;
    }
    if (c === "{") depth++;
    if (c === "}") { if (depth === stopAtDepth) return i; depth--; }
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_$0-9]/.test(c)) {
      let j = i; while (j < src.length && /[A-Za-z_$0-9]/.test(src[j])) j++;
      prevWord = src.slice(i, j); prev = "a"; i = j;
      continue;
    }
    prev = c; prevWord = ""; i++;
  }
  return i;
}
function escapeLength(src, j) {
  const n = src[j + 1];
  if (n === "u" && src[j + 2] === "{") return src.indexOf("}", j) - j + 1;
  if (n === "u") return 6;
  if (n === "x") return 4;
  return 2;
}
function unescape(src, j) {
  const n = src[j + 1];
  if (n === "u" && src[j + 2] === "{") return String.fromCodePoint(parseInt(src.slice(j + 3, src.indexOf("}", j)), 16));
  if (n === "u") return String.fromCharCode(parseInt(src.slice(j + 2, j + 6), 16));
  if (n === "x") return String.fromCharCode(parseInt(src.slice(j + 2, j + 4), 16));
  return ({ n: "\n", t: "\t", r: "", "\n": "" })[n] ?? n;
}

/* Source text of `function name(...) {...}` (also async), exactly as written. */
function functionSource(src, name) {
  const m = new RegExp(`(?:async\\s+)?function\\s+${name.replace(/\$/g, "\\$")}\\s*\\(`).exec(src);
  if (!m) return null;
  let i = m.index + m[0].length, paren = 1;
  while (i < src.length && paren) { if (src[i] === "(") paren++; else if (src[i] === ")") paren--; i++; }
  const open = src.indexOf("{", i);
  const end = walk(src, open + 1, { stopAtDepth: 0 });
  return src.slice(m.index, end + 1);
}

/* ---- user-visible copy ---- */
const DIACRITIC = /[áäčďéěíĺľňóôŕřšťúůýžÁÄČĎÉĚÍĹĽŇÓÔŔŘŠŤÚŮÝŽ]/;
const WORDS = /^\p{Lu}\p{Ll}[^{}<>=;#`$\\|*^~\[\]_@]*$/u;
const CODEY = /=>|[{}<>=;#]|^\.|^\[|https?:|\.(js|css|svg|png|pdf|json)\b/;

function normalise(text) { return text.replace(/\s+/g, " ").trim(); }
function isCopy(s) {
  if (s.length < 2 || CODEY.test(s)) return false;
  if (DIACRITIC.test(s)) return true;
  // Plain-ASCII copy starts with a capital, e.g. "Doklady", "Bez DPH · 0 %". camelCase identifiers are skipped.
  // shortcut: lowercase copy without diacritics ("alebo", "ks") is not covered; add it here if a PR moves such words.
  return WORDS.test(s) && (/\s/.test(s) || !/\p{Ll}\p{Lu}/u.test(s));
}
function pieces(raw) {
  if (!/<[a-z/!]/i.test(raw)) return [raw];
  const out = [];
  raw.replace(/\b(?:aria-label|title|placeholder|alt|data-label|data-compact|data-label-open|data-label-close)\s*=\s*"([^"]*)"/g, (_, v) => out.push(v));
  out.push(...raw.replace(/<[^>]*>/g, "\u0000").split("\u0000"));
  return out;
}
function collectCopyFromJs(src, into) {
  walk(src, 0, { onString: raw => { for (const p of pieces(raw)) { const s = normalise(p); if (isCopy(s)) into.add(s); } } });
}
function collectCopyFromHtml(src, into) {
  src.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_, js) => { collectCopyFromJs(js, into); return ""; });
  const markup = src.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  for (const p of pieces(markup)) { const s = normalise(p.replace(/&nbsp;/g, " ")); if (isCopy(s)) into.add(s); }
}

/* App surfaces the native redesign may touch. Landing and marketing pages are out of scope. */
const COPY_EXCLUDE = new Set(["build.js", "css-prune.js", "vendor-qrcode.js", "landing-v6.js"]);
function appCopyFiles() {
  return fs.readdirSync(path.join(ROOT, "work"))
    .filter(f => (f.endsWith(".js") && !COPY_EXCLUDE.has(f)) || f === "cifra-premium-rebuild.html")
    .sort().map(f => "work/" + f);
}
function appCopy() {
  const set = new Set();
  for (const file of appCopyFiles()) {
    const src = read(file);
    if (file.endsWith(".html")) collectCopyFromHtml(src, set); else collectCopyFromJs(src, set);
  }
  return [...set].sort();
}

/* ---- protected invoice, sync and 2FA code ---- */
const PROTECTED_FILES = [
  "work/invoice-doc.js",          // invoice document markup and legal lines
  "work/vystav-finance.js",       // totals, VAT, rounding, due status
  "assets/vendor/pdf-fonts.js",   // PDF fonts
  "work/books.js",                // document sync (nacas_books)
  "work/vendor-qrcode.js"         // QR encoder
];
const PROTECTED_FUNCTIONS = {
  "work/cifra-core.js": ["nextNumber", "paymentMeta", "spdPayload", "qrPayload", "saveInvoice", "saveInvoiceRemoteAtomic",
    "readOutbox", "writeOutbox", "isRetryableSyncError"],
  "work/desk-account.js": ["guard", "mfa"]
};
function protectedHashes() {
  const files = {}, functions = {};
  for (const f of PROTECTED_FILES) files[f] = sha256(read(f));
  for (const [file, names] of Object.entries(PROTECTED_FUNCTIONS)) {
    const src = read(file);
    for (const name of names) {
      const body = functionSource(src, name);
      // Whitespace-only edits (reformatting, moving) do not count as a change.
      functions[`${file}#${name}`] = body ? sha256(body.replace(/\s+/g, " ").trim()) : "missing";
    }
  }
  return { files, functions };
}

module.exports = { ROOT, read, sha256, walk, functionSource, appCopy, appCopyFiles, protectedHashes, isCopy };
