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

## Commands

```bash
npm install
npm run serve   # local dev server with live reload
npm run build   # build to _site/
```
