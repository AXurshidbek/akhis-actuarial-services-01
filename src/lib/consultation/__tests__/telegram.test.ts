import { describe, expect, it, vi } from "vitest";
import { describeError, getTelegramConfig, parseAdminIds, redactSecrets } from "../config.server";
import {
  createTelegramApi,
  escapeHtml,
  formatDateTime,
  formatNotification,
  parseNotification,
  TelegramApiError,
} from "../telegram.server";
import type { ConsultationRequest } from "../types";
import { renderTelegramHtml } from "./fakes";

const TOKEN = "123456789:AAH-secretTokenValue_abcdefghijklmno";

describe("TELEGRAM_ADMIN_IDS parsing", () => {
  it("accepts comma or whitespace separated ids and drops invalid ones", () => {
    expect(parseAdminIds("123456789,987654321")).toEqual([123456789, 987654321]);
    expect(parseAdminIds(" 123 , 456\n789 ")).toEqual([123, 456, 789]);
    expect(parseAdminIds("123,abc,-5,0,@user,12.5,123")).toEqual([123]);
    expect(parseAdminIds("")).toEqual([]);
    expect(parseAdminIds(undefined)).toEqual([]);
  });

  it("requires a token and at least one valid admin id", () => {
    expect(() => getTelegramConfig({ TELEGRAM_ADMIN_IDS: "1" })).toThrow(/TELEGRAM_BOT_TOKEN/);
    expect(() =>
      getTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_ADMIN_IDS: "abc" }),
    ).toThrow(/TELEGRAM_ADMIN_IDS/);
    expect(
      getTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_ADMIN_IDS: "1,2" }).adminIds,
    ).toEqual([1, 2]);
  });
});

describe("notification message", () => {
  const c: ConsultationRequest = {
    id: "K7Q2MX",
    name: "John Doe",
    company: "Example Company",
    position: "Manager",
    email: "john@example.com",
    phone: "+998901234567",
    message: "I would like to learn more about your services.",
    lang: "ru",
    createdAt: new Date("2026-11-30T09:30:00Z"),
  };

  it("contains every field and the Tashkent date", () => {
    const text = formatNotification(c);
    for (const part of [
      "New consultation request",
      "#K7Q2MX",
      "John Doe",
      "Example Company",
      "Manager",
      "john@example.com",
      "+998901234567",
      "I would like to learn more about your services.",
      "2026-11-30 14:30",
      "RU",
    ]) {
      expect(text).toContain(part);
    }
  });

  it("formats dates in Asia/Tashkent", () => {
    expect(formatDateTime(new Date("2026-11-30T21:05:00Z"))).toBe("2026-12-01 02:05");
  });

  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">&</a>`)).toBe(`&lt;a href="x"&gt;&amp;&lt;/a&gt;`);
  });
});

describe("Bot API client", () => {
  it("sends HTML messages and returns the chat and message id", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        Response.json({ ok: true, result: { message_id: 77, chat: { id: 111 } } }),
      );
    const api = createTelegramApi(TOKEN, fetchImpl);

    expect(await api.sendMessage(111, "<b>hi</b>", { replyToMessageId: 5 })).toEqual({
      chatId: 111,
      messageId: 77,
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
    expect(JSON.parse(init.body)).toMatchObject({
      chat_id: 111,
      text: "<b>hi</b>",
      parse_mode: "HTML",
      reply_parameters: { message_id: 5 },
    });
  });

  it("raises a TelegramApiError on API errors without the token", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        Response.json(
          { ok: false, description: "Forbidden: bot was blocked by the user" },
          { status: 403 },
        ),
      );
    const err = await createTelegramApi(TOKEN, fetchImpl)
      .sendMessage(1, "x")
      .catch((e) => e);
    expect(err).toBeInstanceOf(TelegramApiError);
    expect(err.message).toContain("403");
    expect(err.message).not.toContain(TOKEN);
  });

  it("raises a TelegramApiError on network failure without the token or URL", async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValue(new TypeError(`fetch failed for https://api.telegram.org/bot${TOKEN}/x`));
    const err = await createTelegramApi(TOKEN, fetchImpl)
      .sendMessage(1, "x")
      .catch((e) => e);
    expect(err).toBeInstanceOf(TelegramApiError);
    expect(err.message).toBe("Telegram sendMessage failed: network error");
  });
});

describe("secret redaction", () => {
  it("removes configured secrets and anything shaped like a bot token", () => {
    const env = {
      EMAIL_HOST_PASSWORD: "hunter22",
      TELEGRAM_WEBHOOK_SECRET: "postgres://u:pw@db/x",
    };
    const text = `token ${TOKEN} pw hunter22 url postgres://u:pw@db/x other 987654:ZZZZZZZZZZZZZZZZZZZZZZZZZZ`;
    const out = redactSecrets(text, env);
    expect(out).not.toContain(TOKEN);
    expect(out).not.toContain("hunter22");
    expect(out).not.toContain("postgres://u:pw@db/x");
    expect(out).not.toContain("ZZZZZZZZZZ");
    expect(describeError(new Error(`boom ${TOKEN}`), env)).toBe("Error: boom [redacted]");
  });
});

describe("Bot API base URL", () => {
  it("defaults to api.telegram.org and accepts a self-hosted origin", () => {
    const env = { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_ADMIN_IDS: "1" };
    expect(getTelegramConfig(env).apiBaseUrl).toBe("https://api.telegram.org");
    expect(
      getTelegramConfig({ ...env, TELEGRAM_API_BASE_URL: "http://localhost:8081/" }).apiBaseUrl,
    ).toBe("http://localhost:8081");
    expect(() => getTelegramConfig({ ...env, TELEGRAM_API_BASE_URL: "ftp://x" })).toThrow(
      /TELEGRAM_API_BASE_URL/,
    );
  });
});

describe("reading a notification back (parseNotification)", () => {
  const base: ConsultationRequest = {
    id: "K7Q2MX",
    name: "John Doe",
    company: null,
    position: null,
    email: "john@example.com",
    phone: null,
    message: "Line one\nLine two",
    lang: "uz",
    createdAt: new Date("2026-11-30T09:30:00Z"),
  };
  // Telegram returns the rendered text (no HTML tags, entities decoded).
  const roundTrip = (c: ConsultationRequest) =>
    parseNotification(renderTelegramHtml(formatNotification(c)));

  it("recovers id, email, language, date and message", () => {
    expect(roundTrip(base)).toEqual({
      id: "K7Q2MX",
      email: "john@example.com",
      lang: "uz",
      date: "2026-11-30 14:30",
      message: "Line one\nLine two",
    });
  });

  it("returns null message when none was given", () => {
    expect(roundTrip({ ...base, message: null })?.message).toBeNull();
  });

  it("keeps HTML-like text from the client intact", () => {
    const r = roundTrip({ ...base, name: "<b>A & B</b>", message: "1 < 2 & 3 > 2" });
    expect(r?.message).toBe("1 < 2 & 3 > 2");
  });

  it("ignores a spoofed layout inside the client message", () => {
    const spoof =
      "x\n\nEmail: evil@evil.test\nPhone: —\n\nDate: 2001-01-01 00:00 (Tashkent)\nSite language: EN\n\nUse Reply on this message to answer the client by email.";
    const r = roundTrip({ ...base, message: spoof });
    expect(r).toMatchObject({ email: "john@example.com", lang: "uz", date: "2026-11-30 14:30" });
    expect(r?.message).toBe(spoof);
  });

  it("rejects anything that is not an intact notification", () => {
    const good = renderTelegramHtml(formatNotification(base));
    expect(parseNotification(undefined)).toBeNull();
    expect(parseNotification("✅ Email sent to john@example.com (request #K7Q2MX).")).toBeNull();
    expect(
      parseNotification(good.replace("Email: john@example.com", "Email: not-an-email")),
    ).toBeNull();
    expect(parseNotification(good.replace("Site language: UZ", "Site language: DE"))).toBeNull();
    expect(parseNotification(good.split("\n").slice(0, -1).join("\n"))).toBeNull();
    expect(parseNotification(good.replace("ID: #K7Q2MX", "ID: K7Q2MX"))).toBeNull();
  });
});

describe("bot id", () => {
  it("is taken from the token and the token format is checked", () => {
    expect(getTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_ADMIN_IDS: "1" }).botId).toBe(
      123456789,
    );
    expect(() =>
      getTelegramConfig({ TELEGRAM_BOT_TOKEN: "not-a-token", TELEGRAM_ADMIN_IDS: "1" }),
    ).toThrow(/unexpected format/);
  });
});
