import { describe, expect, it, vi } from "vitest";
import {
  createKvStore,
  createMemoryStore,
  createRedisRestStore,
  getRedisConfig,
  getStore,
} from "../store.server";

describe("key-value store", () => {
  it("memory store honours TTLs", async () => {
    let t = 0;
    const s = createMemoryStore(() => t);
    await s.put("k", "v", 60);
    expect(await s.get("k")).toBe("v");
    t = 59_999;
    expect(await s.get("k")).toBe("v");
    t = 60_000;
    expect(await s.get("k")).toBeNull();
    await s.put("k", "v", 60);
    await s.delete("k");
    expect(await s.get("k")).toBeNull();
  });

  it("KV adapter passes expirationTtl, raised to the KV minimum of 60s", async () => {
    const kv = { get: vi.fn(), put: vi.fn(), delete: vi.fn() };
    const s = createKvStore(kv);
    await s.put("a", "1", 120);
    await s.put("b", "2", 5);
    expect(kv.put.mock.calls).toEqual([
      ["a", "1", { expirationTtl: 120 }],
      ["b", "2", { expirationTtl: 60 }],
    ]);
  });

  it("falls back to memory outside Workers without warning", async () => {
    const warn = vi.fn();
    const s = await getStore(warn);
    await s.put("x", "y", 60);
    expect(await s.get("x")).toBe("y");
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("Upstash Redis REST store (Vercel)", () => {
  function fakeUpstash() {
    const data = new Map<string, string>();
    const calls: string[][] = [];
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
      const [cmd, key, value] = JSON.parse(String(init.body)) as string[];
      calls.push(JSON.parse(String(init.body)));
      if (cmd === "GET") return Response.json({ result: data.get(key) ?? null });
      if (cmd === "SET") return (data.set(key, value), Response.json({ result: "OK" }));
      if (cmd === "DEL") return (data.delete(key), Response.json({ result: 1 }));
      return Response.json({ error: "ERR" }, { status: 400 });
    });
    return { fetchImpl, calls };
  }

  it("stores, reads and deletes values with an expiry", async () => {
    const { fetchImpl, calls } = fakeUpstash();
    const s = createRedisRestStore(
      "https://x.upstash.io/",
      "tok",
      fetchImpl as unknown as typeof fetch,
    );
    expect(await s.get("k")).toBeNull();
    await s.put("k", "v", 86400);
    expect(await s.get("k")).toBe("v");
    await s.delete("k");
    expect(await s.get("k")).toBeNull();
    expect(calls[1]).toEqual(["SET", "k", "v", "EX", "86400"]);
    expect(fetchImpl.mock.calls[0][0]).toBe("https://x.upstash.io");
  });

  it("raises an error the caller can log when Redis fails", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ error: "WRONGPASS" }, { status: 401 }));
    const s = createRedisRestStore("https://x", "tok", fetchImpl as unknown as typeof fetch);
    await expect(s.get("k")).rejects.toThrow(/Redis GET failed: HTTP 401 WRONGPASS/);
  });

  it("reads either the Vercel integration or the Upstash variable names", () => {
    expect(getRedisConfig({})).toBeNull();
    expect(getRedisConfig({ KV_REST_API_URL: "https://a", KV_REST_API_TOKEN: "t" })).toEqual({
      url: "https://a",
      token: "t",
    });
    expect(
      getRedisConfig({ UPSTASH_REDIS_REST_URL: "https://b", UPSTASH_REDIS_REST_TOKEN: "u" }),
    ).toEqual({ url: "https://b", token: "u" });
  });

  it("warns on Vercel when Redis is not configured", async () => {
    const before = process.env.VERCEL;
    process.env.VERCEL = "1";
    try {
      const warn = vi.fn();
      await getStore(warn);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("Upstash Redis is not configured"));
    } finally {
      if (before === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = before;
    }
  });
});
