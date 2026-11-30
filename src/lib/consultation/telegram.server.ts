import type { ConsultationLang, ConsultationRequest, NotificationDetails } from "./types";

/** Escapes text for Telegram's HTML parse mode. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export const TIME_ZONE = "Asia/Tashkent";

/** "2026-11-30 14:30" in Tashkent time. */
export function formatDateTime(date: Date): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

const DASH = "—";
const field = (value: string | null) => (value ? escapeHtml(value) : DASH);

const TITLE = "📩 New consultation request";
const FOOTER = "Use Reply on this message to answer the client by email.";

/**
 * Administrator-facing notification (Telegram HTML).
 *
 * The layout is fixed: every field before "Message:" is a single line (the
 * schema rejects line breaks there) and the Date / Site language lines are
 * always the last ones before the footer. parseNotification relies on this.
 */
export function formatNotification(c: ConsultationRequest): string {
  return [
    `📩 <b>New consultation request</b>`,
    "",
    `<b>ID:</b> #${c.id}`,
    "",
    `<b>Name:</b> ${field(c.name)}`,
    `<b>Company:</b> ${field(c.company)}`,
    `<b>Position:</b> ${field(c.position)}`,
    "",
    `<b>Email:</b> ${field(c.email)}`,
    `<b>Phone:</b> ${field(c.phone)}`,
    "",
    "<b>Message:</b>",
    field(c.message),
    "",
    `<b>Date:</b> ${formatDateTime(c.createdAt)} (Tashkent)`,
    `<b>Site language:</b> ${c.lang.toUpperCase()}`,
    "",
    `<i>${FOOTER}</i>`,
  ].join("\n");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Reads the request details back from the plain text of one of the bot's own
 * notifications (Telegram includes it in reply_to_message). Fixed line
 * positions are used, so text a client typed into the message cannot shift
 * or spoof the Email, ID, Date or language lines. Returns null for anything
 * that is not an intact notification.
 */
export function parseNotification(text: string | undefined): NotificationDetails | null {
  if (!text) return null;
  const lines = text.split("\n");
  const n = lines.length;
  if (n < 18 || lines[0] !== TITLE || lines[n - 1] !== FOOTER || lines[11] !== "Message:")
    return null;

  const id = lines[2].match(/^ID: #([A-Z0-9]{4,16})$/)?.[1];
  const email = lines[8].match(/^Email: (.+)$/)?.[1];
  const date = lines[n - 4].match(/^Date: (\d{4}-\d{2}-\d{2} \d{2}:\d{2}) \(Tashkent\)$/)?.[1];
  const lang = lines[n - 3].match(/^Site language: (UZ|EN|RU)$/)?.[1]?.toLowerCase() as
    ConsultationLang | undefined;
  if (!id || !email || !EMAIL_RE.test(email) || !date || !lang || lines[n - 5] !== "") return null;

  const message = lines.slice(12, n - 5).join("\n");
  return { id, email, lang, date, message: message === DASH ? null : message };
}

export interface SentMessage {
  chatId: number;
  messageId: number;
}

export interface TelegramApi {
  sendMessage(
    chatId: number,
    html: string,
    options?: { replyToMessageId?: number },
  ): Promise<SentMessage>;
}

export class TelegramApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "TelegramApiError";
  }
}

/**
 * Minimal Bot API client. Errors never include the request URL, which
 * contains the bot token.
 */
export function createTelegramApi(
  botToken: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 10_000,
  apiBaseUrl = "https://api.telegram.org",
): TelegramApi {
  return {
    async sendMessage(chatId, html, options = {}) {
      let res: Response;
      try {
        res = await fetchImpl(`${apiBaseUrl}/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: html,
            parse_mode: "HTML",
            link_preview_options: { is_disabled: true },
            ...(options.replyToMessageId
              ? {
                  reply_parameters: {
                    message_id: options.replyToMessageId,
                    allow_sending_without_reply: true,
                  },
                }
              : {}),
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        const reason =
          error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network error";
        throw new TelegramApiError(`Telegram sendMessage failed: ${reason}`);
      }
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        description?: string;
        result?: { message_id: number; chat: { id: number } };
      } | null;
      if (!res.ok || !body?.ok || !body.result) {
        const description =
          typeof body?.description === "string" ? body.description.slice(0, 200) : "";
        throw new TelegramApiError(
          `Telegram sendMessage failed: HTTP ${res.status} ${description}`.trim(),
          res.status,
        );
      }
      return { chatId: body.result.chat.id, messageId: body.result.message_id };
    },
  };
}

/** Subset of the Telegram Update object that the webhook handles. */
export interface TelegramUser {
  id: number;
  is_bot?: boolean;
}
export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
  /** The replied-to message, including its text when it is one of the bot's messages. */
  reply_to_message?: { message_id: number; from?: TelegramUser; text?: string };
}
export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
}
