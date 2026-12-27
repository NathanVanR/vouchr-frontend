# Vouchr frontend (React)

The staff app for Vouchr, built with React and Vite and live at https://vouchr.natevr.net. (The earlier plain HTML/JS site is only in git history.)
Phone-first design with a desktop layout (sidebar, two-pane lists) from 900px up. Installable as a PWA.

## Run it

```
npm install
npm run dev        # http://localhost:5500 (the backend CORS list and GoTrue allow-list only know port 5500)
npm run lint
npm run build      # production build into dist/ (also writes dist/404.html for GitHub Pages)
npm run preview    # serve dist/ locally
```

The API and the local Supabase Auth (GoTrue) must be running for real data: see the root `CLAUDE.md`
(`docker compose up -d`, then the backend). Without them, open `/demo` for sample data.

## Layout

```
src/
  config.js            API + Supabase settings, chosen by hostname (localhost vs production)
  router.jsx           every page and its address; pages are loaded on demand
  app/                 what the whole app shares: who is signed in (AuthProvider), toasts and questions (Feedback)
  components/          ui.jsx (Card, Row, Load, Sheet...), form.jsx (Input, Select, DateInput...), AppShell, PageHero...
  lib/                 api.js, supabase.js (signing in), validation.js, labels.js, format.js, demo-data.js (the demo's API)
  pages/               projects/, people/, families/, partners/, care/, area/, account/, admin/, plus Landing, Login, Register...
  styles/              tokens.css (colours, radii), base.css, shell.css, pages.css
```

Reading and writing data take the address, so a new endpoint needs no extra code:

```jsx
const people = useApi(`/organizations/${orgId}/people`)
const save = useSave((details) => api.patch(`/people/${id}`, details), 'Details saved.', onClose)
<Load from={people} error="Failed to load people.">{(list) => ...}</Load>
```

After any write, everything on the screen is read again, so there are no lists of what to refresh.

## Notes

- Auth uses `@supabase/auth-js` directly (only Auth is used), not the full `supabase-js`, which keeps the bundle small.
  The storage key matches supabase-js, so people signed in on the old site stay signed in.
- Staging (`VITE_STAGING=true`, set on Cloudflare Pages) swaps signing in for a list of made-up people: `pages/Staging.jsx`.
- Demo mode (`/demo`) answers every API call from `lib/demo-data.js` and keeps its state in `sessionStorage`.
- Deploy: pushing to `master` runs `.github/workflows/deploy.yml`, which lints, builds and publishes to GitHub Pages (Settings > Pages > Source: GitHub Actions).
  `public/CNAME` keeps the `vouchr.natevr.net` domain.
- Layout: `.page-body` is pulled up over the green `PageHero` on phones, so a page's first element must be a card, or go inside the hero as `PageHero` children (the Projects filter chips do).
- `node scripts/make-icons.mjs` regenerates the PWA icons.
