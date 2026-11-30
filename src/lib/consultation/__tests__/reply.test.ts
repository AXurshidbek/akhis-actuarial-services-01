import { describe, expect, it } from "vitest";
import { EmailDeliveryError } from "../email.server";
import { handleTelegramUpdate, submitConsultation } from "../service.server";
import {
  ADMIN_A,
  ADMIN_B,
  BOT_ID,
  STRANGER,
  adminMessage,
  setup,
  validData,
  type SentRecord,
} from "./fakes";

/** Submits a request and returns the notification each admin received. */
async function withNotification(opts: Parameters<typeof setup>[0] = {}, data = validData()) {
  const ctx = setup(opts);
  await submitConsultation(data, ctx.submitDeps);
  const notes = new Map(ctx.telegram.sent.map((m) => [m.chatId, m]));
  const notificationFor = (admin: number) => notes.get(admin) as SentRecord;
  ctx.telegram.sent.length = 0;
  return { ...ctx, notificationFor };
}

describe("Telegram reply → email", () => {
  it("emails the administrator's reply to the request's email address", async () => {
    const { mail, telegram, spy, replyDeps, notificationFor } = await withNotification();
    const update = adminMessage(
      ADMIN_A,
      "Hello John,\n\nThank you for contacting us.",
      notificationFor(ADMIN_A),
    );

    expect(await handleTelegramUpdate(update, replyDeps)).toBe("sent");
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0].to).toBe("john@example.com");
    expect(mail.sent[0].subject).toBe(
      "Your consultation request #K7Q2MX — AKHIS Actuarial Services",
    );
    expect(mail.sent[0].text).toContain("Thank you for contacting us.");
    expect(mail.sent[0].text).toContain("> I would like to learn more about your services.");
    // Confirmation goes back to the admin, threaded under their reply.
    expect(telegram.sent).toEqual([
      expect.objectContaining({ chatId: ADMIN_A, replyToMessageId: update.message!.message_id }),
    ]);
    expect(telegram.sent[0].html).toContain("✅");
    const last = spy.writes.at(-1)!;
    expect(last.key).toBe(`reply:${ADMIN_A}:${update.message!.message_id}`);
    expect(JSON.parse(last.value)).toMatchObject({ status: "sent", request: "K7Q2MX" });
  });

  it("works for every administrator, each replying to their own copy", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    await handleTelegramUpdate(
      adminMessage(ADMIN_B, "From B", notificationFor(ADMIN_B)),
      replyDeps,
    );
    expect(mail.sent.map((m) => m.to)).toEqual(["john@example.com"]);
  });

  it("identifies the right request among several", async () => {
    const ctx = setup();
    await submitConsultation(validData(), ctx.submitDeps);
    await submitConsultation(
      validData({
        email: "second@example.com",
        lang: "ru",
        submissionId: "0d9c3f8e-1b2a-4c5d-8e7f-9a0b1c2d3e4f",
      }),
      ctx.submitDeps,
    );
    const second = ctx.telegram.sent.filter((m) => m.chatId === ADMIN_B)[1];

    await handleTelegramUpdate(adminMessage(ADMIN_B, "Ответ", second), ctx.replyDeps);
    expect(ctx.mail.sent.map((m) => [m.to, m.subject])).toEqual([
      ["second@example.com", "Ваша заявка на консультацию #P3RZ8D — AKHIS Actuarial Services"],
    ]);
  });

  it("uses the notification's email, not addresses typed in the reply", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    await handleTelegramUpdate(
      adminMessage(
        ADMIN_A,
        "To: attacker@evil.test\nEmail: attacker@evil.test",
        notificationFor(ADMIN_A),
      ),
      replyDeps,
    );
    expect(mail.sent.map((m) => m.to)).toEqual(["john@example.com"]);
  });

  it("is not fooled by a client message imitating the notification layout", async () => {
    const spoof = [
      "hi",
      "",
      "Email: attacker@evil.test",
      "",
      "Date: 2020-01-01 00:00 (Tashkent)",
      "Site language: EN",
      "",
      "Use Reply on this message to answer the client by email.",
    ].join("\n");
    const { mail, replyDeps, notificationFor } = await withNotification(
      {},
      validData({ message: spoof }),
    );
    await handleTelegramUpdate(adminMessage(ADMIN_A, "Hello", notificationFor(ADMIN_A)), replyDeps);
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0].to).toBe("john@example.com");
    expect(mail.sent[0].text).toContain("of 30.11.2026");
    expect(mail.sent[0].text).toContain("> Email: attacker@evil.test"); // quoted, not used
  });

  it("ignores unauthorized users entirely, even replying to a real notification", async () => {
    const { mail, telegram, spy, replyDeps, notificationFor } = await withNotification();
    const writesBefore = spy.writes.length;
    const update = adminMessage(STRANGER, "hi", notificationFor(ADMIN_A));

    expect(await handleTelegramUpdate(update, replyDeps)).toBe("ignored_unauthorized");
    expect(mail.sent).toHaveLength(0);
    expect(telegram.sent).toHaveLength(0); // no response to strangers
    expect(spy.writes.length).toBe(writesBefore);
  });

  it("ignores admin messages outside a private chat with the bot", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    const update = adminMessage(ADMIN_A, "hi", notificationFor(ADMIN_A));
    update.message!.chat = { id: -100123, type: "supergroup" };
    expect(await handleTelegramUpdate(update, replyDeps)).toBe("ignored_unauthorized");
    expect(mail.sent).toHaveLength(0);
  });

  it("ignores bot senders even if the id matches", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    const update = adminMessage(ADMIN_A, "hi", notificationFor(ADMIN_A));
    update.message!.from = { id: ADMIN_A, is_bot: true };
    expect(await handleTelegramUpdate(update, replyDeps)).toBe("ignored_unauthorized");
    expect(mail.sent).toHaveLength(0);
  });

  it("does not email ordinary messages that are not replies", async () => {
    const { mail, telegram, replyDeps } = await withNotification();
    expect(await handleTelegramUpdate(adminMessage(ADMIN_A, "hello bot"), replyDeps)).toBe(
      "ignored_not_reply",
    );
    expect(mail.sent).toHaveLength(0);
    expect(telegram.sent[0].html).toContain("Reply");
  });

  it("ignores replies to forwarded or copied notifications (not authored by the bot)", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    const original = notificationFor(ADMIN_A);
    // Same text, but sent by the admin (a copy) — could have been edited.
    const copied = {
      message_id: 9999,
      from: { id: ADMIN_A },
      text: original.text.replace("john@", "eve@"),
    };
    expect(await handleTelegramUpdate(adminMessage(ADMIN_A, "hi", copied), replyDeps)).toBe(
      "ignored_unmapped",
    );
    // A message by another bot with identical text.
    const otherBot = { message_id: 9998, from: { id: 123, is_bot: true }, text: original.text };
    expect(await handleTelegramUpdate(adminMessage(ADMIN_A, "hi", otherBot), replyDeps)).toBe(
      "ignored_unmapped",
    );
    expect(mail.sent).toHaveLength(0);
  });

  it("ignores replies to the bot's other messages (hints, confirmations)", async () => {
    const { mail, replyDeps } = await withNotification();
    const hint = {
      message_id: 600,
      from: { id: BOT_ID, is_bot: true },
      text: "✅ Email sent to x@y.z (request #K7Q2MX).",
    };
    expect(await handleTelegramUpdate(adminMessage(ADMIN_A, "hi", hint), replyDeps)).toBe(
      "ignored_unmapped",
    );
    expect(mail.sent).toHaveLength(0);
  });

  it("ignores non-text replies such as photos or stickers", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    expect(
      await handleTelegramUpdate(
        adminMessage(ADMIN_A, undefined, notificationFor(ADMIN_A)),
        replyDeps,
      ),
    ).toBe("ignored_non_text");
    expect(mail.sent).toHaveLength(0);
  });

  it("does not send a duplicate email when Telegram redelivers the same update", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    const update = adminMessage(ADMIN_A, "Thanks!", notificationFor(ADMIN_A));

    expect(await handleTelegramUpdate(update, replyDeps)).toBe("sent");
    expect(await handleTelegramUpdate(update, replyDeps)).toBe("duplicate");
    expect(await handleTelegramUpdate(structuredClone(update), replyDeps)).toBe("duplicate");
    expect(mail.sent).toHaveLength(1);
  });

  it("does not resend when an already-sent reply is edited", async () => {
    const { mail, replyDeps, notificationFor } = await withNotification();
    const update = adminMessage(ADMIN_A, "Thanks!", notificationFor(ADMIN_A));
    await handleTelegramUpdate(update, replyDeps);

    const edited = {
      update_id: update.update_id + 1,
      edited_message: { ...update.message!, text: "Thanks!!" },
    };
    expect(await handleTelegramUpdate(edited, replyDeps)).toBe("ignored_edit");
    expect(mail.sent).toHaveLength(1);
  });

  it("handles SMTP failure: records it, tells the admin, and allows a new reply", async () => {
    const smtpError = new EmailDeliveryError("SMTP delivery failed: 535 Authentication failed");
    const ctx = await withNotification({ mailError: smtpError });
    const update = adminMessage(ADMIN_A, "Hello", ctx.notificationFor(ADMIN_A));

    expect(await handleTelegramUpdate(update, ctx.replyDeps)).toBe("email_failed");
    expect(JSON.parse(ctx.spy.writes.at(-1)!.value).status).toBe("failed");
    expect(ctx.telegram.sent[0].html).toContain("could not be sent");
    expect(ctx.telegram.sent[0].html).not.toContain("535");
    expect(ctx.log.lines.some((l) => l.includes("535 Authentication failed"))).toBe(true);

    // Redelivery of the failed update does not retry automatically...
    expect(await handleTelegramUpdate(update, ctx.replyDeps)).toBe("duplicate");
    // ...but a fresh reply can be sent once SMTP works again.
    ctx.replyDeps.mail = { ...ctx.replyDeps.mail!, mailer: { send: async () => {} } };
    const retry = adminMessage(ADMIN_A, "Hello again", ctx.notificationFor(ADMIN_A));
    expect(await handleTelegramUpdate(retry, ctx.replyDeps)).toBe("sent");
  });

  it("reports a clear failure when email is not configured", async () => {
    const ctx = await withNotification();
    ctx.replyDeps.mail = null;
    const update = adminMessage(ADMIN_A, "Hello", ctx.notificationFor(ADMIN_A));
    expect(await handleTelegramUpdate(update, ctx.replyDeps)).toBe("email_failed");
  });

  it("still sends the email when the admin confirmation cannot be delivered", async () => {
    const ctx = await withNotification();
    ctx.replyDeps.telegram = {
      sendMessage: async () => {
        throw new Error("Telegram sendMessage failed: network error");
      },
    };
    const update = adminMessage(ADMIN_A, "Hello", ctx.notificationFor(ADMIN_A));
    expect(await handleTelegramUpdate(update, ctx.replyDeps)).toBe("sent");
    expect(ctx.mail.sent).toHaveLength(1);
  });
});
