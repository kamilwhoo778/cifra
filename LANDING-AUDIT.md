# Landing page audit and redesign

The landing page (`/` in Czech, `/sk/` in Slovak) was rebuilt in the style of Apple and Google product pages. The brand palette from `BRAND.md` is unchanged: Načas Blue `#3157D5`, Deep Ink `#172033`, Warm Paper `#F6F5F1`, white, and status colors used only for status.

Each section below is one reviewer's critique of the previous page, followed by what changed. "Applied" means the change is in this commit. "Open" means it needs a decision or data only the owner has.

## What the page looks like now

1. A glass navigation bar (the exception allowed in `DESIGN.md`) with links to *Jak to funguje*, *Funkce* and *Otázky*.
2. A centered hero with an eyebrow line, the headline *Od práce k platbě. Načas.*, one sentence of lead copy, the blue primary button, a secondary text link (*Jak to funguje ›*), and the note *Zdarma, bez platební karty.* The scroll-driven envelope and invoice animation sits underneath.
3. The interactive laptop walkthrough, unchanged.
4. **New:** a feature grid (*Všechno, co faktura potřebuje. Nic navíc.*) with seven tiles, each showing a real UI element: QR code, payment statuses, client picker, PDF file, IČO field, privacy (Deep Ink tile), export.
5. **New:** a numbers band: *0 Kč · 2 země · 3 kroky*.
6. **New:** free tools (QR generator, invoice template), which previously were only linked from the footer.
7. The FAQ, unchanged.
8. **New:** a closing call to action (*Vystav první fakturu ještě dnes.*) with a login link for returning users.
9. A footer with a *Funkce* link and a language switch.

## Photographer

- **Finding:** The product, the invoice, sat off-center on the right and competed with a large left-aligned headline. The eye had two subjects.
  **Applied:** The layout is now symmetrical: headline on top, invoice centered below as the single subject. The shadow is a soft drop shadow falling straight down, matching the light direction of the laptop render.
- **Finding:** At 1440×900 the bottom of the envelope was cropped by the fold.
  **Applied:** Hero spacing now adapts to viewport height. The whole invoice and envelope fit at 1440×900 and 1920×1080. At 1280×720 about 80 px peek below the fold, which reads as an invitation to scroll.
- **Open:** The OG images (`assets/og-*.png`) were not re-shot. Once the page is approved, regenerate them from the new hero.

## Cinematographer

- **Finding:** The story had close-ups (envelope, laptop) but no wide shot and no ending. After the laptop closed, the page cut straight to the FAQ.
  **Applied:** The sequence now runs: establishing shot (hero), close-up (laptop demo), wide shot (feature grid), beat (numbers), end card (closing CTA). The new sections use the same scroll-scrubbed reveal as the FAQ and footer, in `journey.js`. No new animation system and no new timings.
- **Applied:** The reduced-motion version shows the complete page with no motion. Verified in Chromium with `prefers-reduced-motion: reduce`.

## Influencer / social

- **Finding:** Nothing on the home page was shareable on its own. The free QR generator, the most linkable asset, was buried in the footer.
  **Applied:** The free tools now have their own section with *Otevřít ›* links.
- **Finding:** There is no social proof: no testimonials, user counts or logos.
  **Not applied on purpose:** Inventing any would be fake data, which `DESIGN.md` forbids. **Open:** collect two or three real quotes from users and add a quote band between the numbers and the tools.

## Web designer

- **Finding:** One primary action per view was respected, but the hero had no secondary route for people not ready to sign up.
  **Applied:** The hero has an Apple-style text link (*Jak to funguje ›*) next to the blue button. The link is blue text without a fill, so the button stays the only dominant action.
- **Finding:** The page ended without a final call to action.
  **Applied:** A closing section repeats the offer, with *Už mám účet ›* for returning users. Both links switch automatically for logged-in users through the existing `data-cta` and `data-guest` script.
- **Finding:** Section rhythm alternated randomly between white and warm.
  **Applied:** The order is now warm (hero), white (demo), warm (features), white (numbers and tools), warm (FAQ), white (closing).

## App designer

- **Finding:** Feature claims were plain text with no visual evidence.
  **Applied:** Each tile shows the real UI element it describes, using the app's own patterns: status pills with the paid, waiting and overdue colors, a client dropdown, a focused input with the blue focus ring, a PDF row. The sample data comes from the existing copy (`statusRows`, the client names, invoice 20260142).
- **Open:** *Vyzkoušet si fakturaci* in the walkthrough is still small blue text. Making it a secondary button would add a second strong action to that view. It was left alone.

## App developer

- **Checked:** The editor demo loads lazily and has a working fallback (`no-editor`) when the import fails. Autoplay pauses for hidden tabs and reduced motion. No changes needed.
- **Applied:** The QR code in the feature grid reuses the hero's QR path through `<use href="#qr-glyph">` instead of generating a second ~3.5 KB SVG.

## Head hunter (credibility of the team behind the product)

- **Finding:** The page never says who makes Načas. The only contact is a personal Gmail address, and the footer has no operator details. Czech and Slovak business buyers look for an IČO and a legal name before trusting an invoicing tool.
  **Open:** This needs your data. Add the operator name and IČO to the footer, and move contact to a domain address such as `podpora@…`. The FAQ privacy block also uses the Gmail address.
- **Applied, partly:** The privacy tile states the existing claim of no analytics or ad scripts, which is a trust signal you can actually back up.

## Copywriter

- **Finding:** The old lead *„…pošli ji klientovi přímo z Načas“* reads awkwardly in both languages because the brand name stays undeclined after *z*. It also repeated what the CTA says.
  **Applied:** The new lead lists three verbs and one benefit: *Vystav fakturu s QR platbou, pošli ji e-mailem a měj přehled, co je zaplacené.* (Slovak: *Vystav faktúru s QR platbou, pošli ju e-mailom a maj prehľad, čo je zaplatené.*). It matches the meta description, so search snippets and the page say the same thing.
- **Applied:** The new headlines follow the brand rule of one sentence, one piece of information: *Klient naskenuje. Ty dostaneš zaplaceno.*, *Odběratele zadáš jednou.*, *Export kdykoli.* All claims come from the existing copy and current app features. Nothing new is promised.
- **Applied:** The Slovak copy is written separately rather than machine-swapped (*registra* rather than *ARES*, and *EUR* comes first).

## UI developer

- **Finding:** `landing.css` is inlined into every public page and still carried rules for sections deleted months ago (facts strip, dark QR band, pricing, steps, trust grid, feature rows).
  **Applied:** Rules whose classes appear in no generated page or script were removed. The inline CSS went from 33.5 KB to 24.3 KB. Every public page is about 9 KB lighter.
- **Applied:** The new styles live in `work/landing/product.css` and use only existing variables (`--blue`, `--ink`, `--warm`, `--rule`, `--r-lg`, `--radius-control`). The build appends the file to `assets/journey.css`, which loads only on the home pages.

## Front-end developer

| Page | Before | After |
| --- | --- | --- |
| `index.html` (CZ) | 81.4 KB | 79.3 KB, with 4 more sections |
| `qr-platba/index.html` | 64.7 KB | 55.7 KB |
| `vzor-faktury/index.html` | 65.3 KB | 56.2 KB |

- **Applied:** The cache-busting version went from `journey.css?v=5` to `v=6`.
- **Checked:** No horizontal overflow at 390, 1024, 1280, 1366, 1440 or 1920 px. No console errors. The 90 KB page budget and the no-external-scripts test still pass.

## Backend developer

- **Checked:** `_headers` is solid: HSTS, `frame-ancestors 'none'`, a per-path CSP, `nosniff`, COOP, and a locked-down `connect-src` for the app.
- **Open:** The CSP still allows `script-src 'unsafe-inline'` on the marketing pages. The build could compute SHA-256 hashes of the inline scripts and write them into `_headers`. It's a worthwhile hardening step, but it's a separate change with its own testing.
- **Open:** `/assets/journey.css` and `/assets/editor-demo.js` have no explicit `Cache-Control`. Both are versioned with `?v=`, so a one-week max-age, like `/assets/brand/*`, would be safe.

## Verification

- `npm test`: 106 tests pass. The one failure (`invoices remember the payment date…`) already failed before this change and is unrelated to the landing page.
- Visual check in headless Chromium at desktop (1440×900) and mobile (390×844), with and without reduced motion, plus the QR tool, invoice template and 404 pages.

## Round 2: landscape and inconsistent details

- **Landscape hero:** On landscape phones, tablets and shorter laptops (height up to 800 px), the hero was taller than the screen. The bottom of the invoice and the CTA were cut off with no space below. In landscape it now switches to text on the left and the invoice on the right, and the type and invoice scale with the screen height. Checked at 740×360, 844×390, 932×430, 1024×600, 1280×720 and 1366×768. Tall screens keep the centered layout.
- **PDF tile:** The tile promised "PDF s tvým logem" but showed only a file name. It now shows an invoice preview with a sample company logo (*Tvoje firma*), the item, the amount due and the QR code, with the PDF file below.
- **Invoice numbers:** Two formats were mixed (`20260142` and `2026-0141`). All numbers now use the 8-digit format.
- **Payment story:** The hero ends with invoice 20260142 marked as paid, but the status tile showed the same invoice as waiting. 20260142 is now *Uhrazená*, and a newer invoice, 20260143, is the one waiting.
- **Client picker:** The menu floated on its own. It now has an "Odběratel" field with "Ate" typed in, and only clients matching "Ate" appear, with the match in bold.
- **IČO tile:** "Zbytek doplníme" showed nothing being filled in. It now shows the filled-in company name and address with *Doplněno z ARES* (Slovak: *z registra*), and the field is no longer drawn as focused.
- **Export tile:** Two badges sat in empty space. It now shows a preview of the exported table (number, client, amount) using the same three invoices as the status tile.
- **Copy:** In the PDF tile, "Klientovi **ho** pošleš" grammatically referred to the preview. It now reads "Fakturu mu pošleš e-mailem přímo z aplikace."

## Round 3: illustrations instead of colored UI chips

- **Problem (graphic designer):** The tiles were built from colored pills, glowing focus rings and tinted boxes. Copies of UI elements in five colors read as a generated template ("AI slop"), not as a brand.
- **Fix:** Every tile now has a drawn illustration from one system (`work/landing/illustrations.js`):
  - Deep Ink line at 1.5 px with rounded ends, white paper, Warm Paper, and a flat offset shadow without blur (a printed-paper feel).
  - Načas Blue only for the outcome of an action: scan, fill-in, export, the pay button.
  - Status colors only as a small dot or tick, never as a filled area.
  - Text inside the SVGs is real text in the site fonts, so it stays sharp and the language versions stay accurate.
- **Scenes:** invoice → phone with a prefilled payment; a due-date line with *Dnes* (overdue before it, waiting after it); an index-card client file; a two-page invoice with the supplier logo and a folded corner; eight IČO boxes like an official form → a business card from the register; table → .csv and .xlsx files; an envelope sealed with the brand clock face.
- The free-tool icons lost their blue squares and are plain line icons now.
- Size: the home page is 86.6 KB of the 90 KB budget. The QR glyph is shared through `<use>`.
