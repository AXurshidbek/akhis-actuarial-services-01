# Deployment

The same code deploys to **Vercel** (current choice) or **Cloudflare Workers**. The build
detects the platform automatically. All settings live in `.env` locally and as environment
variables / secrets on the platform — `.env` itself is never uploaded.

## Vercel

1. **Import the Git repository** in Vercel (Add New → Project). Keep the defaults:
   build command `npm run build`; the build writes `.vercel/output`, which Vercel uses
   directly. If the deployment shows 404 for every page, set Framework Preset to
   **Other** and leave Output Directory empty.

2. **Add duplicate protection (Upstash Redis, free):** Project → Storage → Create →
   **Upstash for Redis** → connect it to the project. This adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN` automatically. (Without it the site still works, but a Telegram
   redelivery could send the same email twice.)

3. **Environment variables:** Project → Settings → Environment Variables → add every
   variable from `.env` (`TELEGRAM_*`, `EMAIL_*`, `DEFAULT_FROM_EMAIL`, optional
   `EMAIL_SIGNATURE`) for **Production**. Then **Redeploy** so they take effect.

4. **Connect the Telegram bot** to the site (stop `npm run telegram:poll` first):

   ```sh
   npm run telegram:webhook -- set https://<your-project>.vercel.app
   npm run telegram:webhook -- info
   ```

5. **Custom domain:** Project → Settings → Domains → add `akhis.uz` and follow the DNS
   instructions shown there. Then run the webhook `set` command again with
   `https://akhis.uz`.

6. **Test:** submit the form, reply to the notification in Telegram, check the email.
   Logs: Project → Logs (look for lines starting with `[consultation]`).

Code changes deploy automatically on every push to the production branch. After changing
an environment variable, redeploy.

## Cloudflare Workers (alternative)

The site runs as one Cloudflare Worker named `akhis-actuarial-services`; settings are
encrypted Worker secrets.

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

### Later changes (Cloudflare)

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
