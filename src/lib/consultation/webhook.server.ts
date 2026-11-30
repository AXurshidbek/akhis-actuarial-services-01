import type { DescribeError, Logger } from "./service.server";
import type { TelegramUpdate } from "./telegram.server";

const SECRET_HEADER = "x-telegram-bot-api-secret-token";
const MAX_BODY_BYTES = 1_000_000;

/** Compares two strings without short-circuiting on the first differing byte. */
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export interface WebhookOptions {
  /** TELEGRAM_WEBHOOK_SECRET; the endpoint refuses all requests while unset. */
  secret: string | undefined;
  processUpdate: (update: TelegramUpdate) => Promise<unknown>;
  logger: Logger;
  describeError: DescribeError;
}

/**
 * Verifies Telegram's secret-token header and dispatches the update.
 * Returns 200 once handled (including ignored updates) and 500 on internal
 * errors so Telegram redelivers; redelivery is safe because replies are
 * deduplicated in the database.
 */
export async function handleWebhookRequest(
  request: Request,
  opts: WebhookOptions,
): Promise<Response> {
  if (request.method !== "POST") return json(405, { ok: false });
  if (!opts.secret) {
    opts.logger.error("TELEGRAM_WEBHOOK_SECRET is not set; webhook disabled");
    return json(503, { ok: false });
  }
  const provided = request.headers.get(SECRET_HEADER) ?? "";
  if (!timingSafeEqual(provided, opts.secret)) return json(401, { ok: false });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return json(413, { ok: false });

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return json(400, { ok: false });
  }
  if (!update || typeof update.update_id !== "number") return json(400, { ok: false });

  try {
    await opts.processUpdate(update);
    return json(200, { ok: true });
  } catch (error) {
    opts.logger.error(`webhook update ${update.update_id} failed: ${opts.describeError(error)}`);
    return json(500, { ok: false });
  }
}
