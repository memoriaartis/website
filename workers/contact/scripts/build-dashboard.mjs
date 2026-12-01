import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8"));
const tempDir = path.join(root, ".wrangler/dashboard");
const outputDir = path.join(root, "dist/dashboard");
fs.mkdirSync(tempDir, { recursive: true });
fs.writeFileSync(path.join(tempDir, "dashboard-worker.mjs"), `
import worker from "../../src/index.mjs";
import { createCacheRateLimiter } from "../../src/cache-rate-limiter.mjs";
const publicSettings = ${JSON.stringify(config.vars)};
export default {
  fetch(request, bindings, context) {
    const env = { ...publicSettings, ...bindings };
    env.CONTACT_RATE_LIMITER ||= createCacheRateLimiter(new URL(request.url).origin, caches.default);
    return worker.fetch(request, env, context);
  }
};
`);
const dashboardConfig = { ...config, main: path.join(tempDir, "dashboard-worker.mjs") };
delete dashboardConfig.ratelimits;
fs.writeFileSync(path.join(tempDir, "wrangler.jsonc"), JSON.stringify(dashboardConfig, null, 2));
execFileSync(process.execPath, [
  path.join(root, "node_modules/wrangler/bin/wrangler.js"), "deploy", "--dry-run",
  "--config", path.join(tempDir, "wrangler.jsonc"), "--outdir", outputDir, "--minify",
], { cwd: root, stdio: "inherit" });
const bundle = fs.readFileSync(path.join(outputDir, "dashboard-worker.js"), "utf8")
  .replace(/^\/\/# sourceMappingURL=.*$/gm, "");
fs.writeFileSync(path.join(outputDir, "contact-worker.js"), bundle);
console.log(`Dashboard paste file: ${path.join(outputDir, "contact-worker.js")}`);
