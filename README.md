# Memoria Artis

French static website built with [Eleventy](https://www.11ty.dev/) and npm. No remote fonts, trackers or server application are required. Local and GitHub Pages preview builds keep search indexing disabled. No photograph, publisher identity or public contact address has been invented.

## Setup

```bash
npm ci
```

## Preview

```bash
npm run dev
```

Open `http://localhost:8080/fr/` on this machine, or `http://<your-lan-ip>:8080/fr/` from a phone on the same network (the dev server listens on `0.0.0.0`). Stop with Ctrl+C. Generated links and assets are relative so the same build also works under a project Pages mount such as `/website/`.

```bash
npm run build
npm run check
```

`npm run build` writes the site to `_site/`. `npm run check` verifies the generated French pages, internal links/assets at both the domain root and `/website/`, redirects, skip anchors, one H1 per page, editorial copy, three activities, two stages, five method steps, diagram content, photo slots and the configured contact mode. `npm run test:contact` tests delivery validation and client failure/success handling without sending email.

## Change words

1. Edit the Markdown pages in `src/fr/` (`index.md`, `le-projet.md`, `notre-demarche.md`, `contact.md`, …).
2. Page copy uses standard Markdown and YAML front matter. Keep the existing front-matter keys (`heading`, `intro`, `activities`, CTAs, image slot ids, …) so the layouts keep working.
3. Shared navigation, footer and form wording live in `src/_data/ui.json`. The illustrative diagram is in `src/_data/example.json`.
4. Run `npm run build` (or keep `npm run dev` running). Do not edit generated HTML in `_site/` directly.

Layouts live in `src/_includes/layouts/`. `src/assets/site.css` controls appearance; `src/assets/site.js` controls the menu, preview validation and subject preselection. Content remains readable and navigation remains available without JavaScript.

## Typography

Headings and the wordmark use Newsreader Regular. Body text and navigation use Manrope Regular, Medium and Semibold. The Latin WOFF2 subsets include French accents and are served locally from `src/assets/fonts/`; visitors make no requests to a font service. Both families use the SIL Open Font License, included alongside the font files. Fontsource packages are pinned to version 5.2.8 for these assets.

The homepage pairs text with an unobscured workshop photograph. Factual annotations and leader lines appear on the photographs and remain anchored to the same image details as the crop changes with screen size. Credits appear beneath the images; crop positions are controlled by the image records below.

## Logo and icons

The supplied transparent Memoria Artis logo is centred and resized to `src/assets/brand/logo.png` (256 × 256), preserving the artwork. It accompanies the name in the header and footer. The homepage header displays it in white over the photograph through CSS; light backgrounds use the original black mark. Its empty alt text avoids repeating the adjacent association name.

All pages, including the entry redirect, share `src/_includes/favicons.njk`: a 16/32/48 px ICO at `/favicon.ico`, PNG icons at 32 and 192 px, and a 180 px Apple touch icon. These icons use a white background for visibility in light and dark browser chrome. Keep their links relative through the existing Eleventy URL transform so project hosting under `/website/` works too.

## Replace image areas

The seven photo slots have a defined editorial role and proportions. In a working preview, they show a short brief on a stone surface. In a production build, missing images disappear and the layout becomes a clean text composition, with no empty frames or provisional captions. The planning descriptions never become alt text or captions. See `PHOTOGRAPHIES.md` for the complete list.

1. Put an optimised photograph in `src/assets/`, using a simple filename (for example `atelier-bois.webp`).
2. In `src/_data/images.json`, complete its `src` (`/assets/atelier-bois.webp`), original `source`, written `permission`, displayed `credit`, actual `width` and `height`, French `alt` after inspecting the image, and optional factual `caption`. Adjust `focalPoint` and `focalPointMobile`, such as `50% 40%`, independently. `ratio` and `ratioMobile` define the frame proportions, such as `4 / 5`.
3. Keep permission/source records and the internal `brief` in this source file; only the approved caption, image credit and alt text are rendered with a real photograph. Do not put personal information or private documents into `src/assets/`.
4. Rebuild and inspect the crop on mobile. The hero loads promptly; other images load lazily.

To inspect the final typography when images are missing, without supplying fake publisher/contact details:

```bash
npm run build:layout-preview
```

This remains a non-indexable preview with the current contact/legal notices. It is not a production build. The real production build also omits missing images, and still requires the verified launch information below.

## Configure contact

The approved address is `info@memoriaartis.ch`. With only `contactEmail` configured, the contact page shows a working email link. It loads no form delivery script or Turnstile. With no contact address configured, the review form remains disabled and cannot show delivery success.

The full form uses the separate Cloudflare Worker in [`workers/contact/`](workers/contact/README.md), with Infomaniak SMTP for delivery. The static site stays on GitHub Pages; DNS and the mailbox stay at Infomaniak. Once the Worker is deployed, its secrets are configured and delivery is tested, set the public `contactEndpoint` and `turnstileSiteKey` together in `site.config.json` and rebuild. `CONTACT_ENDPOINT` and `TURNSTILE_SITE_KEY` can override those public settings for a separate review build.

The form is now enabled, and the owner confirmed receipt at `info@memoriaartis.ch` on 1 December 2026. Delivery uses native Cloudflare TLS sockets to Infomaniak on port 465. The confidentiality notice describes the current hosting, form protection, mail handling and data request process. Worker deployment remains separate from GitHub Pages; see the handler README for dashboard updates.

Before running `npm run test:contact` locally, install the handler dependencies with `npm ci --prefix workers/contact`. GitHub Actions installs both dependency sets, checks the generated site, runs the contact tests and builds the Worker without deploying it.

The Worker validates fields and request sizes, checks the honeypot and Turnstile server-side, and rate-limits requests. It sends only from/to the approved mailbox and uses the visitor's validated address as Reply-To. Failures preserve entered text; success requires SMTP acceptance. The direct email link remains available beside the active form. The privacy page describes Cloudflare form processing only when the form is configured.

**Credentials belong only in Cloudflare Worker secrets:** `SMTP_PASSWORD` and `TURNSTILE_SECRET_KEY`. Never put them in `site.config.json`, browser JavaScript, GitHub Pages, or the repository. Local `.dev.vars` and `.wrangler/` files are ignored. GitHub Actions uploads only `_site/`; Worker source and credentials are not part of that output.

## Before a public release

Complete the checklist in `LAUNCH-CHECKLIST.md`. In `site.config.json`, supply the approved production origin, contact email, publisher name, public correspondence address and real hosting provider/contact. Complete `src/fr/confidentialite.md` for the actual email and hosting setup, then set `privacyApproved` to `true` after review. Do not add private addresses without explicit approval.

```bash
npm run build:production
```

The public build stops when required details are missing. It emits canonical URLs, a sitemap with configured routes and indexable robots rules. Preview builds emit `noindex` and `Disallow: /`. The origin must be an HTTPS origin such as the actual production domain, with no path. No alternate-language metadata is emitted for nonexistent translations.

Deploy **only the contents of `_site/`**. Do not upload this entire repository: it includes internal source/configuration and launch notes. `/` redirects consistently to `/fr/` using an HTML redirect and fallback link; configure an equivalent HTTP 302/301 redirect on the chosen host when available.

## GitHub Pages

Pushing to `main` runs `.github/workflows/pages.yml`: install with npm, build the preview site, run checks, then publish `_site/` with GitHub Actions. In the repository settings, set Pages to **GitHub Actions**. Until launch details are confirmed, the workflow publishes the non-indexable preview build (`npm run build`). Switch the workflow to `npm run build:production` only after `site.config.json` and the privacy notice are approved.

## Add a language later

Duplicate the `src/fr/` pages under another locale folder with translated slugs and front matter. Add matching UI/image/example data files, then link equivalent pages with a language switcher and language-alternate metadata only after all translations exist. French remains the default `/` destination.

## Repository layout

```text
src/fr/                  Page content (Markdown + YAML front matter)
src/_includes/layouts/   Page layouts
src/_data/               UI strings, routes, images, example diagram
src/assets/              CSS, JS and future photographs
scripts/check.mjs        Post-build verification
site.config.json         Launch configuration (email, origin, publisher)
_site/                   Generated output (not committed)
```
