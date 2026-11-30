# Deploying to Cloudflare Workers

The site (pages, contact form, Telegram webhook) runs as one Cloudflare Worker named
`akhis-actuarial-services`. All settings live in `.env` locally and as encrypted Worker
secrets in production.

## First deployment

1. **Log in to Cloudflare** (opens a browser):

   ```sh
   npx wrangler login
   ```

2. **Create the KV store** used to prevent duplicate emails/notifications, then paste the
   printed `id` into `wrangler.jsonc` in place of `REPLACE_WITH_KV_NAMESPACE_ID`:

   ```sh
   npx wrangler kv namespace create CONSULTATIONS_KV
   ```

3. **Deploy.** Runs a config check and the tests, builds, and uploads:

   ```sh
   npm run deploy
   ```

   The output ends with the site URL, e.g.
   `https://akhis-actuarial-services.<your-subdomain>.workers.dev`.

4. **Upload the settings** from `.env` as secrets:

   ```sh
   npm run secrets:push
   ```

5. **Connect the Telegram bot to the site.** Stop `npm run telegram:poll` if it is running,
   then:

   ```sh
   npm run telegram:webhook -- set https://akhis-actuarial-services.<your-subdomain>.workers.dev
   npm run telegram:webhook -- info
   ```

   `info` should show the URL and no `last_error_message`.

6. **Test:** submit the form on the live site, check the notification in Telegram, reply
   to it, and confirm the email arrives. Live logs:

   ```sh
   npx wrangler tail akhis-actuarial-services
   ```

## Later changes

| Change                   | Command                                               |
| ------------------------ | ----------------------------------------------------- |
| Code or content          | `npm run deploy`                                      |
| Any value in `.env`      | `npm run secrets:push` (takes effect immediately)     |
| Site URL / custom domain | `npm run telegram:webhook -- set https://new-address` |

**Custom domain:** in the Cloudflare dashboard, Workers & Pages → `akhis-actuarial-services`
→ Settings → Domains & Routes → Add → Custom domain. Then set the webhook to the new address.

## Local development vs. the live bot

Telegram delivers updates either to the webhook (live site) or to `npm run telegram:poll`
(local), never both. While the live webhook is set, the poller refuses to start.
Running `npm run telegram:webhook -- delete` to test locally disconnects the live site
from the bot until you set it again — so for local testing, use a **separate test bot**
(create one with @BotFather and put its token in `.env` while developing).

## Limits to keep in mind

- **Workers Free plan** allows 10 ms CPU time per request. If pages occasionally fail with
  "Worker exceeded resource limits" (error 1102), switch to Workers Paid ($5/month).
- **Email:** port 25 is blocked on Workers; use 587 (`EMAIL_USE_TLS=true`) or 465
  (`EMAIL_USE_SSL=true`).
