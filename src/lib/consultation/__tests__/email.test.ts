import { describe, expect, it, vi } from "vitest";
import { ConfigError, getSmtpConfig, parseAddress } from "../config.server";
import {
  buildReplyEmail,
  createSmtpMailer,
  EmailDeliveryError,
  isCloudflareWorkers,
} from "../email.server";
import type { NotificationDetails } from "../types";

const consultation: NotificationDetails = {
  id: "K7Q2MX",
  email: "john@example.com",
  message: "I would like to learn more about your services.",
  lang: "en",
  date: "2026-11-30 14:30",
};

const env = {
  EMAIL_HOST: "smtp.example.com",
  EMAIL_PORT: "587",
  EMAIL_HOST_USER: "office@akhis.uz",
  EMAIL_HOST_PASSWORD: "s3cr3t-app-password",
  EMAIL_USE_TLS: "true",
  EMAIL_USE_SSL: "false",
  DEFAULT_FROM_EMAIL: "AKHIS Actuarial Services <office@akhis.uz>",
};

describe("reply email", () => {
  it("is addressed to the customer, from the company address, with the reply and reference", () => {
    const smtp = getSmtpConfig(env);
    const email = buildReplyEmail(
      consultation,
      "Hello John,\n\nThank you for contacting us.",
      smtp,
    );

    expect(email.to).toBe("john@example.com");
    expect(email.from).toEqual({ name: "AKHIS Actuarial Services", email: "office@akhis.uz" });
    expect(email.replyTo).toEqual(email.from);
    expect(email.subject).toBe("Your consultation request #K7Q2MX — AKHIS Actuarial Services");
    expect(email.text.startsWith("Hello John,\n\nThank you for contacting us.")).toBe(true);
    expect(email.text).toContain("consultation request #K7Q2MX of 30.11.2026");
    expect(email.text).toContain("> I would like to learn more about your services.");
    expect(email.text).toContain("AKHIS Actuarial Services");
  });

  it("is a new message (no fake 'Re:') with an escaped HTML alternative of the same content", () => {
    const smtp = getSmtpConfig(env);
    const email = buildReplyEmail(
      { ...consultation, message: "<script>alert(1)</script> & more" },
      "Hello <John>,\n\nSee you on Tuesday.\nBest",
      smtp,
    );
    expect(email.subject.startsWith("Re:")).toBe(false);
    expect(email.html).toContain('<p style="margin:0 0 14px">Hello &lt;John&gt;,</p>');
    expect(email.html).toContain("See you on Tuesday.<br>Best");
    expect(email.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &amp; more");
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("#K7Q2MX");
    expect(email.text).toContain("Your message:\n> <script>alert(1)</script> & more");
  });

  it("localizes the subject and reference to the language the customer used", () => {
    const smtp = getSmtpConfig(env);
    expect(buildReplyEmail({ ...consultation, lang: "ru" }, "x", smtp).subject).toBe(
      "Ваша заявка на консультацию #K7Q2MX — AKHIS Actuarial Services",
    );
    expect(buildReplyEmail({ ...consultation, lang: "uz" }, "x", smtp).subject).toBe(
      "Konsultatsiya so'rovingiz #K7Q2MX — AKHIS Actuarial Services",
    );
  });

  it("never contains SMTP credentials", () => {
    const smtp = getSmtpConfig(env);
    const email = buildReplyEmail(consultation, "Hi", smtp);
    expect(JSON.stringify(email)).not.toContain(env.EMAIL_HOST_PASSWORD);
  });
});

describe("SMTP mailer", () => {
  it("passes the configured server, credentials and sender to the SMTP client", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const smtp = getSmtpConfig(env);
    await createSmtpMailer(smtp, send).send(buildReplyEmail(consultation, "Hi", smtp));

    const [options, message] = send.mock.calls[0];
    expect(options).toMatchObject({
      host: "smtp.example.com",
      port: 587,
      startTls: true,
      secure: false,
      credentials: { username: "office@akhis.uz", password: "s3cr3t-app-password" },
    });
    expect(message).toMatchObject({
      to: "john@example.com",
      from: { email: "office@akhis.uz" },
      subject: "Your consultation request #K7Q2MX — AKHIS Actuarial Services",
    });
  });

  it("wraps SMTP failures without exposing credentials", async () => {
    const send = vi
      .fn()
      .mockRejectedValue(new Error("535 auth failed for office@akhis.uz with s3cr3t-app-password"));
    const smtp = getSmtpConfig(env);
    const err = await createSmtpMailer(smtp, send)
      .send(buildReplyEmail(consultation, "Hi", smtp))
      .catch((e) => e);

    expect(err).toBeInstanceOf(EmailDeliveryError);
    expect(err.message).toContain("535 auth failed");
    expect(err.message).not.toContain("s3cr3t-app-password");
    expect(err.message).not.toContain("office@akhis.uz");
  });
});

describe("SMTP configuration", () => {
  it("supports implicit TLS (EMAIL_USE_SSL) with a default port of 465", () => {
    const c = getSmtpConfig({
      ...env,
      EMAIL_USE_TLS: "false",
      EMAIL_USE_SSL: "true",
      EMAIL_PORT: "",
    });
    expect(c).toMatchObject({ secure: true, startTls: false, port: 465 });
  });

  it("rejects TLS and SSL enabled together, and a missing host", () => {
    expect(() => getSmtpConfig({ ...env, EMAIL_USE_SSL: "true" })).toThrow(ConfigError);
    expect(() => getSmtpConfig({ ...env, EMAIL_HOST: "" })).toThrow(/EMAIL_HOST/);
  });

  it("config errors never include the password", () => {
    try {
      getSmtpConfig({ ...env, EMAIL_PORT: "not-a-port" });
    } catch (e) {
      expect((e as Error).message).not.toContain(env.EMAIL_HOST_PASSWORD);
    }
  });

  it("parses plain and named sender addresses", () => {
    expect(parseAddress("office@akhis.uz")).toEqual({ email: "office@akhis.uz" });
    expect(parseAddress('"AKHIS" <office@akhis.uz>')).toEqual({
      name: "AKHIS",
      email: "office@akhis.uz",
    });
    expect(() => parseAddress("not an address")).toThrow(ConfigError);
  });
});

describe("platform detection", () => {
  it("uses nodemailer outside Cloudflare Workers (Node, Vercel)", () => {
    expect(isCloudflareWorkers()).toBe(false);
  });
});
