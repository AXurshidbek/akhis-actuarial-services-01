import { createFileRoute } from "@tanstack/react-router";
import { runTelegramWebhook } from "@/lib/consultation/runtime.server";

// Telegram Bot API webhook. Register it with `npm run telegram:webhook -- set`.
// Requests must carry the X-Telegram-Bot-Api-Secret-Token header.
export const Route = createFileRoute("/api/telegram/webhook")({
  server: {
    handlers: {
      POST: ({ request }) => runTelegramWebhook(request),
    },
  },
});
