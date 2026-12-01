// Dashboard deployments use Cache API counters without an extra binding.
// Counters are approximate and local to a Cloudflare location, not a global quota.
export function createCacheRateLimiter(origin, cache, now = Date.now) {
  return {
    async limit({ key }) {
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
      const identifier = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
      const bucket = Math.floor(now() / 60000);
      const cacheKey = new Request(`${origin}/.contact-rate/${identifier}/${bucket}`);
      const existing = await cache.match(cacheKey);
      const count = existing ? Number(await existing.text()) : 0;
      if (!Number.isInteger(count) || count < 0) throw new Error("Invalid rate counter");
      if (count >= 5) return { success: false };
      await cache.put(cacheKey, new Response(String(count + 1), {
        headers: { "Cache-Control": "max-age=60", "Content-Type": "text/plain" },
      }));
      const stored = await cache.match(cacheKey);
      if (!stored || Number(await stored.text()) < count + 1) throw new Error("Rate counter unavailable");
      return { success: true };
    },
  };
}
