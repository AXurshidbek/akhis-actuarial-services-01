// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { existsSync } from "node:fs";
import process from "node:process";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Local dev only: expose server-side secrets from .env to process.env (Vite
// itself only loads VITE_* variables). Production reads Worker secrets.
if (process.env.NODE_ENV !== "production" && existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    // worker-mailer imports the Workers-only `cloudflare:sockets`; it is loaded
    // lazily on the server at send time, so keep the dev pre-bundler away from it.
    optimizeDeps: { exclude: ["worker-mailer", "nodemailer"] },
    ssr: { optimizeDeps: { exclude: ["worker-mailer", "nodemailer"] } },
    // `cloudflare:*` modules exist only on Cloudflare Workers. Keep them as
    // runtime imports so non-Cloudflare builds (Vercel) succeed; there the
    // code that uses them is never loaded.
    build: { rollupOptions: { external: [/^cloudflare:/] } },
  },
});
