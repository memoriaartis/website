const SUBJECTS = {
  "savoir-faire": "Documenter un savoir-faire",
  partenariat: "Proposer un partenariat",
  soutien: "Soutenir le projet",
  autre: "Autre demande",
};
const MAX_BYTES = 32768;
const emailValid = (value) => typeof value === "string" && value.length <= 254
  && /^[^\s@<>,;"\\]+@[^\s@<>,;"\\]+\.[^\s@<>,;"\\]+$/.test(value);

function deliveryFailureCode(error) {
  // Fixed categories only: never return the SMTP response, credentials,
  // recipient, message, error text or stack to the browser.
  const categories = {
    EAUTH: "delivery_authentication", ENOAUTH: "delivery_authentication",
    EDNS: "delivery_dns", ETIMEDOUT: "delivery_timeout",
    ECONNECTION: "delivery_connection", ESOCKET: "delivery_connection",
    ETLS: "delivery_tls", EREQUIRETLS: "delivery_tls",
    EENVELOPE: "delivery_rejected", EMESSAGE: "delivery_rejected",
    ECONFIG: "delivery_configuration",
  };
  if (typeof error?.code === "string" && Object.hasOwn(categories, error.code)) return categories[error.code];
  if (["TypeError", "ReferenceError", "NotSupportedError"].includes(error?.name)) return "delivery_runtime";
  return "delivery_failed";
}

async function readBody(request) {
  if (Number(request.headers.get("Content-Length")) > MAX_BYTES) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BYTES) { await reader.cancel(); throw new RangeError(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export async function handleContact(request, env, { sendMail, fetch: fetcher = fetch }) {
  const origin = request.headers.get("Origin");
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map(value => value.trim()).filter(Boolean);
  const allowed = origins.includes(origin);
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
  };
  const respond = (status, code) => Response.json({ ok: status === 200, code }, { status, headers });
  if (new URL(request.url).pathname !== "/contact") return respond(404, "not_found");
  if (!allowed) return respond(403, "origin");
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      ...headers, "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600",
    } });
  }
  if (request.method !== "POST") return respond(405, "method");
  if (!env.SMTP_PASSWORD || !env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY
      || !emailValid(env.CONTACT_EMAIL) || !env.CONTACT_RATE_LIMITER) {
    return respond(503, "unavailable");
  }
  try {
    const rate = await env.CONTACT_RATE_LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
    if (!rate.success) return new Response(JSON.stringify({ ok: false, code: "rate_limit" }), {
      status: 429, headers: { ...headers, "Retry-After": "60" },
    });
  } catch { return respond(503, "unavailable"); }
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return respond(415, "content_type");
  let data;
  try { data = await readBody(request); }
  catch (error) { return respond(error instanceof RangeError ? 413 : 400, "invalid_request"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) return respond(400, "invalid_request");
  // Reject honeypot submissions without claiming a message was delivered.
  if (data.website) return respond(400, "invalid_request");
  const singleLine = (value, max) => typeof value === "string" && value.trim().length > 0
    && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
  if (!singleLine(data.name, 120) || !emailValid(data.email)
      || !(typeof data.organisation === "string" && data.organisation.length <= 180
        && !/[\u0000-\u001f\u007f]/.test(data.organisation))
      || typeof data.subject !== "string" || !Object.hasOwn(SUBJECTS, data.subject)
      || typeof data.message !== "string" || !data.message.trim() || data.message.length > 6000
      || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(data.message)
      || typeof data.token !== "string" || !data.token || data.token.length > 2048) {
    return respond(400, "invalid_fields");
  }
  try {
    const verification = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: data.token }),
      signal: AbortSignal.timeout(10000),
    });
    if (!verification.ok) return respond(503, "verification_unavailable");
    const result = await verification.json();
    const hostnames = origins.map(value => new URL(value).hostname);
    if (!result.success || result.action !== "contact" || !hostnames.includes(result.hostname)) {
      return respond(400, "verification");
    }
  } catch { return respond(503, "verification_unavailable"); }
  try {
    const result = await sendMail({
      from: { name: "Memoria Artis — site web", address: env.CONTACT_EMAIL },
      to: env.CONTACT_EMAIL,
      replyTo: { name: data.name.trim(), address: data.email },
      subject: `[Memoria Artis] ${SUBJECTS[data.subject]}`,
      text: `Nom : ${data.name.trim()}\nE-mail : ${data.email}\nAtelier ou organisation : ${data.organisation.trim() || "Non renseigné"}\nSujet : ${SUBJECTS[data.subject]}\n\n${data.message.trim()}`,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    if (!result.accepted?.some(address => String(address).toLowerCase() === env.CONTACT_EMAIL.toLowerCase())) {
      return respond(502, "delivery_rejected");
    }
  } catch (error) { return respond(502, deliveryFailureCode(error)); }
  return respond(200, "sent");
}
