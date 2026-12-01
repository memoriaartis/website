import { test } from "node:test";
import assert from "node:assert/strict";
import { handleContact } from "../src/handler.mjs";

const valid = {
  name: "Personne de métier", email: "visiteur@example.com", organisation: "Atelier",
  subject: "savoir-faire", message: "Une proposition de documentation.\nAvec plusieurs lignes.",
  website: "", token: "test-token",
};
function fixture(options = {}) {
  const sent = [];
  const env = {
    ALLOWED_ORIGINS: "https://memoriaartis.ch", CONTACT_EMAIL: "info@memoriaartis.ch",
    SMTP_PASSWORD: "test-only", TURNSTILE_SECRET_KEY: "test-only", TURNSTILE_SITE_KEY: "test-only",
    CONTACT_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ...options.env,
  };
  const dependencies = {
    fetch: async () => Response.json({ success: true, hostname: "memoriaartis.ch", action: "contact", ...options.verification }),
    sendMail: async message => { sent.push(message); return options.delivery ?? { accepted: [env.CONTACT_EMAIL] }; },
    ...options.dependencies,
  };
  const run = (changes = {}, requestOptions = {}) => handleContact(new Request("https://contact.example/contact", {
    method: "POST",
    headers: { Origin: "https://memoriaartis.ch", "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
    body: JSON.stringify({ ...valid, ...changes }),
    ...requestOptions,
  }), env, dependencies);
  return { sent, env, run, dependencies };
}

test("accepts only SMTP-accepted mail; pins sender and recipient, and sets visitor Reply-To", async () => {
  const { run, sent } = fixture();
  const response = await run({ to: "attacker@example.com", from: "attacker@example.com" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, code: "sent" });
  assert.equal(sent[0].to, "info@memoriaartis.ch");
  assert.equal(sent[0].from.address, "info@memoriaartis.ch");
  assert.equal(sent[0].replyTo.address, valid.email);
  assert.match(sent[0].text, /Avec plusieurs lignes/);
  assert.equal(sent[0].html, undefined);
});

test("rejects malformed data, header injection and unknown subjects before verification or mail", async () => {
  const { run, sent } = fixture({ dependencies: { fetch: () => { throw new Error("must not verify invalid data"); } } });
  for (const changes of [
    { name: "" }, { name: "Test\r\nBcc: other@example.com" },
    { email: "test@example.com\r\nBcc: other@example.com" }, { subject: "__proto__" },
    { subject: ["autre"] }, { organisation: "x".repeat(181) },
    { message: " " }, { message: "x".repeat(6001) }, { token: "" }, { website: "bot.example" },
  ]) assert.equal((await run(changes)).status, 400);
  assert.equal(sent.length, 0);
});

test("rejects untrusted origins and handles preflight without sending", async () => {
  const { env, dependencies, sent } = fixture();
  const denied = await handleContact(new Request("https://contact.example/contact", {
    method: "POST", headers: { Origin: "https://attacker.example" },
  }), env, dependencies);
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
  const preflight = await handleContact(new Request("https://contact.example/contact", {
    method: "OPTIONS", headers: { Origin: "https://memoriaartis.ch" },
  }), env, dependencies);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "https://memoriaartis.ch");
  assert.equal(sent.length, 0);
});

test("fails closed if any required service or secret is unavailable", async () => {
  for (const field of ["SMTP_PASSWORD", "TURNSTILE_SECRET_KEY", "TURNSTILE_SITE_KEY", "CONTACT_RATE_LIMITER"]) {
    const { run, sent } = fixture({ env: { [field]: "" } });
    assert.equal((await run()).status, 503);
    assert.equal(sent.length, 0);
  }
});

test("enforces rate limits before verification or sending", async () => {
  const { run, sent } = fixture({ env: { CONTACT_RATE_LIMITER: { limit: async () => ({ success: false }) } } });
  const response = await run();
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.equal(sent.length, 0);
});

test("caps actual body bytes, including when Content-Length is absent", async () => {
  const { run, sent } = fixture();
  const response = await run({}, { body: JSON.stringify({ ...valid, message: "x".repeat(40000) }) });
  assert.equal(response.status, 413);
  assert.equal(sent.length, 0);
});

test("rejects invalid JSON and unsupported content types", async () => {
  const { run, sent } = fixture();
  assert.equal((await run({}, { body: "{" })).status, 400);
  assert.equal((await run({}, { body: "null" })).status, 400);
  assert.equal((await run({}, { headers: { Origin: "https://memoriaartis.ch", "Content-Type": "text/plain" } })).status, 415);
  assert.equal(sent.length, 0);
});

test("requires a valid Turnstile result for this hostname and action", async () => {
  for (const verification of [{ success: false }, { hostname: "attacker.example" }, { action: "login" }]) {
    const { run, sent } = fixture({ verification });
    assert.equal((await run()).status, 400);
    assert.equal(sent.length, 0);
  }
});

test("Turnstile outages never send mail", async () => {
  const { run, sent } = fixture({ dependencies: { fetch: async () => { throw new Error("outage"); } } });
  assert.equal((await run()).status, 503);
  assert.equal(sent.length, 0);
});

test("SMTP rejection and errors never produce success or expose credentials", async () => {
  for (const options of [
    { delivery: { accepted: [], rejected: ["info@memoriaartis.ch"] }, expectedCode: "delivery_rejected" },
    { dependencies: { sendMail: async () => { throw new Error("secret transport details"); } } },
  ]) {
    const { run } = fixture(options);
    const response = await run();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { ok: false, code: options.expectedCode ?? "delivery_failed" });
  }
});

test("mail diagnostics distinguish authentication, networking and TLS without exposing error details", async () => {
  for (const [code, expectedCode] of [
    ["EAUTH", "delivery_authentication"], ["EDNS", "delivery_dns"],
    ["ESOCKET", "delivery_connection"], ["ETIMEDOUT", "delivery_timeout"],
    ["ETLS", "delivery_tls"], ["EENVELOPE", "delivery_rejected"],
    ["ECONFIG", "delivery_configuration"], ["untrusted-private-value", "delivery_failed"],
  ]) {
    const { run } = fixture({ dependencies: { sendMail: async () => {
      throw Object.assign(new Error("private password and message"), {
        code, response: "private SMTP response", command: "private command",
      });
    } } });
    const response = await run();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { ok: false, code: expectedCode });
  }
});
