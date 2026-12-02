# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Corporate website of «ÖZLITINEFTGAZ» AJ (liting.uz) — a Vite + React 18 (react-router 6) SPA. All content comes from a separate backend (`https://api.liting.uz`, see `src/utills/constant.js`); this repo is frontend only and the backend must not be assumed changeable. Reply to the user in Uzbek (Latin).

## Working rules (from the user)

- **Do not check changes in the browser and do not run the build** (`npm start`/preview servers, the built-in browser, `npm run build`, `vite preview`) unless the user explicitly asks for it in that request. Verify by reading the code instead; the user tests in the browser and builds/deploys themself. Say in the reply what was not run.

## Commands

- `npm start` — Vite dev server (port 3000, or `PORT` env; `.claude/launch.json` has a `liting-dev` preview config).
- `npm run build` — production build into `build/` (`vite.config.js`: `outDir: build`, hashed files in `build/static/` so the `.htaccess` cache rule keeps working; `/assets/` is taken by the template files from `public/assets`). `npm run preview` / the `liting-build` launch config serves the built site on port 4173.
- The app entry is the root `index.html` → `src/index.jsx` (`createRoot`). Files containing JSX must use the `.jsx` extension (Vite does not parse JSX in `.js`).
- There is no linter and there are no tests.

## Deploy

No CI. `build/` is uploaded by hand to the host (Apache, DirectAdmin, `public_html`). `public/.htaccess` is copied into the build and holds both the SPA rewrite (all routes → `index.html`) and cache headers (`index.html`/`*.json` no-cache, hashed `/static/*` cached 1 year). The root-level `.htacces` (typo) is an old copy, not what is deployed.

## Architecture

- **Routing** (`src/App.jsx`): `/` Home, `/page/:catId` and `/blogs/:catId/:blogId` (both `Pages/Page.jsx` → `PageCom`), `/blogs/:catId` list, `/search`, `/quiz` (Jotform iframe). The menu comes from `/api/category/all/sort`; a category links to `/page/<id>` (single-text page, fetched with `?isText=true`) or `/blogs/<id>` (news list) depending on its type. The nested menu is rendered by four near-identical components `Navbar/NavbarChild → NavbarChildChild → NavChildChildChild → NavChildChildChildChild`.
- **Global state** (`src/context.jsx`, `AppContext`): fetches menu, main slider, blog lists by hard-coded category ids (9, 56, 57 = training, 58 = partners), and holds the accessibility state (contrast mode, font size — CSS classes `all-contrast` / `fs-*`, persisted in localStorage). It also sets `document.title` from the `Title` translation.
- **Styling** is the purchased HTML template, not React: Bootstrap, template CSS and a long chain of jQuery plugins are loaded globally as plain `<script>`/`<link>` tags from the root `index.html` / `public/assets/{css,js,plugins}`. `src/index.css` and inline styles add to it; antd and react-slick are also used in places. Changing layout usually means touching `public/assets/css/style.css` / `responsive.css`.
- **Design system (redesign, new code)**: tokens in `src/styles/tokens.css` (CSS custom properties only — colors, `Inter Variable` font via `@fontsource-variable/inter`, type scale × `--font-scale`, spacing, radius, shadows, z-index, motion) and base components in `src/ui` (`Container`, `Section`, `SectionHeading`, `Button`, `Badge`, `Grid`, `Card`), styled with CSS Modules (`*.module.css`) that use only the tokens. New components set `font-family`, margins and colors explicitly because the template CSS styles bare `h1–h6`, `p`, `a`, `button`. Use `--color-brand-600` for text/buttons on white (5.1:1); the template orange `--color-brand-500` is 3.1:1 on white and is for decoration or dark backgrounds only. Accessibility state reaches the tokens through `<html data-contrast="bw">` and `data-font-scale="1|2|3"`, set by `useA11yAttributes` in `App.jsx`. Dev-only `/ui` route (`Pages/UiKit.jsx`, not in the production bundle) shows all tokens and components. The template's `html{overflow:hidden}` / `html.overflow` rules can stop `position: sticky` from working (seen on the `/ui` toolbar, not investigated further).
- **Effects**: never pass an `async` function to `useEffect` — React 18 calls the returned Promise as cleanup and the whole app crashes when the effect re-runs. Wrap async work in an inner IIFE.
- **Static (non-API) content** lives in `src/components/SliderData.js` (departments, chief engineers with long HTML bios) and `UsefulResourcesData.js`.
- **Certificates**: `DownloadCertificateForm` looks up by PINFL (`/api/certificate/...`) and generates a PDF with jsPDF using DejaVu fonts (`utills/loadFonts.js`, `public/fonts`) so Uzbek letters render.

## Languages (important)

Four languages: `ru`, `en`, `uz` (Uzbek **Cyrillic**), `oz` (Uzbek **Latin**, new 2026 alphabet: Ö Ğ Ş Ç ʼ instead of oʻ gʻ sh ch ').

- UI strings: `public/assets/locales/<lng>/translation.json`, loaded over HTTP by i18next-http-backend (`src/i18next.js`). The current language is stored in the `i18next` cookie, and components read it directly as `getCookie.i18next` (from context) rather than via `i18n.language`.
- API objects carry every language as suffixed fields: `title_ru/_uz/_oz/_en`, `anons_*`, `text_*` (HTML), `category.name_*`. Components pick the field with ternary chains on `getCookie.i18next`.
- The backend still stores the old Latin script and many name variants. **Every API field must go through `src/utills/newLatin.js` when rendered**: `toNewLatin(x.title_oz)` for `_oz` fields, `fixUzbekWords(x.title_en, "en")` (with the field's language) for `_en/_ru/_uz`. Static `oz` texts in the repo are already converted and should be written in the new alphabet directly.
- Company name is never translated and has a fixed form per language: en `JSC «ÖZLITINEFTGAZ»`, ru `АО «ÖZLITINEFTGAZ»`, uz `«ÖZLITINEFTGAZ» АЖ`, oz `«ÖZLITINEFTGAZ» AJ`. `fixCompanyName` in `newLatin.js` normalizes all backend variants (УзЛИТИнефтегаз, O’ZLITINEFGAZ, inline tags between name and form, etc.) and picks the form by the language of the surrounding sentence (untranslated Russian text inside an `_en` field keeps `АО «…»`).
- `newLatin.js` must leave HTML tags, entities, URLs and e-mails untouched — some API texts contain huge base64 `<img>` tags. When changing it, re-check against all API data (download `/api/category/all/sort` and `/api/blog/all/<id>?page=&pageSize=&isText=true` for every category) for: unchanged tags/URLs, no duplicated forms (`AJ AJ`), English/Russian words not altered.
