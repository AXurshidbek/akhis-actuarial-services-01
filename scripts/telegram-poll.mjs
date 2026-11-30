// Local development only: receives Telegram updates by long polling and
// forwards each one to the local webhook endpoint, exactly as Telegram would
// (including the secret header). Use it instead of a public webhook while
// running the site locally with `npm run dev:worker`.
//
//   npm run telegram:poll                       # -> http://localhost:8787
//   npm run telegram:poll -- http://localhost:8080
//
// Telegram allows either a webhook or polling, not both: this script stops if
// a webhook is set (remove it with `npm run telegram:webhook -- delete`).
import process from "node:process";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
const base = (process.argv[2] ?? "http://localhost:8787").replace(/\/+$/, "");
const target = `${base}/api/telegram/webhook`;
const apiBase = (process.env.TELEGRAM_API_BASE_URL?.trim() || "https://api.telegram.org").replace(
  /\/+$/,
  "",
);

if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
if (!secret) throw new Error("TELEGRAM_WEBHOOK_SECRET is not set");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, params = {}) {
  const res = await fetch(`${apiBase}/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  const body = await res.json().catch(() => ({}));
  if (!body.ok) throw new Error(`${method} failed: ${body.description ?? `HTTP ${res.status}`}`);
  return body.result;
}

const webhook = await call("getWebhookInfo");
if (webhook.url) {
  console.error(
    `A webhook is set (${webhook.url}); Telegram won't deliver updates to polling.\n` +
      "Remove it first: npm run telegram:webhook -- delete",
  );
  process.exit(1);
}

console.log(`Polling Telegram and forwarding updates to ${target} (Ctrl+C to stop)`);
let offset;
for (;;) {
  let updates;
  try {
    updates = await call("getUpdates", {
      offset,
      timeout: 30,
      allowed_updates: ["message", "edited_message"],
    });
  } catch (error) {
    console.error(`getUpdates: ${error.message}; retrying in 5s`);
    await sleep(5000);
    continue;
  }

  for (const update of updates) {
    // Retry until the local site accepts the update (it deduplicates).
    for (;;) {
      let status;
      try {
        const res = await fetch(target, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-telegram-bot-api-secret-token": secret,
          },
          body: JSON.stringify(update),
        });
        status = res.status;
      } catch {
        status = "unreachable";
      }
      console.log(`update ${update.update_id} -> ${status}`);
      if (typeof status === "number" && status < 500) break; // handled, or rejected for good
      await sleep(3000);
    }
    offset = update.update_id + 1;
  }
}
