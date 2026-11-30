import { describe, expect, it } from "vitest";
import { generateRequestId, submitConsultation } from "../service.server";
import { ADMIN_A, ADMIN_B, setup, validData } from "./fakes";

describe("submitConsultation", () => {
  it("notifies the configured administrator with the request", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A] });
    const result = await submitConsultation(validData(), submitDeps);

    expect(result).toEqual({ ok: true, id: "K7Q2MX" });
    expect(telegram.sent).toHaveLength(1);
    expect(telegram.sent[0].chatId).toBe(ADMIN_A);
    for (const part of [
      "<b>ID:</b> #K7Q2MX",
      "<b>Name:</b> John Doe",
      "<b>Company:</b> Example Company",
      "<b>Position:</b> Manager",
      "<b>Email:</b> john@example.com",
      "<b>Phone:</b> +998901234567",
      "I would like to learn more about your services.",
      "<b>Date:</b> 2026-11-30 14:30 (Tashkent)",
      "<b>Site language:</b> EN",
    ]) {
      expect(telegram.sent[0].html).toContain(part);
    }
  });

  it("notifies every administrator", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A, ADMIN_B] });
    await submitConsultation(validData(), submitDeps);
    expect(telegram.sent.map((m) => m.chatId)).toEqual([ADMIN_A, ADMIN_B]);
    expect(telegram.sent[0].html).toBe(telegram.sent[1].html);
  });

  it("sends only to configured administrators", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_B] });
    await submitConsultation(validData(), submitDeps);
    expect(telegram.sent.map((m) => m.chatId)).toEqual([ADMIN_B]);
  });

  it("shows a dash for optional fields left empty", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A] });
    await submitConsultation(
      validData({ company: "", position: "", phone: "", message: "" }),
      submitDeps,
    );
    const html = telegram.sent[0].html;
    expect(html).toContain("<b>Company:</b> —");
    expect(html).toContain("<b>Position:</b> —");
    expect(html).toContain("<b>Phone:</b> —");
    expect(html).toContain("<b>Message:</b>\n—\n");
  });

  it("does not notify twice for a duplicate submission", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A, ADMIN_B] });
    const first = await submitConsultation(validData(), submitDeps);
    const second = await submitConsultation(validData(), submitDeps);

    expect(second).toEqual(first);
    expect(telegram.sent).toHaveLength(2); // one per admin, from the first call only
  });

  it("treats a different form fill as a new request", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A] });
    await submitConsultation(validData(), submitDeps);
    const other = await submitConsultation(
      validData({ submissionId: "0d9c3f8e-1b2a-4c5d-8e7f-9a0b1c2d3e4f" }),
      submitDeps,
    );
    expect(other).toEqual({ ok: true, id: "P3RZ8D" });
    expect(telegram.sent).toHaveLength(2);
  });

  it("succeeds when at least one administrator was notified", async () => {
    const { log, telegram, submitDeps } = setup({
      adminIds: [ADMIN_A, ADMIN_B],
      failTelegramFor: [ADMIN_A],
    });
    const result = await submitConsultation(validData(), submitDeps);

    expect(result.ok).toBe(true);
    expect(telegram.sent.map((m) => m.chatId)).toEqual([ADMIN_B]);
    expect(log.lines.some((l) => l.includes(`admin ${ADMIN_A} failed`))).toBe(true);
  });

  it("reports failure when the Telegram API fails for every administrator, and allows a retry", async () => {
    const ctx = setup({ adminIds: [ADMIN_A], failTelegramFor: [ADMIN_A] });
    expect(await submitConsultation(validData(), ctx.submitDeps)).toEqual({
      ok: false,
      error: "unavailable",
    });

    // Telegram is reachable again; the visitor retries the same form fill.
    const recovered = setup({ adminIds: [ADMIN_A] });
    const retry = await submitConsultation(validData(), {
      ...recovered.submitDeps,
      store: ctx.spy.store,
    });
    expect(retry.ok).toBe(true);
    expect(recovered.telegram.sent).toHaveLength(1);
  });

  it("escapes HTML in user input", async () => {
    const { telegram, submitDeps } = setup({ adminIds: [ADMIN_A] });
    await submitConsultation(
      validData({ name: "<b>Eve</b> & Co", message: "<script>x</script>" }),
      submitDeps,
    );
    expect(telegram.sent[0].html).toContain("&lt;b&gt;Eve&lt;/b&gt; &amp; Co");
    expect(telegram.sent[0].html).toContain("&lt;script&gt;x&lt;/script&gt;");
    expect(telegram.sent[0].html).not.toContain("<script>");
  });

  it("generates short unambiguous request ids", () => {
    const ids = new Set(Array.from({ length: 200 }, () => generateRequestId()));
    expect(ids.size).toBeGreaterThan(195);
    for (const id of ids) expect(id).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
