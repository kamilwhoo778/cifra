# Handoff: login inside the landing design (stopped 2026-12-30 ~16:00)

Branch: `redesign/login-in-landing` (from main 7dc8eab). Not merged. Tests and build NOT run yet.

## Google sign-in (step 1)
- Cause: Supabase project `qgmqnlanawwlhfnouofr` has no DNS (NXDOMAIN on 1.1.1.1 and 8.8.8.8). Git history only ever used this ref, so the project is paused or deleted. Code is fine (`signInWithOAuth`, `redirectTo` = current URL without query).
- Owner fixes it: Supabase dashboard > restore project; Auth > URL Configuration: Site URL `https://nacas.pages.dev`, redirect URLs `https://nacas.pages.dev/app` and `https://nacas.pages.dev/app?mode=recovery`; Google provider on, Google Cloud OAuth redirect `https://<ref>.supabase.co/auth/v1/callback`. If the ref changes, update `SUPABASE_URL`/`SUPABASE_KEY` in `work/cifra-core.js` and the CSP hosts in `_headers`.

## Done so far (step 2)
- `work/cifra-premium-rebuild.html`: `#auth` markup restructured, no ids/attributes changed:
  - `header.auth-nav > .auth-nav-inner` now holds the brand link and the SK/CZ `.auth-locale` (moved out of the card).
  - `div.auth-stage` holds `.auth-card` (title, tabs, form, forgot, divider, Google, back) and a new decorative `figure.auth-art` (postcard.svg + postage.svg, `aria-hidden`).

## Next steps
1. Add `work/auth-landing.css` and append it last in `appCss` in `work/build.js` (after `native.css`).
   - Page bg `--color-paper-3` #f6f5f1, header like landing (logo left, hairline bottom rule, max width ~1220px), fonts Figtree/Inter.
   - >=960px: two columns, form panel left (white, hairline border), art right (postcard rotated, stamp). <960px: hide art, form flat full width.
   - Dark via `html[data-nc-theme=dark]` (already follows prefers-color-scheme): bg ~#111318, surface ~#1a1e27, ink #f3f4f7, muted #aab1bf, links #8aa6ff.
   - Fix contrast of `#forgotPassword` and `.auth-back` in dark (currently dark blue on dark): use link color #8aa6ff.
   - Keep native.css Mac/iOS rules (Mac 12px radius card, iOS inset grouped, no glow/gradients/emoji). In dark, invert logo already handled by theme.css `.brand-logo` rule.
2. Check recovery mode still hides `.auth-locale` (selector in platform.css is `#auth[data-recovery=true] .auth-locale`, still matches).
3. `npm test` and `npm run build` (take `E:\build.lock`); the old audit-fixes paid_on fail predates today.
4. Screenshots light/dark at 1440x900 and 390x844 into `docs/redesign/shots/login/` (`npm run shots -- --only=...` or harness `/app?guest`).
5. PR, merge to main, check https://nacas.pages.dev/app.
