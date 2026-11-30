import { describe, expect, it, vi } from "vitest";
import { handleWebhookRequest, timingSafeEqual } from "../webhook.server";
import { createLogger, describeError } from "./fakes";

const SECRET = "webhook-secret-0123456789";
const update = { update_id: 1, message: { message_id: 2, chat: { id: 3, type: "private" } } };

function request(
  headers: Record<string, string> = {},
  body: string = JSON.stringify(update),
  method = "POST",
) {
  return new Request("https://site.test/api/telegram/webhook", {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: method === "GET" ? undefined : body,
  });
}

function opts(
  processUpdate = vi.fn().mockResolvedValue("sent"),
  secret: string | undefined = SECRET,
) {
  return { secret, processUpdate, ...createLogger(), describeError };
}

describe("Telegram webhook endpoint", () => {
  it("processes updates carrying the correct secret token", async () => {
    const o = opts();
    const res = await handleWebhookRequest(
      request({ "x-telegram-bot-api-secret-token": SECRET }),
      o,
    );
    expect(res.status).toBe(200);
    expect(o.processUpdate).toHaveBeenCalledWith(update);
  });

  it("rejects requests with a missing or wrong secret without processing them", async () => {
    const cases: Record<string, string>[] = [{}, { "x-telegram-bot-api-secret-token": "wrong" }];
    for (const headers of cases) {
      const o = opts();
      const res = await handleWebhookRequest(request(headers), o);
      expect(res.status).toBe(401);
      expect(o.processUpdate).not.toHaveBeenCalled();
    }
  });

  it("is disabled (503) while no secret is configured", async () => {
    const o = { ...opts(), secret: undefined };
    const res = await handleWebhookRequest(request({ "x-telegram-bot-api-secret-token": "" }), o);
    expect(res.status).toBe(503);
    expect(o.processUpdate).not.toHaveBeenCalled();
  });

  it("rejects malformed bodies and other methods", async () => {
    const h = { "x-telegram-bot-api-secret-token": SECRET };
    expect((await handleWebhookRequest(request(h, "not json"), opts())).status).toBe(400);
    expect((await handleWebhookRequest(request(h, "{}"), opts())).status).toBe(400);
    expect((await handleWebhookRequest(request(h, "", "GET"), opts())).status).toBe(405);
  });

  it("returns 500 on internal errors so Telegram retries, without leaking details", async () => {
    const o = opts(vi.fn().mockRejectedValue(new Error("database unavailable")));
    const res = await handleWebhookRequest(
      request({ "x-telegram-bot-api-secret-token": SECRET }),
      o,
    );
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"ok":false}');
    expect(o.lines[0]).toContain("database unavailable");
  });

  it("compares secrets correctly", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
});
