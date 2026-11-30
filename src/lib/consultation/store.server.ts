// Small key-value store used only for idempotency (no duplicate emails or
// duplicate notifications). Production: Cloudflare KV binding CONSULTATIONS_KV.
// Local `npm run dev` (Node): in-memory fallback.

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

const devFallback = createMemoryStore();

/**
 * Returns the KV-backed store on Cloudflare Workers, or an in-memory store
 * when the binding is unavailable (local dev, or a misconfigured deploy —
 * which is logged, since duplicate protection is then per-instance only).
 */
export async function getStore(
  onMissingBinding: (message: string) => void,
): Promise<KeyValueStore> {
  // A variable specifier keeps Vite from resolving this Workers-only module in Node dev.
  const specifier = "cloudflare:workers";
  let onWorkers = false;
  try {
    const mod = (await import(/* @vite-ignore */ specifier)) as { env?: Record<string, unknown> };
    onWorkers = true;
    const kv = mod.env?.[KV_BINDING] as KVNamespaceLike | undefined;
    if (kv && typeof kv.get === "function") return createKvStore(kv);
  } catch {
    // Not running on Workers.
  }
  if (onWorkers) {
    onMissingBinding(
      `${KV_BINDING} binding is missing; duplicate protection is limited to this worker instance`,
    );
  }
  return devFallback;
}
