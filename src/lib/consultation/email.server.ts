import type { Address, SmtpConfig } from "./config.server";
import type { ConsultationLang, NotificationDetails } from "./types";

export interface OutgoingEmail {
  from: Address;
  to: string;
  replyTo: Address;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(email: OutgoingEmail): Promise<void>;
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

const COPY: Record<
  ConsultationLang,
  { subject: string; footer: (id: string, date: string) => string; quoted: string }
> = {
  en: {
    subject: "Your consultation request",
    footer: (id, date) => `This is a reply to your consultation request #${id} of ${date}.`,
    quoted: "Your message:",
  },
  ru: {
    subject: "Ваша заявка на консультацию",
    footer: (id, date) => `Это ответ на вашу заявку на консультацию #${id} от ${date}.`,
    quoted: "Ваше сообщение:",
  },
  uz: {
    subject: "Konsultatsiya so'rovingiz",
    footer: (id, date) => `Bu sizning ${date} sanadagi #${id} konsultatsiya so'rovingizga javob.`,
    quoted: "Sizning xabaringiz:",
  },
};

const escapeHtml = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paragraphs = (t: string) =>
  t
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

/** "2026-11-30 14:30" -> "30.11.2026" */
function formatDate(dateTime: string): string {
  const [y, m, d] = dateTime.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

/**
 * Builds the reply email. The recipient is the address the bot itself put in
 * its notification, never anything typed in the administrator's reply.
 */
export function buildReplyEmail(
  request: NotificationDetails,
  replyText: string,
  config: Pick<SmtpConfig, "from" | "signature">,
): OutgoingEmail {
  const copy = COPY[request.lang] ?? COPY.en;
  const reply = replyText.trim();
  const footer = copy.footer(request.id, formatDate(request.date));

  const text = [reply, "", "--", config.signature, config.from.email, "", footer];
  if (request.message) {
    text.push("", copy.quoted, ...request.message.split(/\r?\n/).map((l) => `> ${l}`));
  }

  // Plain HTML alternative (same content); a text+HTML pair is what normal
  // business mail looks like, which helps spam filters.
  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">`,
    paragraphs(reply),
    `<p style="margin:24px 0 0">--<br>${escapeHtml(config.signature)}<br>`,
    `<a href="mailto:${escapeHtml(config.from.email)}">${escapeHtml(config.from.email)}</a></p>`,
    `<p style="margin:24px 0 0;font-size:13px;color:#666">${escapeHtml(footer)}</p>`,
    request.message
      ? `<p style="margin:8px 0 0;font-size:13px;color:#666">${escapeHtml(copy.quoted)}</p>` +
        `<blockquote style="margin:4px 0 0;padding-left:12px;border-left:3px solid #ddd;font-size:13px;color:#666">${escapeHtml(request.message).replace(/\n/g, "<br>")}</blockquote>`
      : "",
    `</div>`,
  ].join("");

  return {
    from: config.from,
    to: request.email,
    replyTo: config.from,
    // A new message, not "Re:": a "Re:" subject with no earlier email in the
    // thread is a common spam signal.
    subject: `${copy.subject} #${request.id} — ${config.signature}`,
    text: text.join("\n"),
    html,
  };
}

type SendFn = (
  options: {
    host: string;
    port: number;
    secure: boolean;
    startTls: boolean;
    credentials?: { username: string; password: string };
    authType?: ("plain" | "login")[];
    socketTimeoutMs: number;
    responseTimeoutMs: number;
  },
  email: {
    from: { name?: string; email: string };
    to: string;
    reply: { name?: string; email: string };
    subject: string;
    text: string;
    html: string;
  },
) => Promise<void>;

/** Cloudflare Workers identify themselves with this user agent. */
export function isCloudflareWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

// Cloudflare Workers: worker-mailer (raw TCP via `cloudflare:sockets`, which
// exists only there). Everywhere else (Vercel, Node): nodemailer.
// Both are imported lazily so each platform only loads its own client.
const workersSend: SendFn = async (options, email) => {
  const { WorkerMailer } = await import("worker-mailer");
  await WorkerMailer.send(options, email);
};

const nodeSend: SendFn = async (options, email) => {
  const nodemailer = (await import("nodemailer")).default;
  const transport = nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: options.secure, // implicit TLS (465)
    requireTLS: options.startTls, // STARTTLS (587)
    auth: options.credentials
      ? { user: options.credentials.username, pass: options.credentials.password }
      : undefined,
    connectionTimeout: options.socketTimeoutMs,
    greetingTimeout: options.responseTimeoutMs,
    socketTimeout: options.responseTimeoutMs,
  });
  try {
    await transport.sendMail({
      from: { name: email.from.name ?? "", address: email.from.email },
      to: email.to,
      replyTo: { name: email.reply.name ?? "", address: email.reply.email },
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  } finally {
    transport.close();
  }
};

const defaultSend: SendFn = (options, email) =>
  isCloudflareWorkers() ? workersSend(options, email) : nodeSend(options, email);

export function createSmtpMailer(config: SmtpConfig, send: SendFn = defaultSend): Mailer {
  const scrub = (text: string) => {
    let out = text;
    for (const secret of [config.password, config.user]) {
      if (secret && secret.length >= 3) out = out.split(secret).join("[redacted]");
    }
    return out.slice(0, 300);
  };
  return {
    async send(email) {
      try {
        await send(
          {
            host: config.host,
            port: config.port,
            secure: config.secure,
            startTls: config.startTls,
            credentials:
              config.user && config.password
                ? { username: config.user, password: config.password }
                : undefined,
            authType: ["plain", "login"],
            socketTimeoutMs: 15_000,
            responseTimeoutMs: 15_000,
          },
          {
            from: email.from,
            to: email.to,
            reply: email.replyTo,
            subject: email.subject,
            text: email.text,
            html: email.html,
          },
        );
      } catch (error) {
        const raw = error instanceof Error ? error.message : String(error);
        const message = raw.split("\n")[0]; // first line only: no stack/file paths
        throw new EmailDeliveryError(`SMTP delivery failed: ${scrub(message)}`);
      }
    },
  };
}
