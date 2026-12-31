# Handoff: login inside the landing design

Status 2026-12-31: done in this PR (`redesign/login-in-landing`).

## Google sign-in
- Cause: Supabase project `qgmqnlanawwlhfnouofr` has no DNS (NXDOMAIN on 1.1.1.1 and 8.8.8.8), so it is paused or deleted. The code is fine (`signInWithOAuth`, `redirectTo` = current URL without query). The owner fixes Supabase and Google.
- Owner checklist: restore the project; Auth > URL Configuration: Site URL `https://nacas.pages.dev`, redirect URLs `https://nacas.pages.dev/app` and `https://nacas.pages.dev/app?mode=recovery`; Google provider on; the Google Cloud OAuth redirect is `https://<ref>.supabase.co/auth/v1/callback`. If the ref changes, update `SUPABASE_URL`/`SUPABASE_KEY` in `work/cifra-core.js` and the CSP hosts in `_headers`.

## What changed
- `work/cifra-premium-rebuild.html`: `#auth` = `header.auth-nav` (brand link + SK/CZ) and `div.auth-stage` (`.auth-card` with the same title, tabs, form, forgot, Google and back controls, plus a decorative `figure.auth-art` with the landing postcard and stamp). No ids, attributes or handlers changed.
- `work/theme.css` (end of file): landing paper/ink palette, Figtree/Inter, light and dark via `data-nc-theme` (follows `prefers-color-scheme` by default). Links are #2d50c8 on white (light) and #9db4ff on #191c24 (dark), fixing "Zapomenuté heslo?" and "Zpět na úvod". Mac keeps the 12 px sheet radius, iOS keeps the inset grouped card. The panel arrives with an M3 emphasized-decelerate fade and scale; reduced motion = still.
- Shots: `docs/redesign/shots/login/` (light/dark, 1440x900 and 390x844), made with `node scripts/ui/probe-landing.cjs --path=/app?guest --out=docs/redesign/shots/login --name=login`.
