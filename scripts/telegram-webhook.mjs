// Registers, inspects or removes the Telegram webhook for this site.
//
//   npm run telegram:webhook -- set https://your-domain.uz
//   npm run telegram:webhook -- info
//   npm run telegram:webhook -- delete
//
// Reads TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET from the environment
// (e.g. `node --env-file=.env ...`). The token is never printed.
import process from "node:process";

const WEBHOOK_PATH = "/api/telegram/webhook";
const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
const [command, siteUrl] = process.argv.slice(2);

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function call(method, params = {}) {
  let res;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
    });
  } catch {
    fail(`${method}: network error reaching api.telegram.org`);
  }
  const body = await res.json().catch(() => ({}));
  if (!body.ok) fail(`${method} failed: ${body.description ?? `HTTP ${res.status}`}`);
  return body.result;
}

if (!token) fail("TELEGRAM_BOT_TOKEN is not set");

if (command === "set") {
  if (!secret || !/^[A-Za-z0-9_-]{16,256}$/.test(secret)) {
    fail("TELEGRAM_WEBHOOK_SECRET must be 16-256 characters of A-Z, a-z, 0-9, _ or -");
  }
  if (!siteUrl?.startsWith("https://")) fail("Usage: set https://your-domain (HTTPS is required)");
  const url = new URL(WEBHOOK_PATH, siteUrl).toString();
  await call("setWebhook", {
    url,
    secret_token: secret,
    allowed_updates: ["message", "edited_message"],
    max_connections: 10,
  });
  console.log(`Webhook set to ${url}`);
} else if (command === "info") {
  const info = await call("getWebhookInfo");
  console.log(
    JSON.stringify(
      {
        url: info.url,
        pending_update_count: info.pending_update_count,
        last_error_date:
          info.last_error_date && new Date(info.last_error_date * 1000).toISOString(),
        last_error_message: info.last_error_message,
        allowed_updates: info.allowed_updates,
      },
      null,
      2,
    ),
  );
} else if (command === "delete") {
  await call("deleteWebhook", { drop_pending_updates: false });
  console.log("Webhook deleted");
} else {
  fail("Usage: telegram-webhook.mjs <set https://your-domain | info | delete>");
}
