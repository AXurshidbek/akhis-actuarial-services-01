import {
  ConfigError,
  describeError,
  getSmtpConfig,
  getTelegramConfig,
  getWebhookSecret,
} from "./config.server";
import { createSmtpMailer } from "./email.server";
import type { ConsultationData } from "./schema";
import {
  handleTelegramUpdate,
  submitConsultation,
  type Logger,
  type SubmitResult,
} from "./service.server";
import { getStore } from "./store.server";
import { createTelegramApi, type TelegramUpdate } from "./telegram.server";
import { handleWebhookRequest } from "./webhook.server";

export const logger: Logger = {
  warn: (m) => console.warn(`[consultation] ${m}`),
  error: (m) => console.error(`[consultation] ${m}`),
};

const describe = (error: unknown) => describeError(error);

export async function runSubmitConsultation(data: ConsultationData): Promise<SubmitResult> {
  try {
    const { botToken, adminIds, apiBaseUrl } = getTelegramConfig();
    return await submitConsultation(data, {
      store: await getStore(logger.error),
      telegram: createTelegramApi(botToken, fetch, undefined, apiBaseUrl),
      adminIds,
      logger,
      describeError: describe,
    });
  } catch (error) {
    logger.error(`submission failed: ${describe(error)}`);
    return { ok: false, error: "unavailable" };
  }
}

async function processUpdate(update: TelegramUpdate) {
  const { botToken, botId, adminIds, apiBaseUrl } = getTelegramConfig();
  let mail = null;
  try {
    const smtp = getSmtpConfig();
    mail = { mailer: createSmtpMailer(smtp), sender: smtp };
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    logger.error(`email is not configured: ${error.message}`);
  }
  return handleTelegramUpdate(update, {
    store: await getStore(logger.error),
    telegram: createTelegramApi(botToken, fetch, undefined, apiBaseUrl),
    botId,
    adminIds,
    mail,
    logger,
    describeError: describe,
  });
}

export function runTelegramWebhook(request: Request): Promise<Response> {
  return handleWebhookRequest(request, {
    secret: getWebhookSecret(),
    processUpdate,
    logger,
    describeError: describe,
  });
}
