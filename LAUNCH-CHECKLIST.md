# Private launch handover — do not deploy this file

- [x] Confirm a working public email address: `info@memoriaartis.ch`, configured in `site.config.json`.
- [ ] Confirm the publisher identity and legal status; use only verified claims.
- [ ] Supply a correspondence address explicitly approved for publication.
- [x] Confirm the production domain `https://memoriaartis.ch` and GitHub Pages hosting; record the domain and GitHub support contact in `site.config.json`.
- [ ] Finalise the publication details and review the privacy notice before enabling `privacyApproved`. The notice now covers GitHub Pages, Cloudflare Turnstile and form processing, Infomaniak mail, technical logs, processing locations, retention criteria and data requests.
- [ ] Supply approved photographs following `PHOTOGRAPHIES.md`. Record source, permission, credit, optional caption, dimensions, reviewed alt text and desktop/mobile focal points in `src/_data/images.json`. Missing photographs are omitted in production; a clean typography-led layout can remain.
- [x] Review the current preview at 360, 390, 768 and 1440 pixels in Edge: no horizontal overflow, broken images or relevant console errors. Review actual photographic crops after assets are supplied.
- [x] Check keyboard navigation, visible focus, Enter/Tab/Escape menu behaviour, all three subject query values and an unknown value, inline validation, retained text, and no-JavaScript readability.
- [x] Implement the separate Cloudflare form endpoint and confirm delivery to the Infomaniak inbox. Owner confirmed receipt on 1 December 2026.
- [ ] Build with `npm run build:production`; check canonical origin, sitemap and robots rules.
- [ ] Deploy only after the owner gives deployment instructions. Publish only `_site/` contents (GitHub Actions does this from `main`); keep source and this checklist private.
