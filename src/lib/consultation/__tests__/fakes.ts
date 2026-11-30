import type { OutgoingEmail, Mailer } from "../email.server";
import type { ConsultationData } from "../schema";
import type { Logger, ReplyDeps, SubmitDeps } from "../service.server";
import { createMemoryStore, type KeyValueStore } from "../store.server";
import type { SentMessage, TelegramApi, TelegramUpdate } from "../telegram.server";

export const BOT_ID = 7000000001;
export const ADMIN_A = 111111111;
export const ADMIN_B = 222222222;
export const STRANGER = 999999999;

/** What Telegram shows as message text for HTML we sent: tags removed, entities decoded. */
export function renderTelegramHtml(html: string): string {
  return html
    .replace(/<\/?(b|i)>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export interface SentRecord {
  chatId: number;
  html: string;
  text: string;
  replyToMessageId?: number;
  messageId: number;
}

/** Fake Bot API: increasing message ids; chats in `failFor` throw. */
export function createFakeTelegram(failFor: number[] = []) {
  const sent: SentRecord[] = [];
  let nextMessageId = 500;
  const api: TelegramApi = {
    async sendMessage(chatId, html, options = {}): Promise<SentMessage> {
      if (failFor.includes(chatId)) {
        throw new Error("Telegram sendMessage failed: HTTP 403 Forbidden");
      }
      const messageId = nextMessageId++;
      sent.push({
        chatId,
        html,
        text: renderTelegramHtml(html),
        replyToMessageId: options.replyToMessageId,
        messageId,
      });
      return { chatId, messageId };
    },
  };
  return { api, sent };
}

export function createFakeMailer(fail?: Error) {
  const sent: OutgoingEmail[] = [];
  const mailer: Mailer = {
    async send(email) {
      if (fail) throw fail;
      sent.push(email);
    },
  };
  return { mailer, sent };
}

export function createLogger() {
  const lines: string[] = [];
  const logger: Logger = {
    warn: (m) => lines.push(`warn ${m}`),
    error: (m) => lines.push(`error ${m}`),
  };
  return { logger, lines };
}

/** Records every store write so tests can assert on idempotency keys. */
export function createSpyStore() {
  const inner = createMemoryStore();
  const writes: { key: string; value: string; ttl: number }[] = [];
  const store: KeyValueStore = {
    get: (k) => inner.get(k),
    put: async (k, v, ttl) => {
      writes.push({ key: k, value: v, ttl });
      await inner.put(k, v, ttl);
    },
    delete: (k) => inner.delete(k),
  };
  return { store, writes };
}

export const describeError = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function validData(overrides: Partial<ConsultationData> = {}): ConsultationData {
  return {
    name: "John Doe",
    company: "Example Company",
    position: "Manager",
    email: "john@example.com",
    phone: "+998901234567",
    message: "I would like to learn more about your services.",
    lang: "en",
    submissionId: "5b0f8a52-7c55-4a8e-9d0b-6f2b9a3e1c11",
    ...overrides,
  };
}

/** Builds deps for both workflows sharing one store and Telegram fake. */
export function setup(
  opts: { adminIds?: number[]; failTelegramFor?: number[]; mailError?: Error } = {},
) {
  const spy = createSpyStore();
  const telegram = createFakeTelegram(opts.failTelegramFor);
  const mail = createFakeMailer(opts.mailError);
  const log = createLogger();
  const adminIds = opts.adminIds ?? [ADMIN_A, ADMIN_B];
  let ids = 0;
  const submitDeps: SubmitDeps = {
    store: spy.store,
    telegram: telegram.api,
    adminIds,
    logger: log.logger,
    describeError,
    now: () => new Date("2026-11-30T09:30:00Z"),
    newId: () => ["K7Q2MX", "P3RZ8D", "W9TB4N"][ids++] ?? `ID${ids}X`,
  };
  const replyDeps: ReplyDeps = {
    store: spy.store,
    telegram: telegram.api,
    botId: BOT_ID,
    adminIds,
    mail: {
      mailer: mail.mailer,
      sender: {
        from: { name: "AKHIS Actuarial Services", email: "office@akhis.uz" },
        signature: "AKHIS Actuarial Services",
      },
    },
    logger: log.logger,
    describeError,
  };
  return { spy, telegram, mail, log, submitDeps, replyDeps };
}

let updateSeq = 9000;

/**
 * An admin's private-chat message. `replyTo` is a message the bot sent
 * (Telegram attaches its text and the bot as author), or a bare message id.
 */
export function adminMessage(
  from: number,
  text: string | undefined,
  replyTo?:
    SentRecord | { message_id: number; from?: { id: number; is_bot?: boolean }; text?: string },
): TelegramUpdate {
  const messageId = 7000 + updateSeq;
  const reply =
    replyTo && "messageId" in replyTo
      ? {
          message_id: replyTo.messageId,
          from: { id: BOT_ID, is_bot: true },
          text: replyTo.text,
        }
      : replyTo;
  return {
    update_id: updateSeq++,
    message: {
      message_id: messageId,
      from: { id: from },
      chat: { id: from, type: "private" },
      text,
      ...(reply ? { reply_to_message: reply } : {}),
    },
  };
}
