import { describe, expect, it, vi } from "vitest";
import { createKvStore, createMemoryStore, getStore } from "../store.server";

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
