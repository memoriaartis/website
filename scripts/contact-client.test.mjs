import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../src/assets/contact.js", import.meta.url), "utf8");
function clientFixture(delivery) {
  const button = { textContent: "Envoyer", disabled: true };
  const status = { textContent: "", focus() {} };
  let submit, script, callbacks, resetCount = 0, widgetResets = 0;
  const values = new Map(Object.entries({ name: "Artisan", email: "visiteur@example.com", organisation: "Atelier", subject: "autre", message: "Texte à conserver", website: "" }));
  const form = {
    dataset: { sitekey: "public-key", sending: "Envoi…", success: "Envoyé", failure: "Échec", rateLimit: "Attendre", verificationError: "Vérifier" },
    action: "https://contact.example/contact",
    querySelector: selector => selector === "[type=submit]" ? button : selector === "[role=status]" ? status : {},
    querySelectorAll: () => [], reportValidity: () => true,
    setAttribute() {}, removeAttribute() {},
    addEventListener: (_event, handler) => { submit = handler; },
    reset: () => { resetCount++; values.clear(); },
  };
  vm.runInNewContext(source, {
    document: { querySelector: () => form, createElement: () => (script = {}), head: { append() {} } },
    window: { turnstile: { render: (_element, options) => { callbacks = options; return "widget"; }, reset: () => { widgetResets++; } } },
    FormData: class { get(key) { return values.get(key); } },
    fetch: delivery, AbortSignal,
  });
  return {
    button, status, values,
    load: () => script.onload(), failLoad: () => script.onerror(),
    verify: () => callbacks.callback("valid-token"),
    submit: () => submit({ preventDefault() {} }),
    resetCount: () => resetCount, widgetResets: () => widgetResets,
  };
}

test("failed mail delivery preserves all entered values and resets verification", async () => {
  const client = clientFixture(async () => Response.json({ ok: false, code: "delivery_failed" }, { status: 502 }));
  client.load(); client.verify();
  await client.submit();
  assert.equal(client.values.get("message"), "Texte à conserver");
  assert.equal(client.resetCount(), 0);
  assert.equal(client.status.textContent, "Échec");
  assert.equal(client.button.disabled, true);
  assert.equal(client.widgetResets(), 1);
});

test("only an explicit delivery acceptance clears the form and announces success", async () => {
  let body;
  const client = clientFixture(async (_url, options) => { body = JSON.parse(options.body); return Response.json({ ok: true, code: "sent" }); });
  client.load(); client.verify();
  await client.submit();
  assert.equal(body.message, "Texte à conserver");
  assert.equal(body.token, "valid-token");
  assert.equal(client.resetCount(), 1);
  assert.equal(client.status.textContent, "Envoyé");
  assert.equal(client.button.textContent, "Envoyer");
});

test("a successful HTTP response without mail acceptance cannot produce a success message", async () => {
  const client = clientFixture(async () => Response.json({ ok: true, code: "queued" }));
  client.load(); client.verify();
  await client.submit();
  assert.equal(client.resetCount(), 0);
  assert.equal(client.status.textContent, "Échec");
});

test("network failures preserve the message and a blocked widget keeps submission disabled", async () => {
  const client = clientFixture(async () => { throw new Error("network"); });
  client.load(); client.verify();
  await client.submit();
  assert.equal(client.values.get("message"), "Texte à conserver");
  assert.equal(client.status.textContent, "Échec");
  client.failLoad();
  assert.equal(client.button.disabled, true);
});
