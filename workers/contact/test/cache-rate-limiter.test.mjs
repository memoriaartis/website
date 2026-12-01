import { test } from "node:test";
import assert from "node:assert/strict";
import { createCacheRateLimiter } from "../src/cache-rate-limiter.mjs";

function fixture() {
  const entries = new Map();
  let time = 60000;
  const cache = {
    match: async request => entries.get(request.url)?.clone(),
    put: async (request, response) => { entries.set(request.url, response); },
  };
  return { entries, limiter: createCacheRateLimiter("https://worker.example", cache, () => time),
    advance: () => { time += 60000; } };
}
test("dashboard rate limiter blocks the sixth sequential request and allows the next minute", async () => {
  const { limiter, advance } = fixture();
  for (let i = 0; i < 5; i++) assert.equal((await limiter.limit({ key: "192.0.2.1" })).success, true);
  assert.equal((await limiter.limit({ key: "192.0.2.1" })).success, false);
  advance();
  assert.equal((await limiter.limit({ key: "192.0.2.1" })).success, true);
});
test("dashboard counters separate visitors and store only hashed keys with short expiry", async () => {
  const { limiter, entries } = fixture();
  await limiter.limit({ key: "192.0.2.1" });
  await limiter.limit({ key: "192.0.2.2" });
  assert.equal(entries.size, 2);
  for (const [key, response] of entries) {
    assert.equal(key.includes("192.0.2"), false);
    assert.equal(response.headers.get("Cache-Control"), "max-age=60");
    assert.equal(await response.clone().text(), "1");
  }
});
test("dashboard cache outages reject the check instead of bypassing limits", async () => {
  const limiter = createCacheRateLimiter("https://worker.example", {
    match: async () => { throw new Error("cache unavailable"); },
  });
  await assert.rejects(limiter.limit({ key: "192.0.2.1" }));
});
test("dashboard deployments fail closed when cache writes silently do nothing", async () => {
  const limiter = createCacheRateLimiter("https://worker.example", {
    match: async () => undefined, put: async () => {},
  });
  await assert.rejects(limiter.limit({ key: "192.0.2.1" }));
});
