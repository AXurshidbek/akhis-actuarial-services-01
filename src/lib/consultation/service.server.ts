import type { SmtpConfig } from "./config.server";
import { buildReplyEmail, type Mailer } from "./email.server";
import type { ConsultationData } from "./schema";
import type { KeyValueStore } from "./store.server";
import {
  escapeHtml,
  formatNotification,
  parseNotification,
  type TelegramApi,
  type TelegramUpdate,
} from "./telegram.server";

export interface Logger {
  warn(message: string): void;
  error(message: string): void;
}

/** Turns an unknown error into a short, secret-free description. */
export type DescribeError = (error: unknown) => string;

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** Short, human-friendly request id such as "K7Q2MX". */
export function generateRequestId(length = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

export interface SubmitDeps {
  store: KeyValueStore;
  telegram: TelegramApi;
  adminIds: number[];
  logger: Logger;
  describeError: DescribeError;
  now?: () => Date;
  newId?: () => string;
}

export type SubmitResult = { ok: true; id: string } | { ok: false; error: "unavailable" };

const SUBMISSION_PENDING_TTL = 120; // seconds; covers one in-flight attempt
const SUBMISSION_DONE_TTL = 24 * 60 * 60;

/**
 * Sends the request to every configured administrator. Repeated submissions
 * of the same form fill (same submissionId) are not sent twice.
 */
export async function submitConsultation(
  data: ConsultationData,
  deps: SubmitDeps,
): Promise<SubmitResult> {
  const key = `submission:${data.submissionId}`;
  const existing = await deps.store.get(key);
  if (existing) {
    // Already delivered, or being delivered by a concurrent request.
    return { ok: true, id: (JSON.parse(existing) as { id: string }).id };
  }

  const id = (deps.newId ?? generateRequestId)();
  await deps.store.put(key, JSON.stringify({ id, status: "pending" }), SUBMISSION_PENDING_TTL);

  const text = formatNotification({
    id,
    name: data.name,
    company: data.company || null,
    position: data.position || null,
    email: data.email,
    phone: data.phone || null,
    message: data.message || null,
    lang: data.lang,
    createdAt: (deps.now ?? (() => new Date()))(),
  });
  const results = await Promise.allSettled(
    deps.adminIds.map((chatId) => deps.telegram.sendMessage(chatId, text)),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      deps.logger.warn(
        `request #${id}: notification to admin ${deps.adminIds[i]} failed: ${deps.describeError(r.reason)}`,
      );
    }
  });

  if (!results.some((r) => r.status === "fulfilled")) {
    deps.logger.error(`request #${id}: no administrator could be notified`);
    await deps.store.delete(key); // allow the visitor to retry
    return { ok: false, error: "unavailable" };
  }
  await deps.store.put(key, JSON.stringify({ id, status: "sent" }), SUBMISSION_DONE_TTL);
  return { ok: true, id };
}

export interface ReplyDeps {
  store: KeyValueStore;
  telegram: TelegramApi;
  /** Numeric id of this bot (the part of the token before ":"). */
  botId: number;
  adminIds: number[];
  /** null when SMTP is not configured; the admin is told the email could not be sent. */
  mail: { mailer: Mailer; sender: Pick<SmtpConfig, "from" | "signature"> } | null;
  logger: Logger;
  describeError: DescribeError;
}

export type ReplyOutcome =
  | "ignored_no_message"
  | "ignored_edit"
  | "ignored_unauthorized"
  | "ignored_not_reply"
  | "ignored_unmapped"
  | "ignored_non_text"
  | "duplicate"
  | "sent"
  | "email_failed";

const REPLY_TTL = 30 * 24 * 60 * 60; // Telegram stops redelivering long before this

const NOTICE = {
  notReply:
    "ℹ️ To answer a client, open a consultation notification and use Telegram's <b>Reply</b> on it. The reply text will be emailed to the client.",
  unmapped:
    "⚠️ This message is not a consultation notification from this bot, so no email was sent. Reply directly to the original notification (not a forwarded or copied one).",
  nonText: "⚠️ Only text replies can be emailed. Nothing was sent.",
  edit: "ℹ️ Edits are not sent. The client already received the original reply; to send a correction, reply to the notification again.",
};

/**
 * Handles one Telegram update. Only private-chat text replies from configured
 * administrators to one of this bot's own notifications trigger an email; the
 * recipient is the address the bot wrote into that notification.
 */
export async function handleTelegramUpdate(
  update: TelegramUpdate,
  deps: ReplyDeps,
): Promise<ReplyOutcome> {
  const isEdit = !update.message && !!update.edited_message;
  const msg = update.message ?? update.edited_message;
  if (!msg) return "ignored_no_message";

  const senderId = msg.from?.id;
  const authorized =
    senderId !== undefined &&
    !msg.from?.is_bot &&
    deps.adminIds.includes(senderId) &&
    msg.chat.type === "private" &&
    msg.chat.id === senderId;
  // Unauthorized users get no response at all.
  if (!authorized) return "ignored_unauthorized";

  const notify = async (html: string) => {
    try {
      await deps.telegram.sendMessage(msg.chat.id, html, { replyToMessageId: msg.message_id });
    } catch (error) {
      deps.logger.warn(`admin notice failed: ${deps.describeError(error)}`);
    }
  };

  if (isEdit) {
    if (msg.reply_to_message) await notify(NOTICE.edit);
    return "ignored_edit";
  }

  const original = msg.reply_to_message;
  if (!original) {
    await notify(NOTICE.notReply);
    return "ignored_not_reply";
  }

  // Only the bot's own messages are trusted: forwarded or copied messages are
  // authored by someone else, so their text could have been altered.
  const request = original.from?.id === deps.botId ? parseNotification(original.text) : null;
  if (!request) {
    await notify(NOTICE.unmapped);
    return "ignored_unmapped";
  }

  const body = msg.text?.trim();
  if (!body) {
    await notify(NOTICE.nonText);
    return "ignored_non_text";
  }

  // Idempotency: one email per admin reply message, however often Telegram
  // redelivers the update.
  const key = `reply:${msg.chat.id}:${msg.message_id}`;
  if (await deps.store.get(key)) return "duplicate";
  await deps.store.put(
    key,
    JSON.stringify({ status: "sending", request: request.id, update: update.update_id }),
    REPLY_TTL,
  );

  try {
    if (!deps.mail) throw new Error("Email sending is not configured on the server");
    await deps.mail.mailer.send(buildReplyEmail(request, body, deps.mail.sender));
  } catch (error) {
    const reason = deps.describeError(error);
    await deps.store.put(
      key,
      JSON.stringify({ status: "failed", request: request.id, update: update.update_id }),
      REPLY_TTL,
    );
    deps.logger.error(`request #${request.id}: reply email failed: ${reason}`);
    await notify(
      `❌ The email for request #${request.id} could not be sent. Please try again later by replying to the notification again.`,
    );
    return "email_failed";
  }

  await deps.store.put(
    key,
    JSON.stringify({ status: "sent", request: request.id, update: update.update_id }),
    REPLY_TTL,
  );
  await notify(`✅ Email sent to ${escapeHtml(request.email)} (request #${request.id}).`);
  return "sent";
}
