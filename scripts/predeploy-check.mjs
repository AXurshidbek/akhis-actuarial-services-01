// Stops `npm run deploy` early when the Cloudflare setup is incomplete.
import { readFileSync } from "node:fs";
import process from "node:process";

const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
const problems = [];

if (config.includes("REPLACE_WITH_KV_NAMESPACE_ID")) {
  problems.push(
    "wrangler.jsonc still has the placeholder KV id.\n" +
      "  Run: npx wrangler kv namespace create CONSULTATIONS_KV\n" +
      '  and paste the printed id into wrangler.jsonc ("id": "...").',
  );
}

if (problems.length) {
  console.error(`Deploy stopped:\n\n- ${problems.join("\n- ")}\n`);
  process.exit(1);
}
console.log("Pre-deploy check passed.");
