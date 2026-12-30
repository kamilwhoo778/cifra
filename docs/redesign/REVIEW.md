# Review of `docs/redesign/SPEC.md`

Reviewer: independent pass, report only. No app code, SPEC.md or commits were touched.
Checked against: `main` at `def80c0`, the code the spec cites, `DESIGN.md`, `shots/*.png`, `shots/inventory.json`, Apple HIG (macOS / iOS), and the `web-animation-design` and `bencium-innovative-ux-designer` skills.

Verdict: the direction is right and the button inventory is useful. The spec is **not ready to build**. Several facts about the current app are wrong, the plan is far too big for one PR, and a few proposals would quietly change copy, invoice numbers or what "synced" means.

---

## 1. Wrong premises and claims the code or shots do not back

| # | Spec says | What is true | Evidence |
|---|---|---|---|
| P1 | "88 px / 58 px display headings" in the app; "the big 88 px in-page headline goes away" | The 88 / 58.5 px `h1` in `inventory.json` is the hidden error heading **"Niečo nefunguje?"** on every screen. The inventory script took the first `h1` in the DOM, not the visible one. The real page title "Prehľad" is about 40 px. | `inventory.json` (`h1` = "Niečo nefunguje?" on all 28 app shots); `desktop-04-dashboard.png` |
| P2 | "`html.ios` already exists for the IPA build" | Nothing in the repo sets it. `work/desk.js:3` only reads it. If the IPA wrapper sets it, that is outside this repo and unverified. | grep for `classList.add('ios'` in `work/`, `scripts/`: none |
| P3 | Step 1 adds `viewport-fit=cover` | Already there, with `interactive-widget=resizes-content` and `apple-mobile-web-app-capable`. | `work/cifra-premium-rebuild.html` viewport meta |
| P4 | "add ⌘Z on Mac" for undo; search "Ctrl K" needs ⌘K | Both already work on Mac: `metaKey || ctrlKey` for Z (`work/app-flow.js:45`) and K (`work/app-ux.js:234`). Only the label `"Hľadať (Ctrl+K)"` (`app-ux.js:247`) is Windows-worded, and changing it is a **copy change**. | code |
| P5 | Numbers are "proportional" | Metrics and table cells already use `tabular-nums`. | `work/app-surfaces.css:2` |
| P6 | Translucent Mac sidebar and sheets are "already allowed by `DESIGN.md` exception" | The exception covers **only sticky navigation and the mobile menu**. Glass panels elsewhere are on the forbidden list. A Mac glass sidebar needs a new, explicit exception. | `DESIGN.md` "Pohyb a interakcia" exception; "Zakázané vzory" |
| P7 | (silent) | `DESIGN.md` says the sidebar is Deep Ink `#172033`, but the app shows a light sidebar. The house rulebook has already drifted. The spec should name this before it "updates DESIGN.md in the same PR". | `DESIGN.md` "Povrchy"; `desktop-04-dashboard.png` |
| P8 | Profil avatar is a "duplicate of the account row" → Remove | It opens the profile menu, and `work/app-pro.js:40` injects preferences into it (`injectPrefs`). Removing it drops those prefs unless they move first. | `app-pro.js:40`, `cifra-core.js:900-901` |
| P9 | Animation inventory is "complete" | It misses three JS animations: the editor preview change-highlight and total bump (`work/app-flow.js:261-274`: 320 ms shift, 520 ms blue flash, 350 ms total nudge), the Doklady slide `motion()` 280 ms (`work/desk.js:57`, used in `desk.js:76,112`, `desk-events.js:83`), and the `view-enter` class (`cifra-core.js:29`). The step 8 test "running animations equal A-IDs only" would fail or force the removal of the preview highlight, which has a real purpose (it shows what changed on the invoice). | code |
| P10 | Faktúry segments "Všetky / Neuhradené / Po splatnosti / Uhradené" | The third segment reads **"Meškajú"**. "Po splatnosti" is the status chip. A builder following the spec could "fix" the label. | `phone-05-invoices.png` |
| P11 | Paid toggle "has no visible feedback beyond the chip colour" | `refreshPaymentView` (`work/overview.js`) deliberately keeps the paid row under the pointer by scroll compensation. That is feedback design on purpose, and A8 (FLIP the row to a new sort position) works against it. | `overview.js` `refreshPaymentView` |
| P12 | The paid status is written when tapped | The undo toast commits on timeout (6 s) or on leaving (`work/app-flow.js` `undoToast`, `onCommit`). A8/A9 animate an **optimistic** state. The spec must say so and must not show "synced" for it (see A13). | `app-flow.js:14-40` |
| P13 | 14 CSS layers merged | True, but the first eight are **pruned** by `work/css-prune.js` against classes found in the HTML, `cifra-core.js`, finance and `app-polish.js` only (`work/build.js:26-27`). Rules added to a pruned layer (step 3 edits `nacas-identity.css`) for classes that only appear in `app-ux.js`, `app-flow.js` or `desk.js` (e.g. `mac`, `phone`) are silently dropped. `native.css` must be appended after the prune, and no step may add new-class rules to the first eight files. | `work/build.js:24-27` |

---

## 2. Where the target is not native

### macOS

| Spec | Problem | Native fix |
|---|---|---|
| Sidebar selection "accent at 15–20 %" | Mac source lists show an **accent fill with white text** while the list has focus, and a neutral grey fill when it does not. A pale blue tint is a web look. | Focused: accent fill, white label and icon. Unfocused: grey. |
| Sheets "slide from under the toolbar" | That is the pre-macOS 11 sheet. Since Big Sur, sheets appear as a centred card over the window (fade and slight scale), with a dimmed window behind. | Centred sheet, ~200 ms fade + scale from 0.98, no slide. |
| Faktúry as a table, "double-click / Return opens" | Double-click to open is Finder logic. For records like invoices, Mail / Notes / Reminders use **list + detail**: single click selects and shows the detail on the right. Double-click is also invisible to web users. `DESIGN.md` says a whole row may be a target only if it is clearly clickable. | Three-column split view on wide windows (sidebar, invoice list, detail). Below ~1200 px, single click opens the detail. Keep double-click as an extra. |
| ⌘N, ⌘1–4, ⌘F | Nacas runs in a browser tab: there is no web manifest, so no standalone window. Chrome and Safari do not let a page take over ⌘N (and ⌘T, ⌘W). ⌘1–9 switch browser tabs. ⌘F should stay the browser's find. | Keep ⌘K (works today), ⌘S and ⌘Return inside a sheet, Escape. For "new invoice", keep or add a plain-key shortcut outside text fields (`app-ux.js:235` already handles keys without modifiers) and show it in the menu. |
| No window-width plan between 600 and 960 px, and nothing for iPad | A Mac window can be narrow. An iPad is neither ≤ 600 px nor `pointer: fine`. | Define three layouts: narrow (collapsed sidebar, toolbar toggle button), regular, and wide (three columns). iPad gets the touch sizes. |
| No sidebar toggle | Every Mac split view has a toolbar button to hide the sidebar. | Add it (icon from the existing set). Needed for the narrow layout. |
| Detection by "Pointer + width + UA-CH" | iPadOS Safari sends a **Macintosh** user agent by default, so an iPad would get `html.mac` with 22–28 px targets under a finger. Safari and Firefox do not support UA-CH. | `html.mac` only when `(pointer: fine) and (hover: hover)`, `navigator.maxTouchPoints === 0` and a Mac platform hint. Otherwise touch sizes. |
| Body text 13 pt, controls 22 px | Native, but it breaks `DESIGN.md` (16 px body, labels ≥ 14 px). Long Czech strings ("Uhrazeno tento měsíc", "Výsledky podnikania") in 28 px rows will truncate. | Owner decides (see Must-fix 9). If 13 px is chosen, test truncation in **both** SK and CZ. |

### iOS

| Spec | Problem | Native fix |
|---|---|---|
| Target generation not named | Today is December 2026. Current iOS and macOS use Liquid Glass: floating tab bar, glass toolbar buttons, round icon buttons (✕ / ✓) in sheet bars. The spec's 49 pt flat translucent tab bar and text "Zrušiť / Uložiť" bar match iOS 17–18. Both are valid; mixing them is not. | Name the target (pre-Glass or Glass) in §2. `DESIGN.md` already uses Liquid Glass for nav and mobile menu, so Glass is the consistent choice. |
| Sheet nav bar "Uložiť" trailing | The current label is **"Uložiť faktúru"**. Shortening it breaks the spec's own copy freeze. | Keep "Uložiť faktúru" (fits as a bold text button), or get the owner's approval for a new string. |
| Back "‹ Faktúry" replaces "← Faktúry" | Fine if the text comes from the existing string (`t("back")`). Showing the previous page title instead is a new string source. | Reuse the existing label. |
| A6 large title "scale 1 → .5" | iOS does not scale the large title. It scrolls away with the content and the small inline title fades in when it is gone. | Large title scrolls normally; inline title opacity 0 → 1 over the last ~10 px; bar material appears at the same point. |
| A1 press "scale .97" on iOS | Native iOS buttons dim (highlight) on press; they do not shrink. Scale is a web habit. | Opacity / tint highlight on touch-down, back on release. |
| Tab bar + nav bar in mobile Safari | In a Safari tab (not the IPA, not home-screen), Safari's own bottom bar sits under the app's tab bar. Two stacked bars look worse than today. | Full native shell in the IPA and home-screen mode (`display-mode: standalone` / `navigator.standalone`). In a Safari tab, keep the bars but skip the material and test with Safari's compact bar. |
| Leading swipe on rows | In a Safari tab, a swipe from the left edge is Safari's back gesture. Horizontal row swipes also fight vertical scroll unless `touch-action` is set with care. | Start the swipe at 20 px or more from the edge, set `touch-action: pan-y` on rows, keep the visible ✓ button (the spec does). |
| `-apple-system-body` for Dynamic Type | Works only in Safari / WKWebView and changes every size at once. It can break the invoice editor layout. | Do it as its own later PR with screenshots at the largest text size. |

---

## 3. Buttons and animations

### No real purpose (cut or simplify)

- **A8 is four motions for one tap**: chip colour, check stroke draw, FLIP row move, toast. Marking paid is the most frequent action. `web-animation-design` says high-frequency actions get short or no motion. Keep the chip colour change and the toast. Drop the stroke draw. Do **not** move the row while the toast can still undo it (P11): a moved row makes "Späť" and the next tap land on the wrong invoice.
- **A13 spinner "max 3 s, then a static check"**: a check after a timer, not after the server answers, is a false success. See Must-fix 4.
- **Doklady "+" black button**: agreed, it should be blue. But two blue primaries on one Mac window (toolbar `+` and an in-page "+") break the spec's own "one default button" rule. Pick one.
- **"Financie →" on Mac** kept as a footer link while Financie is one click away in the sidebar: it is the same duplicate the spec removes on iOS. Remove it on both, or keep it on both.

### Missing

- **A visible sync / offline state** (not just animation A13). The app has an outbox in `localStorage` (`cifra-core.js:52-78`). Users need one fixed place that says "offline, N changes waiting" and "saved to server". The spec gives the animation but no place and no copy.
- **Preview change-highlight** (`app-flow.js:261-274`) must be listed and kept (shorter, ≤ 300 ms). It is the clearest purposeful motion in the app.
- **Mac sidebar toggle** and a **Mac focus ring** for keyboard use (accent ring, offset), since the spec adds keyboard flows.
- **Delete paths**: the spec adds Delete key, context menu and swipe. Each must reach the same existing confirm. The plan tests only the Delete key.
- **iOS pull to refresh** on lists is optional, but it gives a native way to force sync. If added, it must report the real result.

---

## 4. Engagement

Nothing in §5 is manipulative. No streaks, no fake urgency, no badges for non-money events. Good. The problems are practical.

| Item | Problem |
|---|---|
| "Duplikovať poslednú", "Na spracovanie" row, payment-match row, month summary, permission prompt | All need **new copy**, but the hard constraints freeze copy and §6 says new copy is out of scope. §5 lists them as "Add" with no build step. Move them to a separate, owner-approved round. |
| "Prefill due date from client history" | Changes legal invoice content (due date) without the user typing it. Allowed only if shown as a visible, editable default, and with a test that saved invoices match what the form showed. |
| Payment match "one-tap confirm" | A wrong match marks the wrong invoice paid. Show amount, VS and invoice number side by side, block one-tap when amounts differ, keep the undo. |
| "Poslať upomienku" from the overdue row | Sends an e-mail to the client. Must keep the existing reminder preflight, not only the opt-in. |
| Measures (time to save, paid within 3 days, weekly active owners) | There is no analytics in the app. Collecting these is new tracking and needs a consent decision under GDPR. "Weekly active owners" is a vanity number for an invoicing tool. "Days from issue to paid" is the honest one, and it can be computed from the user's own data and shown **to the user**. |

---

## 5. Build-plan risks

1. **One PR, one worker, eleven steps** is not reviewable. It touches the shell, tables, sheets, gestures, motion and docs, on three platform variants, in two languages. A regression in invoice saving would hide in a diff of thousands of lines.
2. **Guards come last** (step 9). The copy freeze and invoice byte checks must exist **before** the first visual change, or nothing proves step 3 did not change a string.
3. **Invoice numbers**: `nextNumber()` (`cifra-core.js`) builds the next number from `state.invoices` in the browser. A sheet that opens from any screen (toolbar `+`, shortcut) before invoices load, or a Mac table that pages or filters the loaded list, can produce a duplicate number. No step tests this.
4. **Totals, VAT and legal text on screen**: the system font stack set on `html.mac` / `html.ios` will cascade into the in-app paper preview unless the preview sets its own font. The PDF uses `assets/vendor/pdf-fonts.js`, so preview and PDF would stop matching. Step 9 checks `invoice-doc.js` bytes, not the rendered preview.
5. **Moving buttons into the toolbar or sheet bar with JS** (steps 3 and 6): a Save button moved out of `#invoiceForm` loses its form link unless it gets a `form` attribute. Handlers bound by `onclick` on render (`bindInvoiceRows`, `cifra-core.js:1051`) are lost when nodes are re-rendered into a new slot.
6. **Removing the `animation:none!important` blanket** (`app-polish.css:153`) re-enables `rise-in` (380–560 ms) on sidebar, metrics and panels from the inline style in `cifra-premium-rebuild.html`. Delete those rules first, in the same commit.
7. **2FA**: moving "Vzhľad a zabezpečenie" into Nastavenia touches the route to TOTP enrolment and verify (`work/desk-account.js:4-18`). No test covers that the 2FA screens stay reachable and work.
8. **Sync and offline**: the new sheet's open/close and the swipe-to-pay paths must still go through the outbox and the deferred undo commit. No step tests an offline save from the new sheet, or a paid swipe followed by leaving the page.
9. **"No visible change on Windows"** is claimed but not tested. Without a pixel diff of today's shots at Windows UA, a shared-token change can leak.
10. **Copy-freeze test by "string literal hash"** will break on any refactor and miss strings built from `tx()`, `S()`, `financeText()`, `aria-label` and `title`. Test the extracted SK/CZ pairs instead, as a sorted set, so moving a string passes and changing one fails.
11. **Tooling**: step 7 needs touch drag on WebKit; the shots were taken in Chrome only. `npm run test:ui` calls `python3`, which is often missing on Windows.

---

## 6. Must-fix before the build

1. **Split the plan into small PRs**, in this order: (0) guard tests only; (1) platform detection + tokens, no visible change; (2) Mac sidebar + toolbar; (3) Mac list/detail + context menu; (4) iOS shell; (5) sheets; (6) swipe; (7) motion. Each PR updates `DESIGN.md` for its own rules.
2. **Write the guard tests first** (PR 0): SK/CZ string-pair freeze; `invoice-doc.js` and `pdf-fonts.js` byte-identical; fixture invoice totals, VAT lines, QR payload and PDF text unchanged; `nextNumber()` gives the right number when the editor opens from a cold start; 2FA screens reachable; offline save lands in the outbox; undo commits exactly once (toast, ⌘Z, leaving).
3. **Fix the wrong facts** P1–P13 in SPEC.md, above all P1 (no 88 px headline), P2 (who sets `html.ios`), P6 (glass is not yet allowed), P8 (profile menu holds prefs), P9 (missing animations) and P10 ("Meškajú").
4. **A13: show success only after the server confirms.** On timeout, show "still syncing / offline", never a check. This matches the house rule that the UI never claims a result it has not confirmed.
5. **A8: do not move the paid row while undo is possible.** Keep the existing scroll anchoring in `refreshPaymentView`.
6. **Keep the copy freeze honest**: keep "Uložiť faktúru", keep the existing back label, and either keep "Hľadať (Ctrl+K)" or get the ⌘K label approved. Move every §5 "Add" that needs new text out of this build.
7. **Detection**: no `html.mac` on touch devices, including iPad with a Mac UA. Define the 600–960 px and iPad layouts.
8. **Shortcuts**: drop ⌘N, ⌘1–4 and ⌘F as browser-blocked or browser-owned. Keep ⌘K, Escape, ⌘S / ⌘Return in sheets, and a plain-key "new invoice" outside text fields.
9. **Owner decisions to record before PR 1**: (a) iOS / macOS generation: Liquid Glass or pre-Glass; (b) 13 px Mac body vs the 16 px `DESIGN.md` rule; (c) whether Windows desktops get the Mac-style shell or stay on today's look; (d) full native shell in mobile Safari tabs, or only in the IPA / home-screen mode.
10. **Paper preview font isolation**: the platform font stack must not reach `.invoice-preview` or the public invoice. Add a test on the computed font of the preview.

## 7. Should-fix

1. Replace "double-click opens" with list + detail on wide Mac windows (Mail pattern).
2. Mac sidebar selection: accent fill with white text when focused, grey when not.
3. Mac sheet: centred card, fade + slight scale, no slide.
4. A6: no title scaling; the large title scrolls away and the inline title fades in.
5. A1: dim on touch instead of scale on iOS.
6. Keep and list the preview change-highlight (≤ 300 ms) and the Doklady `motion()`, or remove `motion()` on purpose.
7. Add a fixed sync/offline status place on both platforms (copy to be approved).
8. Add the Mac sidebar toggle and an accent focus ring.
9. Test every delete path (Delete key, context menu, swipe) against the existing confirm.
10. Swipe rows: `touch-action: pan-y` and an edge dead zone so Safari back still works.
11. Screenshots in **both** SK and CZ, dark mode, and at Windows UA, before and after each PR.
12. Fix the inventory script to read the visible `h1` and rerun it, so later reviews start from true numbers.
13. Replace "weekly active owners" with "days from issue to paid", shown to the user, and decide on consent before any tracking.
14. Note the `DESIGN.md` sidebar-colour drift (P7) and fix the rulebook first.
15. Put Dynamic Type in its own later PR.

---

Not checked: real iPhone / Safari and Mac Safari rendering, the IPA wrapper, dark-mode screens, the server side of sync and 2FA. Claims about current Apple HIG are from the published guidelines, not from a device test.
