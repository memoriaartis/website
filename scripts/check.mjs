import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = process.env.SITE_DIR
  ? path.resolve(process.env.SITE_DIR)
  : path.join(rootDir, "_site");

const routes = JSON.parse(fs.readFileSync(path.join(rootDir, "src/_data/routes.json"), "utf8"));
const images = JSON.parse(fs.readFileSync(path.join(rootDir, "src/_data/images.json"), "utf8"));
const config = JSON.parse(fs.readFileSync(path.join(rootDir, "site.config.json"), "utf8"));
const contactEndpoint = process.env.CONTACT_ENDPOINT ?? config.contactEndpoint;

// GitHub Pages must contain only public website files, never the mail handler.
for (const entry of fs.readdirSync(siteDir, { recursive: true })) {
  const relative = String(entry).replaceAll("\\", "/");
  assert(!/(^|\/)(workers|node_modules|\.wrangler)(\/|$)|(^|\/)\.dev\.vars|(^|\/)site\.config\.json$/.test(relative),
    `Private backend/configuration found in published output: ${relative}`);
  const assetPath = path.join(siteDir, entry);
  if (/\.(html|js|json|txt|map)$/.test(relative) && fs.statSync(assetPath).isFile()) {
    const assetText = fs.readFileSync(assetPath, "utf8");
    assert(!/SMTP_PASSWORD|TURNSTILE_SECRET_KEY/.test(assetText), `Backend secret configuration exposed: ${relative}`);
  }
}

const expectedCopy = {
  home: [
    "Préserver les savoir-faire artisanaux",
    "Memoria Artis préserve les savoir-faire artisanaux et industriels en les documentant pour qu’on puisse les comprendre et les transmettre.",
    "Un fonds documentaire sur les savoir-faire",
    "Memoria Artis documente ce que les artisans et les professionnels de l’industrie ont mis au point au fil des années",
    "Des métiers à découvrir",
    "En préparation",
    "Un annuaire par savoir-faire et une carte",
    "Des portraits et des visites filmées d’atelier",
    "Nous signaler un savoir-faire",
  ],
  project: [
    "Une mémoire des savoir-faire",
    "Quand une machine est retirée du service ou qu’une personne expérimentée quitte l’atelier, une partie du savoir-faire peut se perdre. Le fonds documentaire conserve ce que l’expérience a appris aux professionnels, pour que d’autres puissent s’y référer et reprendre le relais.",
    "Comment nous organisons les documents",
    "Financer la documentation",
    "Contacter Memoria Artis",
  ],
  approach: [
    "De la documentation à l’archivage",
    "Avec les personnes de métier, nous choisissons ce qu’il faut garder",
    "Choisir le savoir-faire",
    "Préparer la documentation",
    "Recueillir les gestes et les explications",
    "Organiser les connaissances",
    "Conserver et préparer la consultation",
    "Nous signaler un savoir-faire",
  ],
  contact: [
    "Contactez-nous",
  ],
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, String.fromCharCode(0x2014))
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
}

function resolveLocal(fromPermalink, url, mount = "") {
  const pageUrl = new URL(`https://preview.invalid${mount}${fromPermalink}`);
  const resolved = new URL(url, pageUrl);
  assert(
    resolved.pathname.startsWith(`${mount}/`) || resolved.pathname === mount,
    `Link escapes hosting mount: ${url} from ${pageUrl}`,
  );
  let localPath = resolved.pathname.slice(mount.length);
  if (localPath.endsWith("/")) localPath += "index.html";
  return path.join(siteDir, localPath.replace(/^\//, ""));
}

let count = 0;
for (const [id, permalink] of Object.entries(routes)) {
  const file = path.join(siteDir, permalink.replace(/^\//, ""), "index.html");
  const html = fs.readFileSync(file, "utf8");

  assert((html.match(/<h1[ >]/g) || []).length === 1, `One H1 required: ${file}`);
  assert(html.includes("lang='fr'"), `French language missing: ${file}`);
  assert(html.includes("content='noindex, nofollow'"), `Preview indexing protection missing: ${file}`);
  assert(!html.includes("Implementation note"), `Internal notes exposed: ${file}`);
  assert(!html.includes("Consigne de r"), `Internal update instructions exposed: ${file}`);
  assert(!html.includes("Hello Gr"), `Old content remains: ${file}`);

  for (const asset of html.matchAll(/(?:href|src)='([^']+\.(?:css|js)(?:\?[^']*)?)'/g)) {
    const url = new URL(decodeEntities(asset[1]), `https://preview.invalid${permalink}`);
    if (url.origin !== "https://preview.invalid") continue;
    const assetFile = path.join(siteDir, url.pathname.replace(/^\//, ""));
    const expectedVersion = createHash("sha256").update(fs.readFileSync(assetFile)).digest("hex").slice(0, 12);
    assert(url.searchParams.get("v") === expectedVersion, `Unversioned or stale CSS/JS asset: ${asset[1]}`);
  }

  for (const match of html.matchAll(/(?:href|src)=['"]([^'"]+)['"]/g)) {
    const url = decodeEntities(match[1]);
    if (url.startsWith("#")) {
      assert(html.includes(`id='${url.slice(1)}'`), `Missing anchor: ${url}`);
      continue;
    }
    if (/^[a-z]+:/i.test(url) || url.startsWith("//")) continue;
    for (const mount of ["", "/website"]) {
      const targetFile = resolveLocal(permalink, url, mount);
      assert(
        fs.existsSync(targetFile),
        `Broken local URL: ${url} from ${permalink} (mount ${mount || "/"})`,
      );
      const fragment = new URL(url, `https://preview.invalid${mount}${permalink}`).hash;
      if (fragment && targetFile.endsWith(".html")) {
        const targetHtml = fs.readFileSync(targetFile, "utf8");
        const anchor = decodeURIComponent(fragment.slice(1));
        assert(targetHtml.includes(`id='${anchor}'`) || targetHtml.includes(`id="${anchor}"`),
          `Missing target anchor: ${url} from ${permalink}`);
      }
    }
  }

  if (expectedCopy[id]) {
    const rendered = stripTags(html);
    for (const text of expectedCopy[id]) {
      assert(rendered.includes(text), `Editorial copy missing on ${id}: ${text}`);
    }
  }

  count += 1;
}

const homeHtml = fs.readFileSync(path.join(siteDir, "fr/index.html"), "utf8");
assert((homeHtml.match(/<article>/g) || []).length === 2, "Home must have two public formats in preparation.");

const approach = fs.readFileSync(path.join(siteDir, "fr/notre-demarche/index.html"), "utf8");
const method = approach.match(/<ol class='steps'[^>]*>([\s\S]*?)<\/ol>/)?.[1] || "";
assert((method.match(/<li>/g) || []).length === 5, "Approach must have five method steps.");
assert(!approach.includes("class='knowledge-example'"), "The fictional example must remain removed.");

let planned = 0;
for (const [name, slot] of Object.entries(images)) {
  assert(slot.brief, `Missing photo direction: ${name}`);
  if (!slot.src) planned += 1;
}
const allPages = Object.values(routes)
  .map((permalink) =>
    fs.readFileSync(path.join(siteDir, permalink.replace(/^\//, ""), "index.html"), "utf8"),
  )
  .join("");
assert(
  (allPages.match(/data-preview-image=/g) || []).length === planned,
  "Photo slots must all appear in the review preview.",
);

const contact = fs.readFileSync(path.join(siteDir, "fr/contact/index.html"), "utf8");
if (config.contactEmail) {
  assert(!allPages.includes(config.contactEmail), "Plain contact email must not appear in initial page HTML.");
  const encodedEmail = Buffer.from(config.contactEmail, "utf8").toString("base64");
  for (const page of ["contact", "mentions-legales", "confidentialite"]) {
    const html = fs.readFileSync(path.join(siteDir, `fr/${page}/index.html`), "utf8");
    assert(html.includes(`data-email-reveal='${encodedEmail}'`), `Email reveal control missing on ${page}.`);
    assert(/<button[^>]*\bhidden\b[^>]*\bdata-email-reveal=/.test(html), `Email reveal control must wait for JavaScript on ${page}.`);
    assert(html.includes("<noscript><span>") && html.includes("[arobase]"), `No-JavaScript email fallback missing on ${page}.`);
  }
}
if (contactEndpoint || !config.contactEmail) {
  assert(contact.includes("type='submit' disabled"), "Form must stay disabled until verification is ready.");
  for (const subject of ["savoir-faire", "partenariat", "soutien", "autre"]) {
    assert(contact.includes(`value='${subject}'`), `Missing subject: ${subject}`);
  }
  for (const field of ["name", "email", "organisation", "subject", "message"]) {
    assert(contact.includes(`for='${field}'`), `Missing label: ${field}`);
  }
  if (contactEndpoint) {
    assert(contact.includes(`action='${contactEndpoint}'`), "Configured endpoint missing.");
    assert(contact.includes("data-contact-form"), "Delivery handler missing.");
    assert(!contact.includes("onsubmit='return false'"), "Configured form is still blocked.");
    assert(!contact.includes("id='contact-notice'"), "Preview notice exposed on configured form.");
    assert(contact.includes("name='website'"), "Honeypot missing.");
    assert(/<div[^>]*\bhidden\b[^>]*\bdata-honeypot\b/.test(contact), "Honeypot must stay hidden without CSS.");
  }
} else {
  assert(!contact.includes("<form"), "Email-only mode must not show an unavailable form.");
  assert(!contact.includes("/assets/contact.js"), "Email-only mode must not load form delivery or Turnstile.");
  assert(!contact.includes("id='contact-notice'"), "Email-only mode must not show an unconfigured contact notice.");
}

const entry = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
const redirect = entry.match(/url=([^'"]+)/)?.[1];
for (const mount of ["", "/website"]) {
  const resolved = new URL(redirect, `https://preview.invalid${mount}/`);
  assert(resolved.pathname === `${mount}/fr/`, `Entry redirect escapes hosting mount: ${resolved}`);
}

console.log(
  `Passed: ${count} pages, links/assets at root and /website/, entry redirects, anchors, exact editorial copy, headings, contact labels and preview safety.`,
);
