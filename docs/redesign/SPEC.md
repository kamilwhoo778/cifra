# Načas: native macOS / iOS redesign spec

Status: revision 3 (owner decisions D1–D6 recorded, in-app screen coverage added in PR 2); revision 2 followed the independent review in `docs/redesign/REVIEW.md` (answers in §8). Research and spec; PR 1 of the plan in §6 adds guard tests only.
Audited build: `main` at `def80c0` ("Redesign the Načas Czech and Slovak landing pages (#7)"), built locally with `npm run build` into `dist/`, served on 127.0.0.1 with the repo's own demo fixture (`scripts/ui/fixture.js`, fictitious data, Supabase and network mocked). No live deployment, account or real invoice was touched.

Owner's brief: *"Both need to look and feel like native macOS apps, and like native iOS apps on phones. Every animation and every button needs a clear purpose and logic behind it, and the design should keep users hooked on the app."*

Hard constraints for whoever builds this:

- All Czech and Slovak copy stays word-for-word. This includes button labels, status names, toasts and help text. A label may move, but not change.
- Legal invoice content stays unchanged: `work/invoice-doc.js`, the invoice document markup, PDF output (`assets/vendor/pdf-fonts.js`), QR Platba / PAY by square, VAT lines, numbering.
- Safety semantics stay: undo window on "paid", confirmation before delete, preflight on reminders, explicit opt-in for server rules (see `NASADENIE-1.1.md`).
- `DESIGN.md` remains the house rulebook. Where this spec changes a rule (font stack, tab bar style, button heights), it says so, and `DESIGN.md` must be updated in the same PR.

---

## 0. How this was captured

| What | Where |
|---|---|
| Screenshot + inventory script | `E:\nacas-tools\shots.js` (outside the repo; Playwright-core + installed Chrome, one headless pass) |
| Screenshots | `E:\nacas\docs\redesign\shots\desktop-*.png` (1440×900) and `phone-*.png` (390×844 @2x, touch, mobile) |
| Raw button / font / animation dump per screen | `E:\nacas\docs\redesign\shots\inventory.json` |
| Page errors during the run | none on either width |

Note: screenshots `desktop-09…12` were retaken from a fresh load so the invoice dialog does not cover them.

---

## 1. Current state, screen by screen

Overall: the app is clean, consistent with its own `DESIGN.md`, and already respects `prefers-reduced-motion` in most places. It reads as a **good responsive web app**, not as a Mac or iPhone app. The main reasons:

1. **Type.** Inter + Figtree everywhere (`tokens.css` `--font-body`, `--font-display`). Native apps use the system face (SF Pro / SF Pro Display / SF Mono). Inter is close, but the ~40 px in-page page titles ("Prehľad"), Figtree titles and 16 px body on desktop are web sizes. (Revision 1 said "88 px"; that was the hidden error heading "Niečo nefunguje?", see review P1.) Amounts already use `tabular-nums` (`work/app-surfaces.css:2`). macOS body text is 13 pt, headlines 13–15 pt semibold, window titles 13 pt; iOS large title is 34 pt bold, body 17 pt.
2. **Window chrome.** Desktop has a web top bar (search pill with "Ctrl K", bell, avatar) above a big in-page `h1` and a blue primary button. A Mac app has a unified toolbar: title + actions in one 52 px bar, search field at the trailing edge, no avatar.
3. **Sidebar.** Two different item styles stacked in one sidebar (`data-nav` 191×38, indented, and `data-nc=go:*` 211×40, flush, smaller font), and three entries duplicated with the Doklady hub (Schránka, Bankové pohyby, Cenník a sklad). A Mac source list has one row style (28 px rows, 13 pt, SF Symbols-style 16 px icons) and section headers.
4. **Cards everywhere on phone.** Phone screens are white rounded cards on grey with web-style shortcut tiles (Doklady / Schránka / Bankové pohyby / Štatistiky) on top of the dashboard, which repeat the tab bar and the "Viac" menu. iOS uses inset grouped lists, a large title that collapses into the nav bar, and one place per destination.
5. **Sheets and menus are web overlays.** "Viac" opens a floating card above the tab bar (`phone-15-more-tab.png`), not an iOS sheet or a tab. The invoice editor on phone is a full-height dialog with "Zrušiť" / "Uložiť faktúru" as large buttons at the bottom, instead of a sheet with "Zrušiť" leading and "Uložiť" trailing in the nav bar.
6. **Target sizes on phone below 44 pt:** invoice filter segments 36 px high (`phone-05-invoices.png`), dashboard quick-pay check 32×32 on desktop rows, invoice-number link 80×26, "Zobraziť všetky" 32 px, "Pridať položku" 32 px.
7. **One off-brand control:** the Doklady "+" is a black square button (`desktop-13-doklady.png`) while every other primary action is blue.
8. **Naming drift for one place:** tab "Financie", hub row "Výsledky podnikania", phone tile "Štatistiky" all lead to money overviews. This is a structure issue, not a copy issue; the fix is to pick one destination per label (labels unchanged), see §3.

| # | Screen | Desktop shot | Phone shot | What feels non-native |
|---|---|---|---|---|
| 1 | Landing `/sk/` | `shots/desktop-01-landing.png` | `shots/phone-01-landing.png` | Out of scope for the native look (marketing site). Keep as is; only share tokens. |
| 2 | Login `/app?guest` | `shots/desktop-02-login.png` | `shots/phone-02-login.png` | Centered web card on warm paper. 46 px fields. On Mac: a 480 px window-style sheet with system fields (22 px controls). On iOS: inset grouped form, large title "Vitaj späť", keyboard-aware. SK/CZ segmented control fine. |
| 3 | Empty state `/app?case=empty` | `shots/desktop-03-empty.png` | `shots/phone-03-empty.png` | Good single CTA ("Doplniť údaje firmy"). Needs native empty-state layout (centered symbol, title, one button). |
| 4 | Prehľad (dashboard) | `shots/desktop-04-dashboard.png`, `-full.png` | `shots/phone-04-dashboard.png` | Web h1 + blue button row; three metric cards are clickable but look like static cards; chart card heavy. Phone: four shortcut tiles duplicate navigation. |
| 5 | Faktúry (list) | `shots/desktop-05-invoices.png` | `shots/phone-05-invoices.png` | Phone list is close to iOS already (two-line rows, status chip). Non-native: "Doklady" tile above the list, search + export + filter in a card, segments 36 px, quick-pay square button instead of a swipe action. Desktop: should be a Mac table with sortable headers and a toolbar search. |
| 6 | Faktúra detail | `shots/desktop-06-invoice-detail.png` | `shots/phone-06-invoice-detail.png` | Four equal-weight buttons in a row (blue + three outlined). Mac: toolbar items with the primary action as the default button. iOS: nav bar with back "Faktúry", trailing share/more, primary action as a bottom toolbar button. |
| 7 | Paid toggle + undo | `shots/desktop-07-paid-toggle.png` | `shots/phone-07-paid-toggle.png` | Undo toast works and is well placed above the tab bar. The paid row stays under the pointer on purpose (`refreshPaymentView` in `work/overview.js` compensates the scroll). Measured in PR 2: marking paid writes `status` + `paid_on` to the server at once; "Späť" / Ctrl+Z writes the old state back; the toast timeout and leaving add no write. Keep all of it. |
| 8 | Nová faktúra (editor) | `shots/desktop-08-new-invoice.png` | `shots/phone-08-new-invoice.png` | Desktop: side-by-side form and paper preview is good (keep). Phone: should be an iOS sheet (`.large` detent) with nav-bar Cancel/Save; "Celkom" sum as a sticky footer is good (keep). Native `<select>` / date controls are fine and already native. |
| 9 | Klienti | `shots/desktop-09-clients.png` | `shots/phone-09-clients.png` | Per-row pencil + trash icons always visible (36×38). Mac: select + detail to edit, Delete key and context menu to remove (same confirm). iOS: tap row to edit, swipe to delete. |
| 10 | Položky | `shots/desktop-10-items.png` | `shots/phone-10-items.png` | Same as Klienti. |
| 11 | Financie | `shots/desktop-11-reports.png` | `shots/phone-11-reports.png` | Text buttons "Upraviť" / "Odstrániť" on each row; same fix as Klienti. |
| 12 | Nastavenia | `shots/desktop-12-settings.png` | `shots/phone-12-settings.png` | Web form, two-column, 40 px fields, segmented tabs "Firma / Logo / Šablóna". Mac: Settings window style (toolbar tabs with icons, label-left form, 22 px controls). iOS: grouped list with drill-down rows; "Vzhľad a zabezpečenie" tile on top should be a row in that list. |
| 13 | Doklady hub | `shots/desktop-13-doklady.png` | `shots/phone-13-doklady.png` | Closest to native already: grouped lists with chevrons and counts. Fix: black "+" button, the custom back square, and on Mac it should be the sidebar itself (sections), not a second page that repeats the sidebar. |
| 14 | Verejná faktúra `/faktura/…` | `shots/desktop-14-public-invoice.png` | `shots/phone-14-public-invoice.png` | Customer-facing. Keep invoice content as is; only the surrounding bar (download button) gets native styling. |
| 15 | "Viac" menu (phone) | – | `shots/phone-15-more-tab.png` | Floating card anchored over content. iOS: "Viac" should be a real tab with a grouped list (like the iOS "More" tab). |

---

## 2. Target

Same product, same brand blue `#3157D5`, same Slovak/Czech copy. The look changes from "web app" to "platform app" by following Apple's Human Interface Guidelines for layout, type and controls. Platform is detected once, at boot, by one small detector (PR 3):

- `html.ios`: `work/desk.js:3` reads it, but **nothing in this repo sets it** (review P2). The IPA wrapper may set it; that is unverified. The detector sets it for iPhone and iPad (touch + Apple platform, including iPadOS Safari that sends a Macintosh user agent: `navigator.maxTouchPoints > 1`).
- `html.mac`: only when `(pointer: fine) and (hover: hover)`, `navigator.maxTouchPoints === 0` and a Mac platform hint (`navigator.userAgentData?.platform` or `navigator.platform` / UA "Macintosh"). UA-CH is missing in Safari and Firefox, so the UA string is the fallback.
- `html.standalone`: `display-mode: standalone` or `navigator.standalone` (home-screen app or IPA). The full iOS shell (material bars, sheets with swipe) needs this; in a Safari tab the bars stay solid (review §2 iOS, decision D4).
- Windows, Linux, Android get none of these and keep today's look (decision D3, recommended default). A screenshot baseline at a Windows UA proves it (PR 2, checked in PR 3).

Layouts by width, on any platform class: **narrow** < 768 px (phone layout, or on Mac a collapsed sidebar with a toolbar toggle), **regular** 768–1199 px (sidebar + content), **wide** ≥ 1200 px (on Mac: sidebar + invoice list + detail). iPad gets `html.ios` touch sizes with the regular / wide layouts.

**Built in PR 3 (implementation note).** The detector uses its own classes `native-mac`, `native-ios` and `native-standalone` instead of setting `html.ios`. `html.ios` already changes behaviour in `work/desk.js` (the phone bridge, and a hidden top bar in Doklady), so setting it in Safari would change behaviour, which the owner ruled out. The detector is an inline `<script>` that `work/build.js` puts in the `<head>` of `app.html`, because the build removes template scripts. `work/native.css` is appended after the CSS prune.


### 2.1 Shared foundation (both platforms)

| Token | Now | Target |
|---|---|---|
| UI font | Inter / Figtree | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, "Segoe UI Variable", sans-serif` (Inter stays the fallback on Windows; Figtree stays only in the logo/brand and landing) |
| Numbers | `tabular-nums` on metrics and table cells (`work/app-surfaces.css:2`) | keep; extend to dates and invoice numbers where missing |
| Invoice paper | inherits the page font | the in-app paper preview and the public invoice keep today's font even after the platform font lands (isolation and test in PR 3), so preview and PDF (`assets/vendor/pdf-fonts.js`) keep matching |
| Accent | `#3157D5` | unchanged; used as the app's tint colour (selection, primary button, links) |
| Status colours | green / orange / red chips | keep; map to system-like green `#28A745`-range, orange, red already in tokens; check 4.5:1 text contrast |
| Materials | flat colours | sidebar (Mac) and tab bar / nav bar (iOS) use translucent material with `backdrop-filter` and `prefers-reduced-transparency` fallback to solid. The `DESIGN.md` exception covers only sticky navigation and the mobile menu, which fits the iOS tab bar and nav bar. A glass Mac sidebar is **not** allowed today: it needs a new, explicit `DESIGN.md` exception approved by the owner (decision D5). Until then the Mac sidebar is a solid surface. |
| Dark mode | `data-nc-theme=dark` exists | follow `prefers-color-scheme` by default, keep the manual switch in "Vzhľad a zabezpečenie" |
| Icons | inline line icons (`work/desk.js` `svg` map) | keep the existing set; normalise stroke to 1.5 at 16 px (Mac) / 1.85 at 22 px (iOS). No new icon artwork. |

### 2.2 macOS (`html.mac`)

Target generation: **macOS 26 / Liquid Glass** (decision D1, recommended because `DESIGN.md` already uses Liquid Glass for navigation). Nacas runs in a browser tab: there is no web manifest, so no standalone window, and the browser owns many shortcuts.

- **Window layout:** split view. Sidebar 220–240 px, full height, solid surface until D5 allows glass. A toolbar **sidebar toggle** button (existing icon set) hides it; narrow windows start collapsed. Content area with a **unified toolbar** 52 px high: leading = page title (the current page `h1` text, ~40 px today, moved, not reworded), trailing = actions, then the search field.
- **Sidebar (source list):** one row style: 28 px high, 16 px icon, 6 px radius. Selection: **accent fill with white label and icon while the sidebar has focus, neutral grey fill when it does not** (review §2). Section headers semibold secondary colour. Row font size follows decision D2 (13 px native vs 16 px `DESIGN.md`); either way, both SK and CZ labels must fit without truncation ("Výsledky podnikania", "Uhrazeno tento měsíc"). Sections:
  - (no header) Prehľad, Faktúry, Klienti, Položky
  - **Doklady** section: Doklady, Schránka, Bankové pohyby, Cenník a sklad, Výsledky podnikania
  - **Financie** + Nastavenia at the bottom group. "Vzhľad a zabezpečenie" stays a separate entry until PR 4 proves the 2FA enrolment and verify screens (`work/desk-account.js` `guard`, `mfa`) stay reachable from its new place under Nastavenia (browser guard from PR 2).
  - Footer: account row (avatar + Štúdio Sever) with logout in its menu; "Centrum pomoci" as a `?` toolbar button.
- **Toolbar search** replaces the top-bar search pill. ⌘K and Ctrl+K already both work (`work/app-ux.js:234`). The label "Hľadať (Ctrl+K)" (`app-ux.js:247`) is copy and **stays** unless the owner approves a Mac-worded label.
- **Profile menu:** the avatar opens the profile menu, and `work/app-pro.js:40` (`injectPrefs`) puts preferences in it (review P8). It is **kept**, moved to the account row only together with those preferences.
- **Controls:** primary action = default button (accent fill), max one per window, so the Doklady in-page "+" becomes a toolbar item, not a second blue button. Secondary = bordered. Destructive = in menus, red text. Visual size 28 px with pointer, but the 44 px rule of `DESIGN.md` stays for touch and for `html` without `.mac`. Changing `DESIGN.md` here waits for decision D2.
- **Focus:** visible accent focus ring with 2 px offset on every control, since keyboard flows are added.
- **Invoices, list + detail (Mail pattern):** on wide windows a three-column split (sidebar, invoice list, detail): single click selects and shows the detail on the right. Below 1200 px a single click opens the detail. Double-click and Return also open, as extras. Right-click context menu holds the existing row actions (Upraviť / Duplikovať / Stiahnuť PDF / Označiť ako uhradenú / Odstrániť). Hover-only row actions (`app-pro.css:24`) are replaced by selection + context menu + toolbar. Klienti, Položky, Financie use the same list rules. Paging or filtering the list must not feed `nextNumber()` a partial list (§6, risk R3).
- **Sheets:** editors (Nová faktúra, client, item, odvody) open as a **centred sheet card** over the dimmed window (fade + scale from 0.98, no slide), keeping the paper preview side-by-side for invoices. Escape = Zrušiť, ⌘S and ⌘Return = save. Save buttons moved into a sheet bar keep their form link (`form="invoiceForm"`).
- **Keyboard:** ⌘K search (works today), ⌘Z / Ctrl+Z undo of the paid toggle while the toast is visible (works today, `work/app-flow.js:45`), Escape closes, ⌘S / ⌘Return inside a sheet, Delete on a selected row (with the existing confirm), and a plain-key "new invoice" shortcut outside text fields (`app-ux.js:235` already handles plain keys), shown in the menu. **Not used:** ⌘N, ⌘T, ⌘W (browser-reserved), ⌘1–9 (browser tabs), ⌘F (browser find).

### 2.3 iOS (`html.ios`)

Target generation: **iOS 26 / Liquid Glass** (decision D1, same reason as Mac): floating glass tab bar, round glass icon buttons in sheet bars where an icon exists, text buttons where the copy is text.

- **Safari tab vs app:** the full shell below (glass bars, sheets with swipe-down, row swipes) applies in the IPA and home-screen mode (`html.standalone`). In a Safari tab, Safari's own bottom bar sits under ours, so the bars stay solid and sheets close only by their buttons (decision D4).
- **Navigation:** tab bar, 49 pt + bottom safe area, translucent. Tabs (labels unchanged): Prehľad, Faktúry, Klienti, Financie, Viac. Each tab has its own navigation stack.
- **Large titles:** each tab root shows a 34 pt bold large title. It scrolls away with the content (no scaling); when it has gone, the 17 pt inline title fades in and the bar material appears (see A6).
- **Nav bar:** 44 pt + top safe area (`env(safe-area-inset-top)`). Trailing: one primary icon action (e.g. `+` for Nová faktúra on Prehľad and Faktúry). Leading on pushed screens: chevron + the **existing** back label ("Faktúry", same string as today's "← Faktúry" link), no new string source.
- **Lists:** inset grouped lists (10 pt radius, 16 pt margins, 44 pt min row height, hairline separators inset to the text). The metric cards become one grouped section at the top of Prehľad ("Neuhradené spolu", "Po splatnosti", "Uhradené tento mesiac") with a chevron, since they already filter the list (`data-pro-filter`).
- **Remove the shortcut tiles** on Prehľad, Faktúry ("Doklady") and Nastavenia ("Vzhľad a zabezpečenie"); each destination already lives in a tab or the Viac list.
- **Viac tab:** a full screen grouped list (Doklady, Položky, Schránka, Bankové pohyby, Cenník a sklad, Výsledky podnikania, Nastavenia, Centrum pomoci), not a floating menu.
- **Sheets:** editors open as bottom sheets (`.large` detent), grabber at top, nav bar inside the sheet: "Zrušiť" leading, title centred, **"Uložiť faktúru"** trailing (bold, existing label, not shortened). Keep the sticky "Celkom" sum footer in the invoice sheet. In standalone mode, swipe-down on a dirty sheet asks to discard with the existing discard confirm.
- **Row actions:** swipe leading on an unpaid invoice = "Označiť ako uhradenú" (green), swipe trailing = Viac / Odstrániť. Rows set `touch-action: pan-y`; a swipe must start ≥ 20 px from the screen edge so Safari's back gesture still works. Every delete path (swipe, context menu, Delete key) reaches the same existing confirm. The quick-pay check button stays as a visible 44 pt target (it is the most important action, see §5) and stays the only way in a Safari tab.
- **Targets:** every tappable thing ≥ 44×44 pt hit area (pseudo-element padding where the visual stays smaller). Segmented control 32 pt visual inside a 44 pt row.
- **Safe areas:** `viewport-fit=cover`, padding with `env(safe-area-inset-*)` on nav bar, tab bar, sheets and the undo toast (already done for the toast in `platform.css:229`).
- **Type:** 17 pt body, 15 pt subhead, 13 pt footnote. Dynamic Type (`-apple-system-body`) is a separate, later PR with screenshots at the largest text size, because it resizes everything at once and can break the invoice editor.
- **Press feedback:** buttons dim (opacity / tint highlight) on touch-down and return on release. No scale (A1).
- **Haptics (IPA only, if the wrapper exposes it):** light impact on paid toggle, success notification on invoice saved. Web build: none.

---

## 3. Button inventory

Every distinct button found in the running app (from `inventory.json`), what it does, why it exists, and the decision. "Change" means behaviour and label stay, presentation changes.

| Button (label / aria) | Where | Does | Why it exists | Decision |
|---|---|---|---|---|
| Prehľad / Faktúry / Klienti / Položky (`data-nav`) | sidebar, tab bar | switch section | primary navigation | **Change**: Mac source-list row 28 px; iOS tab (Položky moves to Viac on phone, already so) |
| Doklady, Schránka, Bankové pohyby, Cenník a sklad, Výsledky podnikania (`data-nc=go:*`) | sidebar | open Doklady hub pages | new 1.1 modules | **Change**: same row style as above, under a "Doklady" section header; remove second visual style |
| Vzhľad a zabezpečenie (`data-nc=go:settings`) | sidebar, Nastavenia tile | theme, 2FA | settings | **Change**: move into Nastavenia as a section/row; remove from sidebar and phone tile |
| Financie (`data-nav=reports`) | sidebar, tab bar | odvody + yearly overview | tax/levy tracking | **Keep** (row style change) |
| Nastavenia (`data-nav=settings`) | sidebar, Viac | company profile, logo, template | required for legal invoice data | **Keep** (row style change) |
| Centrum pomoci (`data-help`) | sidebar footer, Viac | open help | support | **Change**: Mac `?` toolbar button; iOS row in Viac |
| Account row (Štúdio Sever) | sidebar footer | shows account | identity | **Change**: Mac account row with context menu; iOS row in Nastavenia |
| Odhlásiť sa (`data-logout`) | sidebar footer | sign out | security | **Change**: into account menu (Mac) / bottom of Nastavenia in red (iOS) |
| Hľadať (Ctrl+K) | top bar | global search | fast find | **Change**: Mac toolbar search field (⌘K and Ctrl+K already work, `app-ux.js:234`; label "Hľadať (Ctrl+K)" stays unless the owner approves a new one); iOS search bar under the large title on list screens |
| Notifikácie (`data-notification`) | top bar | new bank match / reminders | payment feedback | **Keep**, Mac toolbar icon, iOS nav bar on Prehľad only |
| Profil (`data-profile`, avatar) | top bar | opens the profile menu with preferences (`app-pro.js:40` `injectPrefs`) | profile + preferences | **Keep** until the preferences move with it into the account row (Mac) / Nastavenia (iOS); never remove alone |
| Nová faktúra (`#newInvoice`, `data-create=invoice`, client-row "Nová faktúra") | Prehľad, Faktúry, Klienti | open invoice editor | core job | **Change**: Mac toolbar primary (⌘N); iOS nav-bar `+` on Prehľad and Faktúry, keep text button on client detail |
| Metric cards `data-pro-filter=waiting/late/paid` | Prehľad | open Faktúry filtered | jump from number to the invoices behind it | **Change**: make clickability visible (chevron, hover/pressed state); iOS grouped rows |
| Rok `<select>` (2026) | Prehľad chart | change year | yearly view | **Keep** (native popup button / menu) |
| Month bars `data-month=0…11` | Prehľad chart | filter to month, click again = year | drill-down | **Keep**; add visible selected state (already `aria-pressed`) |
| + Zapísať odvody (`data-new-fee`, `data-add-contribution`) | Prehľad, Financie | add levy payment | records real payments | **Keep**; Mac toolbar on Financie, iOS nav `+` on Financie; link on Prehľad stays |
| Financie → (`data-go-finance`) | Prehľad | go to Financie | shortcut | **Remove** on both platforms (Financie is one click away in the sidebar and tab bar); keep on the plain web layout |
| Zobraziť všetky (`#showAll`) | Prehľad | go to Faktúry | shortcut | **Keep**, 44 pt hit area on phone |
| Invoice number link (`data-open-invoice`) | lists | open detail | navigation | **Change**: whole row is the target (iOS tap row; Mac single click selects and shows detail on wide windows, opens it below 1200 px; double-click / Return as extras); number stays text |
| Quick pay check (`data-quick-pay`) | lists | mark paid (undo 6 s) | fastest path to the main "money in" moment | **Keep**, 44 pt hit target; plus iOS leading swipe and Mac context menu |
| Upraviť faktúru / Duplikovať faktúru / Stiahnuť PDF (`data-edit/duplicate/invoice-pdf`) | dashboard rows | row actions | frequent tasks | **Change**: Mac context menu + toolbar when selected; iOS swipe/"Viac" menu; not always-visible icons |
| Exportovať | Faktúry | export list | accountant handoff | **Change**: Mac toolbar menu item; iOS in the "Viac" (⋯) nav menu |
| Filter faktúr (`data-nc=invoiceFilter`) | Faktúry | advanced filter | find old invoices | **Keep**, Mac toolbar filter button; iOS nav bar icon |
| Všetky / Neuhradené / Meškajú / Uhradené (`data-filter`; "Meškajú" is the compact label, "Po splatnosti" the full one and the status chip) | Faktúry | status filter | the four states users care about | **Keep** as segmented control; 44 pt row on phone (now 36 px) |
| Doklady tile | Faktúry, Prehľad (phone) | open hub | discoverability | **Remove** on phone (in Viac); on Mac it is the sidebar section |
| Schránka / Bankové pohyby / Štatistiky tiles | Prehľad (phone) | open pages | discoverability | **Remove** (duplicates Viac); add a single "Na spracovanie" row only when Schránka has items |
| ← Faktúry (`data-back-invoices`) | detail | back | navigation | **Change**: iOS nav-bar back chevron; Mac toolbar back button / sidebar selection |
| Označiť ako uhradenú / neuhradenú (`data-toggle-paid`) | detail | toggle paid | the key status change | **Keep** as the one primary action on unpaid detail; after paid, demote to secondary (already does) |
| Stiahnuť PDF (`data-pdf-detail`) | detail | PDF | send/print | **Change**: Mac toolbar; iOS share/download icon in nav bar |
| Poslať e-mailom (`data-email-detail`) | detail | mail handoff | deliver invoice | **Keep** as a visible secondary on both; this is how money gets requested |
| Viac (detail) | detail | more actions menu | overflow | **Keep** as `⋯` menu (Mac toolbar, iOS nav bar) |
| Späť (undo toast) | toast | undo paid toggle (paid is written at once; Späť writes the old state back; guarded by PR 2) | error recovery | **Keep**; ⌘Z / Ctrl+Z already works (`app-flow.js:45`) |
| Zavrieť (`#closeDialog`) | editor | close | dismiss | **Change**: Mac Escape + no X (sheet has Zrušiť); iOS swipe-down + Zrušiť; keep X only on wide web fallback |
| Náhľad (phone editor) | editor | toggle paper preview | check before saving | **Keep**, as nav-bar secondary or segmented "Formulár / Náhľad" |
| 100 % / Zväčšiť náhľad | editor preview | zoom paper | legibility | **Keep** |
| Pridať položku (`#addLine`) | editor | add line | multi-line invoices | **Keep**; 44 pt on phone; iOS "+ Pridať položku" row at the end of the items section |
| Odstrániť položku N | editor | remove line | correction | **Change**: iOS swipe on line / minus circle in edit mode; Mac trailing button on hover is fine |
| Zrušiť (`#cancelDialog`) | editor | cancel | dismiss | **Change**: Mac sheet bottom-left; iOS nav-bar leading |
| Uložiť faktúru | editor | save | finish task | **Change**: Mac default button bottom-right (⌘S / ⌘Return); iOS nav-bar trailing bold "Uložiť faktúru" (label unchanged, `form="invoiceForm"` kept); keep sticky "Celkom" sum |
| Pridať klienta / Nová položka (`data-create`) | Klienti, Položky | add record | data entry | **Change**: Mac toolbar `+`; iOS nav `+` |
| Faktúry (client row) | Klienti | client's invoices | context | **Keep** on client detail, remove from list row |
| Upraviť X / Odstrániť X (clients, items, contributions) | lists | edit / delete | maintenance | **Change**: row tap (iOS) / selection + detail (Mac) edits; delete via swipe / context menu / Delete key, each reaching the same existing confirm |
| Firma / Logo / Šablóna (`settings-tab-*`) | Nastavenia | sections | settings grouping | **Change**: Mac Settings-style toolbar tabs; iOS grouped list rows that push |
| Načítať z registra | Nastavenia | fetch company by IČO | fewer typos, faster onboarding | **Keep** |
| Uložiť zmeny | Nastavenia | save profile | persist | **Keep**; Mac default button; iOS nav-bar trailing |
| Doklady "+" (black) | Doklady hub | new document of type | create | **Change**: Mac toolbar item (the window's one primary); iOS nav-bar `+`; accent tint, never black |
| Doklady back square | Doklady hub | back | navigation | **Change**: native back (see ← Faktúry) |
| Doplniť údaje firmy (`data-start-invoice`) | empty state | start onboarding | first-run | **Keep**, centred empty-state button |
| SK / CZ (`data-language`) | login | UI language | bilingual product | **Keep** (segmented) |
| Prihlásenie / Registrácia (`data-auth-tab`) | login | switch form | sign in vs sign up | **Keep** (segmented) |
| Zobraziť heslo | login | reveal password | fewer login errors | **Keep**, 44 pt |
| Prihlásiť sa (`#authSubmit`) | login | sign in | – | **Keep** as default button |
| Zabudnuté heslo? | login | reset | recovery | **Keep** |
| Pokračovať s Google | login | OAuth | faster sign-in | **Keep** |
| ← Späť na úvod (`data-back`) | login | to landing | exit | **Keep** on web; hide inside the IPA (no landing there) |
| Stiahnuť PDF (`data-public-pdf`) | public invoice | download | customer copy | **Keep** |
| Landing buttons (Vystaviť faktúru zadarmo, chapters 01–03, Pozastaviť ukážku, Vyskúšať si fakturáciu, Vytvoriť účet zadarmo, Menu) | landing | marketing | acquisition | **Keep** – landing is out of scope |

---

## 4. Animation inventory

Rule for every PR: an animation exists only if the "Purpose" column can say what the user would miss without it. Durations follow the `web-animation-design` defaults (UI ≤ 250 ms, ease-out for enter, ease-in-out for move, no bounce in product UI). High-frequency actions (marking paid, switching sections) get the shortest motion or none.

Shared curves (new tokens in `tokens.css`, PR 2):

- `--ease-out-native: cubic-bezier(.2,.8,.2,1)` (enter)
- `--ease-move-native: cubic-bezier(.32,.72,0,1)` (sheets and pushes, no overshoot)

### 4.1 Current animations (complete, CSS and JS)

| Name / source | Trigger | Duration / easing | Reduced motion | Purpose? | Decision |
|---|---|---|---|---|---|
| `surface-in` (`work/app-surfaces.css:7`) | auth card and `.metric` on load | 550 ms `cubic-bezier(.16,1,.3,1)` | gated by `no-preference` | weak: delays the numbers | **Remove** for metrics; keep a 200 ms fade for the login card only |
| `rise-in`, `stage-in` (inline style in `work/cifra-premium-rebuild.html:22`) | sidebar, metrics, panels on load | 380–560 ms | blocked inside `.page`/sidebar/topbar by `app-polish.css:153` `animation:none!important` | none (the blanket already hides it) | **Delete the keyframes and their uses first**, then delete the blanket rule, in the same commit (risk R6) |
| `view-enter` class (`work/cifra-core.js:29` `animateAppView`) | section switch | one frame (class added then removed) | – | restarts `.page` transition | **Change** into A3 |
| `.page` opacity (`app-polish.css:11`) | section switch | 160 ms ease | off | marks that content changed | **Change** into A3 |
| Preview change highlight + total nudge (`work/app-flow.js:261-274`) | user edits a field in the invoice editor | 320 ms shift, 520 ms blue flash, 350 ms total nudge | check in PR 9 | **strong**: shows which part of the invoice the edit changed | **Keep**, shorten to ≤ 300 ms (A14) |
| Doklady `motion()` (`work/desk.js:57`, used at `desk.js:76,112`, `desk-events.js:83`) | push / pop inside Doklady | 280 ms slide | check in PR 9 | shows hierarchy | **Keep** as the iOS push (A3); none on Mac |
| `paper-enter` (`app-surfaces.css:53`) | invoice preview appears | 420 ms | gated | shows the paper is "the invoice" | **Change**: 220 ms, only on first open |
| `form-enter` (`app-surfaces.css:57`) | phone editor form/preview toggle | 280 ms ease-out | gated | orientation | **Change** into A7 |
| `nc-arrive` + `nc-shade` (`work/theme.css:80`) | Doklady dialog open | 250 ms / 200 ms | gated | shows where the window comes from | **Change** into A4 |
| `nc-rise` bars (`work/desk.css:75`) | chart render | 380 ms | gated | shows the year's shape | **Change**: once per year change, 300 ms (A11) |
| `.btn:active { scale:.97 }` (`app-surfaces.css:5`) | press | 220 ms ease | not gated | press confirmation | **Change**: dim on iOS, darken on Mac, no scale (A1) |
| `.undo-toast` (`app-polish.css:357`) | paid toggle | 160 ms opacity + 16 px | off | announces result + undo | **Keep** |
| Row actions opacity (`app-pro.css:24`) | row hover | 150 ms | – | reveals actions | **Remove** with hover actions |
| Sidebar bg/colour (`nacas-identity.css`) | hover/select | 180 ms | off | hover feedback | **Change**: selection instant (A2), no hover on Mac source list |
| `mobile-skeleton-pulse` (`app.css:1789`) | loading | 1.2 s infinite | off | shows loading | **Keep**, only after 300 ms of waiting (A12) |
| Landing: `v5-enter`, `brand-line-in`, chapter demo, GSAP segmented spring | landing | 560–760 ms | gated | marketing story | **Keep** (out of scope) |

### 4.2 Proposed animation set (complete list for the app)

| ID | Name | Trigger | Purpose | Duration / easing | Reduced-motion fallback |
|---|---|---|---|---|---|
| A1 | Press feedback | pointer/touch down on a button | confirms the press before the action finishes | iOS: opacity .6 on touch-down, back in 150 ms; Mac: background darkens instantly. No scale | same (no movement involved) |
| A2 | Selection | row or sidebar item selected | shows what is selected | 0 ms (instant, like macOS / iOS) | same |
| A3 | Push / section change | iOS: open detail, Doklady drill-down; Mac: change section | iOS: shows hierarchy (from the right, back to the left). Mac: content swaps | iOS 350 ms `--ease-move-native`, `translateX(100%)→0`, previous screen `-30 %`; Mac 0 ms | cross-fade 120 ms opacity only |
| A4 | Sheet present / dismiss | open an editor | shows the task is temporary and sits on top | iOS (standalone): 400 ms in / 300 ms out `--ease-move-native`, `translateY(100%)→0`, backdrop 0→.3; swipe-down follows the finger. Mac: centred card, 200 ms fade + `scale(.98→1)`, window dims | opacity only, 120 ms |
| A5 | Menu / popover | `⋯` Viac, context menu, filter, profile menu | anchors the menu to its button | 150 ms in, 100 ms out, opacity + `scale(.96→1)`, origin at the trigger | opacity only |
| A6 | Large title → inline title | iOS list scroll | keeps the screen name visible after the large title has scrolled away | large title scrolls with content (no scaling); inline title opacity 0→1 over the last 10 px before it is gone; bar material appears at the same point | inline title and material switch at once |
| A7 | Form ↔ preview | "Náhľad" on phone editor | same invoice, other view | 180 ms cross-fade, ease-out | instant switch |
| A8 | Paid confirmation | mark paid (button, swipe, ✓) | user sees the invoice change from waiting to paid | status chip colour 200 ms ease, undo toast 160 ms in. **The row does not move** while undo is possible; the existing scroll anchoring (`refreshPaymentView`) stays. The server write happens at once (PR 2 guard); A13 shows "saved" only after that write succeeds | chip changes instantly, toast appears without motion |
| A9 | Metric value update | totals change after A8 or its undo | links the action to the totals | number cross-fade 200 ms (no counting) | instant |
| A10 | Swipe actions (iOS standalone) | horizontal drag on a row, starting ≥ 20 px from the edge | reveals Uhradená / Odstrániť under the finger | follows finger; release snaps 250 ms `--ease-move-native` | same (gesture-driven) |
| A11 | Chart bars | year change on Prehľad | shows the new year's shape | 300 ms `scaleY` ease-out, once per change | instant |
| A12 | Loading skeleton | data loading > 300 ms | says "loading", not "empty" | 1.2 s pulse, opacity .5↔1 | static grey block |
| A13 | Sync state | outbox not empty, or a save in flight | tells the user whether changes reached the server | spinning icon while a request is in flight. Success (static check / "synced") **only after the server confirms** (outbox empty after a successful response). On timeout or offline: static "offline / still syncing" state, never a check | static icon + text |
| A14 | Invoice preview change highlight (existing) | edit a field in the editor | shows which part of the invoice changed | ≤ 300 ms tint fade on the changed block, total nudge ≤ 200 ms | tint only, no movement |

No other animation: no entrance animation on page load, no hover lift on cards, no number count-up, no stroke-draw on the check, no confetti.

All CSS lives behind `@media (prefers-reduced-motion: no-preference)`; the fallbacks above are the `reduce` branch. Only `transform` and `opacity` are animated (plus colours for A1/A8 chips). A13 needs a fixed place on screen and copy for "offline, N changes waiting"; the place is the toolbar (Mac) / nav bar (iOS), the copy must be existing strings ("Offline", "Synchronizujem…" exist in the copy snapshot) or owner-approved new strings.

---

## 5. Engagement (honest)

People do not open an invoicing tool for fun. They come back when it saves time and when it tells them the truth about money. No streaks, no fake urgency, no badges for non-money events. The Hook model is used only as a checklist, with the "manipulation matrix" test: would the owner use it themselves, and does it improve the user's life?

What this redesign delivers (no new copy needed):

| Loop | What already exists | What the redesign changes |
|---|---|---|
| Fast invoice | Duplikovať, saved clients and items | Nová faktúra one click / one plain key away on every screen (only after invoices have loaded, R3) |
| Got paid | ✓ quick pay with undo, bank match with confirm, "Uhradené tento mesiac" | A8 + A9: the change is visible at once and the totals follow; nothing moves under the pointer |
| Overdue | "Po splatnosti" card and filter, Upomienky with preflight | the overdue card is clearly clickable and leads to the filtered list |
| Trust | outbox for offline saves | A13: one fixed place that says offline / waiting / saved, success only after the server confirms |

Moved to a **separate, owner-approved round** (each needs new SK/CZ copy or changes invoice data; none is built in PRs 1–10):

| Idea | Condition before it may be built |
|---|---|
| "Duplikovať poslednú" on client detail | new copy approved |
| Due date prefilled from client history | must show as a visible, editable default; test that the saved invoice equals what the form showed |
| Payment-match notification with confirm | show amount, VS and invoice number side by side; block one-tap confirm when amounts differ; keep undo; new copy approved |
| "Poslať upomienku" from the overdue row | must run the existing reminder preflight, not only the opt-in |
| Month summary on Prehľad, "Na spracovanie" row, notification permission prompt | new copy approved |
| "Days from issue to paid" shown **to the user**, from their own data | no tracking needed; replaces "weekly active owners", which is dropped. Any analytics beyond this needs a GDPR consent decision first |

---

## 6. Build plan: small PRs, guards first

The app CSS is a stack of 14 layers merged in `work/build.js`. The first eight (`app.css` … `work/app-pro.css`) are **pruned** by `work/css-prune.js` against classes found in the HTML, `cifra-core.js`, finance and `app-polish.js` only (`work/build.js:24-27`). So: new rules go into one new file `work/native.css`, appended **after** the prune (next to `work/theme.css`), and no PR adds rules for new classes to the first eight files. Old rules that fight the new layer are deleted, not overridden with more `!important`.

Rules for every PR:

- `npm run verify` passes; `tests/redesign-guards.test.cjs` passes **unchanged**. If a PR must change a snapshot (`node scripts/redesign-guard-snapshots.cjs --update`), the PR body lists every added or removed string and every protected file or function, and why.
- Never change invoice numbering, totals, VAT, legal text, QR, PDF, sync or 2FA behaviour.
- New SK/CZ copy only where this spec needs it, approved by the owner, listed in the PR body.
- Each PR updates `DESIGN.md` for its own rules and attaches before/after screenshots in SK and CZ (from PR 2 on: also dark mode and Windows UA).

| PR | What | Main files | Tests that must exist and pass |
|---|---|---|---|
| **1** (this PR) | **Static guards, no app change.** SK/CZ copy freeze as a sorted set (moving a string passes, changing one fails); byte hashes of `work/invoice-doc.js`, `work/vystav-finance.js`, `assets/vendor/pdf-fonts.js`, `work/books.js`, `work/vendor-qrcode.js`; hashes of `nextNumber`, `paymentMeta`, `spdPayload`, `qrPayload`, `saveInvoice`, `saveInvoiceRemoteAtomic`, `readOutbox`, `writeOutbox`, `isRetryableSyncError` (`cifra-core.js`) and `guard`, `mfa` (`desk-account.js`); golden totals/VAT for the demo lines at 0/5/12/19/21/23 %; `nextNumber()` on a cold start and with loaded invoices. Commits this spec and the review. | `tests/redesign-guards.test.cjs`, `tests/helpers/source-scan.cjs`, `tests/snapshots/*.json`, `scripts/redesign-guard-snapshots.cjs` | new test file; full `npm test`; `npm run build` |
| 2 | **Browser guards.** Port the essentials of `scripts/ui/smoke.py` to Node (Python is missing on many Windows machines): offline save lands in the outbox and flushes once online; undo commits exactly once (toast timeout, Späť, ⌘Z/Ctrl+Z, leaving the page); 2FA enrolment and verify screens reachable from "Vzhľad a zabezpečenie"; computed font of `.invoice-preview` and the public invoice; QR payload and PDF text for the fixture cases. Baseline screenshots SK + CZ, light + dark, 1440 / 1280 / 390, plus a Windows UA set; inventory script reads the **visible** `h1`. `playwright-core` devDependency (D6, decided). **Built in PR 2.** | `scripts/ui/harness.cjs`, `scripts/ui/guards.cjs`, `scripts/ui/shots.cjs`, `tests/snapshots/ui-fonts.json`, `package.json` | `npm run test:ui:guards` on Chromium 390 and 1280; WebKit when `WEBKIT_PATH` is set |
| 3 | **Platform detection + tokens, no visible change.** Detector of §2 (`html.mac`, `html.ios`, `html.standalone`); `--ease-*` tokens; system font stack scoped to the platform classes, with the invoice paper isolated; `work/native.css` appended after the prune. Fix the `DESIGN.md` sidebar-colour drift (review P7). | `work/app-flow.js`, `tokens.css`, `work/native.css`, `work/build.js`, `DESIGN.md` | unit test of the detector for Mac, iPad-with-Mac-UA, iPhone, Windows, Android; Windows-UA screenshots pixel-equal to PR 2 baseline; preview font unchanged |
| 4 | **Mac sidebar + toolbar.** One row style, sections, focus/unfocus selection, sidebar toggle, focus ring, toolbar title/actions/search, profile menu with its preferences on the account row, Doklady "+" as toolbar item. "Vzhľad a zabezpečenie" moves under Nastavenia only if the 2FA guard still passes. Toolbar actions are moved without losing handlers (re-bind after render, R5). | `work/native.css`, `work/app-ux.js`, `work/desk.js`, `work/nacas-identity.css` (deletions only) | PR 2 guards; SK and CZ labels not truncated; keyboard-only pass |
| 5 | **Mac list + detail + context menu.** Three columns on wide windows, single click below 1200 px; context menu with the existing actions; Delete key. Every delete path reaches the existing confirm. List paging/filtering never feeds `nextNumber()` a partial list. | `work/app-pro.js`, `work/app-pro.css` (deletions), `work/native.css` | delete via key and via menu both show the confirm; new invoice after filtering gets the right number |
| 6 | **iOS shell.** Tab bar, nav bar, large title, Viac tab as a list, shortcut tiles removed, 44 pt targets, safe areas; full material only in standalone. | `work/native.css`, `work/app-flow.js`, `work/desk.js`, `work/platform.css` (deletions) | no hit area < 44×44 at 390 and 320; Safari-tab and standalone shots |
| 7 | **Sheets.** iOS bottom sheet (standalone swipe-down with the existing discard confirm), Mac centred sheet, Escape / ⌘S / ⌘Return. Save keeps `form="invoiceForm"`. The editor cannot open before invoices have loaded. | `work/app-ux.js`, `work/app-surfaces.css`, `work/theme.css`, `work/native.css` | offline save from the sheet lands in the outbox; cold-start open waits for the list; PR 1 number test |
| 8 | **Swipe actions** (iOS standalone). `touch-action: pan-y`, 20 px edge dead zone, same handlers as ✓ and delete. | `work/app-pro.js`, `work/native.css` | WebKit touch drag; swipe-paid then leaving commits once; swipe-delete shows the confirm |
| 9 | **Motion.** Exactly A1–A14; delete `rise-in`/`stage-in` keyframes and uses, then the `animation:none!important` blanket, in one commit. | `work/native.css`, `work/app-surfaces.css`, `work/desk.css`, `work/app-polish.css`, `work/cifra-premium-rebuild.html`, `work/app-flow.js` | with `reducedMotion: reduce`: no transform animations; with `no-preference`: the running set equals A1–A14 |
| 10 | Dynamic Type (iOS), own PR | `work/native.css` | screenshots at the largest text size |
| 11, 12 | Account/system screens and Doklady/settings screens: see "In-app screen coverage" below | | |

### In-app screen coverage (owner: the inside of the app gets the same polish as the landing page)

Rule for every screen: **only look and motion change.** Actions, flows, data, shortcuts and validation stay exactly as they are. A change in behaviour is not built; it goes into the PR body as a question for the owner.

Revision 2 of the plan covered the shell (sidebar, toolbar, tab bar), the main lists, sheets, swipe and motion, but not every screen inside them. PR 2 adds the missing screens (marked **new**) to the plan; PR 11 and PR 12 are new.

| Screen / surface | Source | Covered by |
|---|---|---|
| Sign-in, registration, forgotten password, password recovery | `work/account.js`, `#auth` | **new** → PR 11 |
| 2FA verify at sign-in, 2FA enrol / disable | `work/desk-account.js` `guard`, `mfa` | PR 2 guard; look → PR 11 (behaviour hash-frozen by PR 1) |
| Empty states (no invoices, no clients, no items, first run "Doplniť údaje firmy") | `cifra-core.js` `copy.empty*` | **new** → PR 11 |
| Loading skeleton, offline banner, error panel "Niečo nefunguje?" | `app.css`, `cifra-core.js` | **new** → PR 11 (A12, A13) |
| Prehľad (metrics, chart, recent invoices) | `work/overview.js` | PR 4 (Mac), PR 6 (iOS) |
| Faktúry list, filters, search, export | `cifra-core.js`, `app-pro.js` | PR 5, PR 6 |
| Invoice detail | `cifra-core.js` | PR 5, PR 6 |
| Invoice editor + paper preview | `cifra-core.js`, `app-flow.js` | PR 7 (sheet); paper itself never changes |
| Klienti, Položky lists + their editors | `cifra-core.js`, `app-pro.js` | PR 5, PR 6, PR 7 |
| Financie, odvody editor | `work/vystav-finance.js` (frozen), `desk-finance.js` | PR 5, PR 7 |
| Nastavenia: Firma, Logo (logo library), Šablóna | `cifra-core.js`, `work/logo-library.js` | **new** → PR 12 |
| Doklady hub | `work/desk.js` | PR 4, PR 6 |
| Doklady document types (ponuky, zálohové, daňové doklady, dobropisy, predajky, šablóny, prijaté, účtenky, pokladničné doklady) list + editor | `work/desk-docs.js` | **new** → PR 12 (lists follow PR 5/6 rules, editors follow PR 7) |
| Schránka, Bankové pohyby (incl. CSV/XLSX import dialog), Úhrady matching | `work/desk-finance.js`, `desk-events.js` | **new** → PR 12 |
| Cenník a sklad | `work/desk-docs.js` | **new** → PR 12 |
| Výsledky podnikania (charts) | `work/desk-charts.js` | **new** → PR 12 |
| Vzhľad a zabezpečenie (theme, 2FA, synchronizácia, záloha) | `work/desk-charts.js`, `desk-account.js` | PR 4 (route); look → PR 12 |
| Pravidelné faktúry, Upomienky (server rules) | `work/desk-account.js` `automations`, `ruleForm` | **new** → PR 12 (opt-in and preflight unchanged) |
| Dialogs: delete confirm, discard confirm, sync conflict choice, import | `cifra-core.js`, `desk-events.js` | **new** → PR 7 (as sheets / alerts) |
| Menus: notifications, profile + preferences, `⋯` Viac, filter | `cifra-core.js`, `app-pro.js` | PR 4 (A5) |
| Search palette (Ctrl+K / ⌘K) | `work/app-ux.js` | **new** → PR 4 |
| Toasts (result toast, undo toast) | `app-flow.js`, `cifra-core.js` | PR 9 (motion); placement unchanged |
| Centrum pomoci, Kontakt form, cookie notice | `cifra-core.js` `supportCopy` | **new** → PR 11 |
| Public invoice `/faktura/…` (chrome only: bar and PDF button) | `cifra-core.js` | **new** → PR 11; invoice content never changes |
| 404 page | `404.html` (built) | out of scope (marketing build); listed so it is a decision, not an oversight |
| Landing, `/qr-platba/`, `/vzor-faktury/` | `work/landing/` | out of scope |

Two PRs added to the plan:

| PR | What | Main files | Tests that must exist and pass |
|---|---|---|---|
| 11 | **Account and system screens.** Sign-in / registration / reset / recovery as a native form (Mac sheet-style card, iOS inset grouped form), 2FA screens in the same style, empty states, loading, offline and error states, help, contact, cookie notice, public-invoice chrome. | `work/native.css`, `work/account.js` (markup classes only), `work/desk-account.js` (markup classes only; `guard` / `mfa` bodies stay hash-equal) | PR 1 and PR 2 guards; 2FA guards; screenshots of every state in SK and CZ |
| 12 | **Doklady and settings screens.** Every Doklady list and editor, bank import and matching, stock, charts, rules and reminders, Nastavenia (Firma, Logo, Šablóna), Vzhľad a zabezpečenie, using the list, sheet and motion rules of PRs 5–9. | `work/native.css`, `work/desk*.css/js` (markup classes only), `work/logo-library.css` | PR 1 and PR 2 guards; one screenshot per document type; rules stay opt-in, reminder preflight unchanged |

Implementation note found while building PR 2: `.gitignore` ignores `work/*` except listed files, so `work/native.css` (PR 3) must be added to the exceptions or it will never be committed.

Risks this plan answers (review §5): R1 one huge PR → split; R2 guards last → PR 1–2 first; R3 duplicate numbers → PR 1 test + PR 5/7 rules; R4 preview font → isolation in PR 3 with test from PR 2; R5 moved buttons lose form/handlers → `form` attribute and re-bind rule in PR 4/7; R6 blanket removal re-enables `rise-in` → PR 9 order; R7 2FA route → PR 2 guard before PR 4 move; R8 offline and undo → PR 2 guards, re-run in PR 7/8; R9 Windows unchanged → PR 2 baseline, PR 3 pixel check; R10 copy test by literal hash → replaced by the sorted string set; R11 tooling → Node harness in PR 2.

Out of scope for PRs 1–10: landing pages, public invoice content, new copy beyond what each PR lists, a native haptics bridge in the IPA wrapper, new icon artwork.

---

## 7. Notes on method

- `bencium-innovative-ux-designer` was read. Its core process (ten typography-only directions A–J, human visual judgement, explicit lock) is built for inventing a new visual language; its own description excludes "applying an existing design system", and this brief asks to adopt Apple's platform language. So this spec uses only its fixed boundaries: derive from real evidence (the running app), the owner is the final judge, accessibility and recoverability are not negotiable, copy is preserved exactly. It also forbids authoring SVG; the spec therefore adds no new icon artwork and keeps the existing icon set. If the owner wants a distinct Načas visual language on top of the native shell, that is a separate round with that skill.
- `web-animation-design` rules applied: purpose first, frequency check (paid toggle and navigation are high-frequency → short or zero motion), ease-out for enter, no `ease-in`, no bounce, transform/opacity only, reduced-motion branch for every item, hover effects only under `(hover: hover) and (pointer: fine)`.
- Not checked: real iPhone/Safari rendering (Chrome headless with mobile emulation was used), the IPA wrapper, Windows high-contrast mode, dark theme screens.

---

## 8. Review answers

Answers to `docs/redesign/REVIEW.md`. "Accepted" means SPEC.md was changed; the section is named.

### Wrong premises (review §1)

| # | Answer |
|---|---|
| P1 | Accepted. The 88 / 58.5 px heading was the hidden "Niečo nefunguje?" error `h1`; real page titles are ~40 px. §1 point 1 and §2.2 fixed; the inventory script is fixed in PR 2 to read the visible `h1`. |
| P2 | Accepted. Nothing in the repo sets `html.ios` (`work/desk.js:3` only reads it). The detector in PR 3 sets it (§2). |
| P3 | Accepted. `viewport-fit=cover` is already in `work/cifra-premium-rebuild.html`; removed from the plan. |
| P4 | Accepted. ⌘Z / ⌘K already work (`app-flow.js:45`, `app-ux.js:234`). The label "Hľadať (Ctrl+K)" stays (copy freeze) unless the owner approves a Mac label (§2.2, §3). |
| P5 | Accepted. `tabular-nums` already exists (`app-surfaces.css:2`); §2.1 says "keep and extend". |
| P6 | Accepted. Glass is allowed only for sticky navigation and the mobile menu. iOS bars fit; a glass Mac sidebar needs decision D5 and stays solid until then (§2.1). |
| P7 | Accepted. `DESIGN.md` says Deep Ink sidebar, the app is light. Fixed in PR 3, before any rule is added (§6). |
| P8 | Accepted. The avatar menu holds preferences (`app-pro.js:40`). Changed from Remove to Keep / move together (§2.2, §3). |
| P9 | Accepted. Added the preview change highlight (`app-flow.js:261-274`), Doklady `motion()` (`desk.js:57`), `view-enter` (`cifra-core.js:29`) and `stage-in` to §4.1; the highlight is kept as A14. |
| P10 | Accepted. The segment reads "Meškajú"; §3 names both labels. The copy freeze test checks "Meškajú" explicitly. |
| P11 | Accepted. A8 no longer moves the row; `refreshPaymentView` scroll anchoring stays (§4.2). |
| P12 | Partly rejected, with evidence. The PR 2 browser guard shows the paid status is written to the server **at the moment of the tap** (`update:invoices` with `status`, `paid_on`); "Späť" and Ctrl+Z write the previous state back; the toast timeout and `pagehide` add **no** write. So `onCommit` is not the server write. The accepted part: A8 must not move the row, and A13 shows success only after the server confirms the write (§4.2). |
| P13 | Accepted. New rules only in `work/native.css`, appended after the prune; the first eight files get deletions only (§6). |

### Not native (review §2)

| Point | Answer |
|---|---|
| Mac selection colour | Accepted: accent fill + white when focused, grey when not (§2.2). |
| Mac sheets | Accepted: centred card, fade + scale from 0.98 (§2.2, A4). |
| Double-click to open | Accepted: list + detail on wide windows, single click below 1200 px, double-click only as an extra (§2.2, §3). |
| ⌘N, ⌘1–4, ⌘F | Accepted: dropped; ⌘K, Escape, ⌘S / ⌘Return in sheets, plain-key new invoice (§2.2). |
| 600–960 px and iPad | Accepted: narrow / regular / wide layouts, iPad gets touch sizes (§2). |
| Sidebar toggle | Accepted (§2.2, PR 4). |
| Detection | Accepted: `html.mac` only with fine pointer, hover and `maxTouchPoints === 0`; UA string as fallback for Safari/Firefox (§2). |
| 13 px body | Open: decision D2. Truncation test in SK and CZ is in PR 4 either way. |
| Glass generation | Accepted with a recommendation: Liquid Glass on both (D1), because `DESIGN.md` already uses it. |
| "Uložiť" label | Accepted: stays "Uložiť faktúru" (§2.3, §3). |
| Back label | Accepted: existing back string only (§2.3). |
| A6 title scaling | Accepted: no scaling, inline title fades in (§2.3, A6). |
| A1 scale on iOS | Accepted: dim, no scale (§2.3, A1). |
| Bars in a Safari tab | Accepted: full shell only in standalone / IPA; solid bars in a Safari tab (§2, §2.3, D4). |
| Edge swipe | Accepted: `touch-action: pan-y`, 20 px dead zone (§2.3, PR 8). |
| Dynamic Type | Accepted: own PR 10. |

### Buttons and animations (review §3)

| Point | Answer |
|---|---|
| A8 four motions | Accepted: chip colour + toast only; stroke draw dropped; no row move. |
| A13 timer check | Accepted: success only after server confirmation; never after a timer. |
| Two blue primaries on Mac | Accepted: Doklady "+" becomes the toolbar item, the window's single primary. |
| "Financie →" duplicate | Accepted: removed on both platforms, kept on the plain web layout. |
| Missing sync place | Accepted: fixed place in toolbar / nav bar (A13); copy from existing strings or approved. |
| Preview highlight | Accepted (A14). |
| Mac toggle and focus ring | Accepted (§2.2). |
| Delete paths | Accepted: each path reaches the existing confirm, tested in PRs 5 and 8. |
| Pull to refresh | Not added. It is optional and needs a real sync result on screen first (A13); revisit after PR 7. |

### Engagement (review §4)

All accepted. Every item needing new copy or touching invoice data moved to a separate owner-approved round with its condition (§5). "Weekly active owners" dropped; "days from issue to paid" shown to the user from their own data; no tracking without a consent decision.

### Build-plan risks (review §5)

All 11 accepted; mapping R1–R11 is at the end of §6.

### Must-fix (review §6)

| # | Answer |
|---|---|
| 1 | Accepted: plan split into PRs 1–10 (§6). The review's "(0) guards" is split in two: PR 1 static guards (this PR), PR 2 browser guards. |
| 2 | Accepted in two steps. **PR 1** has the string-pair freeze, byte hashes of `invoice-doc.js`, `pdf-fonts.js`, `vystav-finance.js`, `books.js`, `vendor-qrcode.js`, function hashes for numbering / QR / payment meta / save / outbox / 2FA, golden totals and VAT, and the `nextNumber()` cold-start test. **Rejected for PR 1, moved to PR 2:** rendered QR payload and PDF text, 2FA reachability, offline outbox, undo-once. Reason: they need a browser, the repo's only browser harness is `scripts/ui/smoke.py` (`python3` + Playwright for Python), Python is not installed on the build machine, and a Node harness needs a new devDependency (D6). The functions behind them are hash-frozen by PR 1 meanwhile, so no PR can change their code without failing. |
| 3 | Accepted: P1–P13 fixed (above). |
| 4 | Accepted (A13). |
| 5 | Accepted (A8). |
| 6 | Accepted: "Uložiť faktúru", existing back label, "Hľadať (Ctrl+K)" kept; all §5 "Add" items moved out. |
| 7 | Accepted (§2). |
| 8 | Accepted (§2.2). |
| 9 | Decided by the owner (D1–D6 below). |
| 10 | Accepted: isolation in PR 3, computed-font test in PR 2 (baseline) and PR 3 (after). Not in PR 1, because before PR 3 there is no platform font to isolate from; the static protection in PR 1 is the `invoice-doc.js` and `pdf-fonts.js` hashes. |

### Should-fix (review §7)

1–5 accepted (§2.2, §2.3, §4.2). 6 accepted (A14, `motion()` kept as A3). 7 accepted (A13). 8 accepted. 9 accepted (PRs 5, 8). 10 accepted (PR 8). 11 accepted (PR 2 baseline, rule in §6). 12 accepted (PR 2). 13 accepted (§5). 14 accepted (PR 3). 15 accepted (PR 10).

### Owner decisions (decided 2026-12-30)

The owner took every recommendation. These are no longer open; the sections above that say "decision Dn" follow the answer below.

| ID | Question | Decision | Applies from |
|---|---|---|---|
| D1 | Target generation | **Liquid Glass** (macOS 26 / iOS 26) on both platforms | PR 4 |
| D2 | Mac text size | **13 px** rows in the sidebar and in lists; **16 px** stays in forms and the invoice editor (`DESIGN.md` 16 px rule kept there) | PR 4 |
| D3 | Mac shell on Windows | **No.** Windows (and Linux, Android) keep today's look; proven by the Windows-UA baseline from PR 2 | PR 3 |
| D4 | Native shell in a Safari tab | **Only when installed or on the home screen** (`html.standalone`); a Safari tab keeps solid bars | PR 6 |
| D5 | Glass Mac sidebar | **Yes**, with `prefers-reduced-transparency` and `prefers-contrast` fallbacks to a solid surface, plus a new `DESIGN.md` exception (recorded in `DESIGN.md` by PR 2, built in PR 4) | PR 4 |
| D6 | `playwright-core` devDependency | **Yes**, no browser download; the harness uses the installed Chrome / Edge (and WebKit only when `WEBKIT_PATH` is set) | PR 2 |

---

## 9. Status on 2026-12-30, 15:20 CET

The owner ordered the redesign live today, with each change look-only, merged straight to main and deployed by Cloudflare Pages to https://nacas.pages.dev.

| PR | Merged | Content |
|---|---|---|
| #8 | yes | PR 1: static guards (copy freeze, protected code hashes, VAT golden, numbering) |
| #9 | yes | PR 2: browser guards, baseline screenshots, decisions D1–D6, screen coverage |
| #10 | yes | Platform detector (`native-mac`, `native-ios`, `native-standalone`) and `work/native.css`: system font with the paper isolated, glass Mac sidebar, toolbar, 13 px rows, iOS 44 pt targets, dim-on-press |
| #11 | yes | Sheets and dialogs: Mac centred sheet, iOS bottom sheet look, A4 motion, sign-in card |
| #12 | yes | Lists, segmented controls, forms, Doklady rows; iPad-with-Mac-UA detection fix |
| #13 | yes | Menus (A5), toasts, empty states, iOS tab labels |

Not built (still planned; most need structure or JS changes that need tests and review, or new copy):

- Mac toolbar that takes over the page title and actions, the sidebar toggle, and the list + detail split view (PRs 4–5, structural).
- iOS nav bar with back chevron, large title collapse (A6), Viac as a full tab, moving the shortcut tiles (PR 6, structural; hiding the tiles would remove access to Schránka, Bankové pohyby and Štatistiky, so it is a behaviour question).
- Swipe actions (PR 8), sheet swipe-down (PR 7): new gestures, so new behaviour.
- The rest of the motion pass (PR 9): A3 push, A7, A8/A9 chip and total cross-fades, A11, A12 skeleton delay, A13 sync place (A13 also needs copy), A14 shortening, and deleting `rise-in` / `stage-in` and the `animation:none!important` blanket.
- Dynamic Type (PR 10).
- Per-screen polish beyond shared rules for account screens, every Doklady type, bank import, charts and settings tabs (PRs 11–12), with screenshots in SK and CZ.
- The known failing test on main, `tests/audit-fixes.test.cjs` (paid_on setter count, 1 vs 2), which predates the redesign.
