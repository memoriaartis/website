# Memoria Artis contact handler

This is a separate Cloudflare Worker. The website remains on GitHub Pages; domain DNS and the mailbox remain at Infomaniak. The Worker submits messages through `mail.infomaniak.com:465` with implicit TLS and certificate validation. It does not use Cloudflare Email Routing or Email Sending, so no mail or nameserver DNS changes are needed.

The transport uses `cloudflare:sockets` to open a native TLS connection to the mail hostname, then gives Nodemailer an encrypted stream for SMTP. This bypasses Node DNS and STARTTLS compatibility problems without replacing the hostname with an IP or weakening certificate validation. Delivery errors expose only fixed diagnostic categories such as `delivery_authentication`, `delivery_connection` or `delivery_tls`; raw errors, SMTP responses, credentials and submitted content are never returned or logged.

## Current installation

The public website uses `https://memoria-artis-contact.gregoire-fc9.workers.dev/contact`. The dashboard bundle is deployed manually, and the owner confirmed receipt of a form message at `info@memoriaartis.ch` on 1 December 2026. The Turnstile secret and dedicated mailbox password remain in Cloudflare secrets.

GitHub Actions builds and checks the static site, runs the contact tests and validates the Worker bundle. It publishes only `_site/`; pushing Worker source to GitHub does not deploy it to Cloudflare. For future Worker changes, generate and deploy a fresh dashboard bundle or use an account login with permission to deploy Worker scripts.

## Deployment

1. Run `npm ci` in this directory, then `npm test` and `npm run build` (a dry run only).
2. Sign in with `npx wrangler login` using the intended Cloudflare account. This is account access for the handler, separate from the website's hosting.
3. Create a Turnstile widget for `memoriaartis.ch`, `www.memoriaartis.ch` and, if used, `memoriaartis.github.io`. Put its **public site key** in `wrangler.jsonc` as `TURNSTILE_SITE_KEY`. Keep `ALLOWED_ORIGINS` limited to the actual site origins. This form uses Turnstile action `contact` and validates both action and hostname.
4. Generate a dedicated IMAP/SMTP application password for `info@memoriaartis.ch` in Infomaniak. This is separate from the Infomaniak account login password. Enter it directly into a Cloudflare secret; do not put it in chat, source files or shell command arguments.
5. Run `npm run deploy`. The handler fails closed until secrets are set. In the Cloudflare Worker dashboard, add encrypted secrets `SMTP_PASSWORD` (the generated mail password) and `TURNSTILE_SECRET_KEY` (the widget's private key). Alternatively use the interactive prompts `npx wrangler secret put SMTP_PASSWORD` and `npx wrangler secret put TURNSTILE_SECRET_KEY`; values must never be passed as command arguments or written to logs.
6. Use the returned Worker URL plus `/contact` as `contactEndpoint`, and the same public Turnstile site key as `turnstileSiteKey`, in the root `site.config.json`. Keep these blank until real delivery is tested. An isolated review build may use `CONTACT_ENDPOINT` and `TURNSTILE_SITE_KEY` environment variables instead, without activating the published form.
7. Submit a labelled test from the review build, confirm receipt in the Infomaniak inbox and verify Reply-To, then build/check and publish the static site. No confirmation mail is sent to the visitor.

No real credentials are included in the repository. `.dev.vars`, `.dev.vars.*`, `.wrangler/`, `node_modules/` and `dist/` are ignored. GitHub Pages publishes only `_site/`, which contains none of this Worker code or its secrets. The address, handler URL and Turnstile site key are public configuration.

## Dashboard installation

For manual installation, run `npm run build:dashboard`. This generates the self-contained paste file `dist/dashboard/contact-worker.js` from the same handler and the public settings in `wrangler.jsonc`; it contains no credential values. Create the Worker in the dashboard, set its compatibility date to `2026-12-01` with `nodejs_compat`, then replace the starter module in Edit code with this file and deploy. Keep `SMTP_PASSWORD` and `TURNSTILE_SECRET_KEY` in encrypted Worker secrets. Public settings are embedded in this variant, so no additional variables need to be entered manually.

The dashboard variant supplies a Cache API rate limiter when no native rate-limit binding exists. It uses short-lived hashed IP counters, approximately five requests per minute per Cloudflare location. Cache eviction and concurrent requests make this an approximate abuse control, not a strict quota. It verifies that counters can be stored and fails closed if caching is unavailable; dashboard editor previews do not provide functional caching. Check the deployed public URL, including six invalid POST requests to verify that the sixth receives HTTP 429, before enabling the website form. These requests must not deliver mail. Normal Wrangler deployments continue to use the native rate-limit binding.

## Behaviour and limits

Only `POST /contact` from an allowed browser origin is accepted. A 32 KiB streaming request limit, field limits, fixed sender/recipient, plain-text messages and server-side Turnstile validation protect the SMTP submission. A filled honeypot is rejected. The Cloudflare rate-limit binding allows approximately five requests per minute per IP and per Cloudflare location; it is not a strict global quota. Validation, verification, service availability and SMTP failures return errors without clearing the visitor's message or reporting success. Credentials and submitted content are never logged by application code; Worker observability is disabled in the supplied configuration.

The unauthenticated local tests mock the mail transport and Turnstile; they send no messages. The dry run validates the actual Nodemailer/Worker bundle, but real SMTP delivery and Turnstile still require an authenticated deployment and an inbox check.

References: [Infomaniak SMTP and application passwords](https://www.infomaniak.com/en/support/faq/2427/sync-your-emails-across-all-your-devices), [Nodemailer supported runtimes](https://github.com/nodemailer/nodemailer#supported-runtimes), [Cloudflare native TCP and TLS sockets](https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/), [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Workers rate-limit scope](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
