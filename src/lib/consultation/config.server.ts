import process from "node:process";

// Server-only configuration for the consultation workflow. Values are read
// per call (Cloudflare Workers bind env at request time) and never sent to
// the browser.

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type Env = Record<string, string | undefined>;

/**
 * Parses TELEGRAM_ADMIN_IDS ("123,456" or whitespace separated). Only positive
 * integer user IDs are accepted; anything else is dropped. Duplicates removed.
 */
export function parseAdminIds(raw: string | undefined): number[] {
  if (!raw) return [];
  const ids = new Set<number>();
  for (const part of raw.split(/[\s,;]+/)) {
    if (!/^\d{1,16}$/.test(part)) continue;
    const id = Number(part);
    if (Number.isSafeInteger(id) && id > 0) ids.add(id);
  }
  return [...ids];
}

function parseBool(raw: string | undefined, name: string): boolean {
  if (raw === undefined || raw.trim() === "") return false;
  const v = raw.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(v)) return true;
  if (["0", "false", "no", "off"].includes(v)) return false;
  throw new ConfigError(`${name} must be true or false`);
}

export interface TelegramConfig {
  botToken: string;
  /** The bot's own user id: the numeric part of the token before ":". */
  botId: number;
  adminIds: number[];
  /** TELEGRAM_API_BASE_URL, for a self-hosted Bot API server. Default: https://api.telegram.org */
  apiBaseUrl: string;
}

export function getTelegramConfig(env: Env = process.env): TelegramConfig {
  const botToken = env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) throw new ConfigError("TELEGRAM_BOT_TOKEN is not set");
  const botIdPart = botToken.match(/^(\d{1,16}):[A-Za-z0-9_-]+$/)?.[1];
  if (!botIdPart) throw new ConfigError("TELEGRAM_BOT_TOKEN has an unexpected format");
  const botId = Number(botIdPart);
  const adminIds = parseAdminIds(env.TELEGRAM_ADMIN_IDS);
  if (adminIds.length === 0) throw new ConfigError("TELEGRAM_ADMIN_IDS has no valid user IDs");
  const apiBaseUrl = (env.TELEGRAM_API_BASE_URL?.trim() || "https://api.telegram.org").replace(
    /\/+$/,
    "",
  );
  if (!/^https?:\/\/[^/\s]+$/.test(apiBaseUrl)) {
    throw new ConfigError("TELEGRAM_API_BASE_URL must be an http(s) origin");
  }
  return { botToken, botId, adminIds, apiBaseUrl };
}

export function getWebhookSecret(env: Env = process.env): string | undefined {
  return env.TELEGRAM_WEBHOOK_SECRET?.trim() || undefined;
}

export interface Address {
  name?: string;
  email: string;
}

/** Accepts "info@example.com" or "Company Name <info@example.com>". */
export function parseAddress(raw: string): Address {
  const match = raw.trim().match(/^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^"(.*)"$/, "$1");
    return name ? { name, email: match[2] } : { email: match[2] };
  }
  if (/^[^\s<>@]+@[^\s<>@]+$/.test(raw.trim())) return { email: raw.trim() };
  throw new ConfigError("DEFAULT_FROM_EMAIL is not a valid address");
}

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string;
  password?: string;
  /** EMAIL_USE_TLS: upgrade with STARTTLS (usually port 587). */
  startTls: boolean;
  /** EMAIL_USE_SSL: implicit TLS from the first byte (usually port 465). */
  secure: boolean;
  from: Address;
  signature: string;
}

export function getSmtpConfig(env: Env = process.env): SmtpConfig {
  const host = env.EMAIL_HOST?.trim();
  if (!host) throw new ConfigError("EMAIL_HOST is not set");
  const startTls = parseBool(env.EMAIL_USE_TLS, "EMAIL_USE_TLS");
  const secure = parseBool(env.EMAIL_USE_SSL, "EMAIL_USE_SSL");
  if (startTls && secure) {
    throw new ConfigError("EMAIL_USE_TLS and EMAIL_USE_SSL are mutually exclusive");
  }
  const portRaw = env.EMAIL_PORT?.trim();
  const port = portRaw ? Number(portRaw) : secure ? 465 : 587;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError("EMAIL_PORT must be a port number");
  }
  const fromRaw = env.DEFAULT_FROM_EMAIL?.trim() || env.EMAIL_HOST_USER?.trim();
  if (!fromRaw) throw new ConfigError("DEFAULT_FROM_EMAIL is not set");
  return {
    host,
    port,
    user: env.EMAIL_HOST_USER?.trim() || undefined,
    password: env.EMAIL_HOST_PASSWORD || undefined,
    startTls,
    secure,
    from: parseAddress(fromRaw),
    signature: env.EMAIL_SIGNATURE?.trim() || "AKHIS Actuarial Services",
  };
}

/**
 * Removes secret values (bot token, SMTP password, webhook secret) from a string
 * before it is logged, stored or shown to an administrator.
 */
export function redactSecrets(text: string, env: Env = process.env): string {
  let out = text;
  const secrets = [env.TELEGRAM_BOT_TOKEN, env.EMAIL_HOST_PASSWORD, env.TELEGRAM_WEBHOOK_SECRET];
  for (const secret of secrets) {
    const s = secret?.trim();
    if (s && s.length >= 4) out = out.split(s).join("[redacted]");
  }
  // Telegram bot tokens look like 123456:ABC-xyz; redact any that slipped through.
  return out.replace(/\b\d{5,}:[A-Za-z0-9_-]{20,}\b/g, "[redacted]");
}

export function describeError(error: unknown, env?: Env): string {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === "string"
        ? error
        : "Unknown error";
  return redactSecrets(message, env).slice(0, 500);
}
