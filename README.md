# Grant Propel Landing Page

Static site built with [Eleventy](https://www.11ty.dev/).

## Structure

- `src/index.njk` — homepage content (sections, in order)
- `src/_data/home.json` — homepage copy lists (features, audiences, differences, states, nav links) and the `showResources` toggle (`true`/`false`) that shows or hides the Resources nav links and section
- `src/_includes/home.njk` — homepage HTML shell (meta/OG tags, fonts, scripts)
- `src/_includes/signup.njk` — signup form partial (used twice on the homepage)
- `src/_includes/page.njk` — shell for secondary pages (`404`, `policy`, `privacy`)
- `src/css/home.css` — homepage styles, including the hero eclipse animation; `pages.css` — secondary pages
- `src/css/guide.css` — guide and survey pages (not part of the homepage)
- `src/js/home.js` — smooth scroll, org toggle, state select, signup submit
- `src/home/` — homepage fonts, images, favicon and OG image (copied to the site root)
- `src/survey/` — self-contained survey page
- `docs/signup-backend.md` — what the backend needs to accept from the new signup form

## Shared facts

`src/_data/config.js` is the source of truth for survey open and close dates, plan name and price, contact details and the legal effective date. Change them there, then build and deploy.

## Account pages (`/account/`)

Sign-up, email verification, sign-in, forgot password, profile, billing and settings. Plain JavaScript modules, no build step beyond Eleventy.

- `src/account/**/index.njk` — one page each, all `noindex`. Layout: `src/_includes/account.njk`. Styles: `src/css/account.css` (brand tokens from the `grantpropel-admin` repo).
- `src/js/account/api.js` — the only file that talks to the API (tokens, refresh, error shapes). `boot.js` guards each page (`data-auth`: guest, verify, private) and loads `pages/<page>.js`.
- `src/_data/app.js` — API address (build time), plan name, price label. `eleventy --serve` talks to `http://localhost:8000`; builds talk to `https://api.grantpropel.com`. Override with `GP_API_BASE`.
- Moving to `app.grantpropel.com` later: copy `src/account`, `src/js/account`, `src/css/account.css`, `src/_includes/account.njk`, `src/_data/app.js` into a new Eleventy project, add the new origin to the API's `CORS_ALLOWED_ORIGINS`, set the backend's `FRONTEND_BASE_URL` (Stripe return pages and email links), and redirect `/account/*` from the old site.
- Not on the homepage yet. Launch day (GP-708): change the homepage buttons from the waitlist to `/account/signup/` and add a sign-in link.
- Local test needs the API running on port 8000 (CORS already allows `localhost:8080`).
- Headlines use Roboto ExtraBold until a web licence for JUST Sans is in place (brand pack).

## Commands

```bash
npm install
npm run serve   # local dev server with live reload
npm run build   # build to _site/
```
