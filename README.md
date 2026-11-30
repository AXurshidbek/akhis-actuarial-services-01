# AKHIS Actuarial Services — website

Company website for AKHIS Actuarial Services in Uzbek, English and Russian, with a contact
form that sends consultation requests to Telegram. Administrators answer in Telegram and the
answer is emailed to the client.

- **Framework:** [TanStack Start](https://tanstack.com/start) (React 19, file-based routing,
  server functions), Tailwind CSS 4, shadcn/ui components
- **Hosting:** Vercel (Upstash Redis for idempotency) or Cloudflare Workers (KV); built with nitro
- **Integrations:** Telegram Bot API (notifications + webhook), SMTP (reply emails)
- **Tests:** Vitest

## Getting started

Requirements: Node.js 22.9+ (developed on Node 24) and npm.

```sh
npm install
cp .env.example .env     # then fill in the values (see below)
npm run dev              # http://localhost:8080
```

`npm run dev` runs the whole site, including the form, Telegram notifications and reply
emails — see [Testing the Telegram → email flow](#testing-the-telegram--email-flow).

## Scripts

| Command                            | What it does                                                         |
| ---------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                      | Vite dev server (Node) on port 8080                                  |
| `npm run dev:worker`               | Builds and runs the site on the local Workers runtime (port 8787)    |
| `npm run build`                    | Production build into `.output/`                                     |
| `npm test`                         | Unit tests (Vitest)                                                  |
| `npm run lint` / `npm run format`  | ESLint / Prettier                                                    |
| `npm run deploy`                   | Config check, tests, build and deploy to Cloudflare                  |
| `npm run secrets:push`             | Uploads `.env` settings to the deployed Worker as secrets            |
| `npm run telegram:webhook -- …`    | `set <https-url>`, `info` or `delete` the bot's webhook              |
| `npm run telegram:poll`            | Local only: forwards Telegram updates to the local site (no webhook) |
| `npm run smtp:test -- <recipient>` | Sends one test email with the `.env` SMTP settings                   |

## Configuration

All settings are environment variables: `.env` locally (git-ignored), Worker secrets in
production. `.env.example` documents each one.

| Variable                                 | Purpose                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `TELEGRAM_BOT_TOKEN`                     | Bot token from @BotFather                                                             |
| `TELEGRAM_ADMIN_IDS`                     | Comma-separated numeric Telegram user IDs that receive requests                       |
| `TELEGRAM_WEBHOOK_SECRET`                | Random 16–256 chars; Telegram sends it with every webhook call                        |
| `TELEGRAM_API_BASE_URL`                  | Optional, for a self-hosted Bot API server                                            |
| `EMAIL_HOST`, `EMAIL_PORT`               | SMTP server (587 + `EMAIL_USE_TLS=true`, or 465 + `EMAIL_USE_SSL`)                    |
| `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | SMTP login (use an app password, not the account password)                            |
| `EMAIL_USE_TLS`, `EMAIL_USE_SSL`         | STARTTLS or implicit TLS — exactly one should be `true`                               |
| `DEFAULT_FROM_EMAIL`                     | Sender, e.g. `AKHIS Actuarial Services <office@example.com>`                          |
| `EMAIL_SIGNATURE`                        | Optional signature line (default: AKHIS Actuarial Services)                           |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN`   | Vercel only: Upstash Redis for duplicate protection (added by the Vercel integration) |

Every administrator must open the bot and press **Start** once; Telegram does not let a bot
message users who have not started it.

## Project structure

```
src/
  routes/                  Pages (file-based routing) and the Telegram webhook route
    api/telegram/webhook.ts
  components/site/         Header, footer, page layout
  data/                    Team members and clients (content + images)
  lib/i18n/                Translations (uz/en/ru) and the language provider
  lib/api/                 Server functions called from the browser
  lib/consultation/        Contact form → Telegram → email workflow (server-only)
    __tests__/             Unit tests
  assets/                  Images (team photos, client logos)
scripts/                   Deployment, Telegram and SMTP helper scripts
wrangler.jsonc             Cloudflare settings merged into the generated deploy config
```

The UI language is chosen in the header and stored in the browser; URLs are the same for
all three languages. All user-facing text lives in `src/lib/i18n/translations.ts`.

## How the consultation workflow works

1. The visitor submits the contact form. It is validated in the browser and again on the
   server (`src/lib/consultation/schema.ts`).
2. The server sends a notification with the request details to every administrator in
   `TELEGRAM_ADMIN_IDS`. There is no database: the notification itself is the record.
3. An administrator uses Telegram's **Reply** on that notification.
4. Telegram calls the webhook (`/api/telegram/webhook`, verified with
   `TELEGRAM_WEBHOOK_SECRET`). The bot accepts only text replies from configured
   administrators, in a private chat, to a notification the bot itself sent. It reads the
   client's email, request ID and language back from that notification.
5. The reply is emailed to the client from `DEFAULT_FROM_EMAIL`, and the administrator gets
   a ✅ (or ❌ with the reason in the logs).

Cloudflare KV (`CONSULTATIONS_KV`) or Upstash Redis on Vercel remembers processed submissions and replies so that
double clicks and Telegram redeliveries never send anything twice. Secrets are never sent to
the browser or written to logs.

## Testing the Telegram → email flow

Telegram delivers replies to a public webhook, which a local machine doesn't have, so use
the poller to pass them to the local site. Two terminals:

```sh
npm run dev                                       # http://localhost:8080
npm run telegram:poll -- http://localhost:8080    # passes Telegram updates to it
```

Submit the form at http://localhost:8080/contact, then reply to the notification in
Telegram. Use a separate test bot for this: a bot delivers updates either to a webhook
(the live site) or to polling, not both. To test on the Cloudflare runtime instead, use
`npm run dev:worker` (port 8787) and `npm run telegram:poll`.

## Deployment

See **[DEPLOY.md](DEPLOY.md)**: Vercel (repository import, Upstash Redis, environment
variables, webhook, domain) or Cloudflare Workers.

## Before launch

- Replace the placeholder contact phone and email in `src/lib/i18n/translations.ts`
  (`contact_phone_v`, `contact_email_v`) and the map placeholder on the Contact page.
- Replace the social preview image (`og:image` in `src/routes/__root.tsx`).
- For reliable inbox delivery, send replies from an address on the company's own domain
  with SPF, DKIM and DMARC configured.
