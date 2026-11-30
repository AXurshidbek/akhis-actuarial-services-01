// Uploads the site's settings from .env to the deployed Worker as encrypted
// Cloudflare secrets (wrangler secret bulk, read from stdin — nothing is
// written to disk or printed). Run after the first `npm run deploy`.
//
//   npm run secrets:push
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import process from "node:process";

const KEYS = [
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_ADMIN_IDS",
  "TELEGRAM_WEBHOOK_SECRET",
  "EMAIL_HOST",
  "EMAIL_PORT",
  "EMAIL_HOST_USER",
  "EMAIL_HOST_PASSWORD",
  "EMAIL_USE_TLS",
  "EMAIL_USE_SSL",
  "DEFAULT_FROM_EMAIL",
  "EMAIL_SIGNATURE",
];
const REQUIRED = [
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_ADMIN_IDS",
  "TELEGRAM_WEBHOOK_SECRET",
  "EMAIL_HOST",
  "EMAIL_HOST_USER",
  "EMAIL_HOST_PASSWORD",
];

if (!existsSync(".output/server/wrangler.json")) {
  console.error("Run `npm run deploy` first (it creates the Worker and its config).");
  process.exit(1);
}
if (!existsSync(".env")) {
  console.error(".env not found in the project folder");
  process.exit(1);
}
process.loadEnvFile(".env");

const missing = REQUIRED.filter((k) => !process.env[k]?.trim());
if (missing.length) {
  console.error(`Missing in .env: ${missing.join(", ")}`);
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{16,256}$/.test(process.env.TELEGRAM_WEBHOOK_SECRET.trim())) {
  console.error("TELEGRAM_WEBHOOK_SECRET must be 16-256 characters of A-Z, a-z, 0-9, _ or -");
  process.exit(1);
}

const secrets = Object.fromEntries(
  KEYS.filter((k) => process.env[k]?.trim()).map((k) => [k, process.env[k].trim()]),
);
console.log(`Uploading ${Object.keys(secrets).length} secrets: ${Object.keys(secrets).join(", ")}`);

const result = spawnSync(
  "npx",
  ["wrangler", "secret", "bulk", "--config", ".output/server/wrangler.json"],
  { input: JSON.stringify(secrets), stdio: ["pipe", "inherit", "inherit"] },
);
process.exit(result.status ?? 1);
