import process from "node:process";

// Small key-value store used only for idempotency (no duplicate emails or
// duplicate notifications):
//   - Cloudflare Workers: KV binding CONSULTATIONS_KV
//   - Vercel / Node: Upstash Redis over its REST API, when configured
//   - Local dev: in-memory fallback

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  /** KV requires ttlSeconds >= 60. */
  put(key: string, value: string, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export const KV_BINDING = "CONSULTATIONS_KV";

export function createMemoryStore(now: () => number = Date.now): KeyValueStore {
  const data = new Map<string, { value: string; expires: number }>();
  return {
    async get(key) {
      const entry = data.get(key);
      if (!entry) return null;
      if (entry.expires <= now()) {
        data.delete(key);
        return null;
      }
      return entry.value;
    },
    async put(key, value, ttlSeconds) {
      data.set(key, { value, expires: now() + ttlSeconds * 1000 });
    },
    async delete(key) {
      data.delete(key);
    },
  };
}

export function createKvStore(kv: KVNamespaceLike): KeyValueStore {
  return {
    get: (key) => kv.get(key),
    put: (key, value, ttlSeconds) =>
      kv.put(key, value, { expirationTtl: Math.max(60, ttlSeconds) }),
    delete: (key) => kv.delete(key),
  };
}

/** Upstash Redis REST API (works anywhere `fetch` does; no client library). */
export function createRedisRestStore(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): KeyValueStore {
  const base = url.replace(/\/+$/, "");
  async function command(args: (string | number)[]): Promise<unknown> {
    const res = await fetchImpl(base, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(args.map(String)),
      signal: AbortSignal.timeout(5000),
    });
    const body = (await res.json().catch(() => null)) as {
      result?: unknown;
      error?: string;
    } | null;
    if (!res.ok || !body || body.error) {
      throw new Error(
        `Redis ${String(args[0])} failed: HTTP ${res.status} ${body?.error ?? ""}`.trim(),
      );
    }
    return body.result;
  }
  return {
    async get(key) {
      const value = await command(["GET", key]);
      return typeof value === "string" ? value : null;
    },
    async put(key, value, ttlSeconds) {
      await command(["SET", key, value, "EX", Math.max(1, Math.round(ttlSeconds))]);
    },
    async delete(key) {
      await command(["DEL", key]);
    },
  };
}

type Env = Record<string, string | undefined>;

export function getRedisConfig(env: Env = process.env): { url: string; token: string } | null {
  const url = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL)?.trim();
  const token = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN)?.trim();
  return url && token ? { url, token } : null;
}

const devFallback = createMemoryStore();

/**
 * Returns the best available store: Cloudflare KV on Workers, Upstash Redis
 * when configured, otherwise in-memory. Falling back to memory in a deployed
 * environment is reported, since duplicate protection is then per-instance.
 */
export async function getStore(onMisconfigured: (message: string) => void): Promise<KeyValueStore> {
  // A variable specifier keeps bundlers from resolving this Workers-only module.
  const specifier = "cloudflare:workers";
  let onWorkers = false;
  try {
    const mod = (await import(/* @vite-ignore */ specifier)) as { env?: Record<string, unknown> };
    onWorkers = true;
    const kv = mod.env?.[KV_BINDING] as KVNamespaceLike | undefined;
    if (kv && typeof kv.get === "function") return createKvStore(kv);
  } catch {
    // Not running on Cloudflare Workers.
  }

  const redis = getRedisConfig();
  if (redis) return createRedisRestStore(redis.url, redis.token);

  if (onWorkers) {
    onMisconfigured(
      `${KV_BINDING} binding is missing; duplicate protection is limited to this worker instance`,
    );
  } else if (process.env.VERCEL) {
    onMisconfigured(
      "Upstash Redis is not configured (KV_REST_API_URL / KV_REST_API_TOKEN); duplicate protection is limited to this instance",
    );
  }
  return devFallback;
}
