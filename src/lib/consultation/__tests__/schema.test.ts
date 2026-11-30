import { describe, expect, it } from "vitest";
import { consultationSchema, fieldErrors, isValidPhone } from "../schema";
import { translations } from "@/lib/i18n/translations";

const base = {
  name: "John Doe",
  company: "",
  position: "",
  email: "john@example.com",
  phone: "",
  message: "",
  lang: "en",
  submissionId: "5b0f8a52-7c55-4a8e-9d0b-6f2b9a3e1c11",
};

function errorsFor(input: Record<string, unknown>) {
  const r = consultationSchema.safeParse(input);
  return r.success ? {} : fieldErrors(r.error);
}

describe("consultation form validation", () => {
  it("accepts a complete valid request and trims values", () => {
    const r = consultationSchema.safeParse({
      ...base,
      name: "  John Doe ",
      company: "Example Company",
      position: "Manager",
      phone: "+998 90 123-45-67",
      message: "Hello",
    });
    expect(r.success).toBe(true);
    expect(r.success && r.data.name).toBe("John Doe");
  });

  it("accepts optional fields left empty or missing", () => {
    expect(consultationSchema.safeParse(base).success).toBe(true);
    const { company, position, phone, message, ...required } = base;
    const r = consultationSchema.safeParse(required);
    expect(r.success).toBe(true);
    expect(r.success && r.data).toMatchObject({
      company: "",
      position: "",
      phone: "",
      message: "",
    });
  });

  it("requires a name", () => {
    expect(errorsFor({ ...base, name: "" })).toEqual({ name: "form_err_name_required" });
    expect(errorsFor({ ...base, name: "   " })).toEqual({ name: "form_err_name_required" });
  });

  it("requires an email", () => {
    expect(errorsFor({ ...base, email: "" })).toEqual({ email: "form_err_email_required" });
  });

  it("rejects an invalid email format", () => {
    for (const email of ["john", "john@", "@example.com", "john@example", "a b@example.com"]) {
      expect(errorsFor({ ...base, email })).toEqual({ email: "form_err_email_invalid" });
    }
  });

  it("validates the phone number only when provided", () => {
    expect(errorsFor({ ...base, phone: "abc" })).toEqual({ phone: "form_err_phone_invalid" });
    expect(errorsFor({ ...base, phone: "12345" })).toEqual({ phone: "form_err_phone_invalid" });
    expect(isValidPhone("+998901234567")).toBe(true);
    expect(isValidPhone("(90) 123 45 67")).toBe(true);
    expect(isValidPhone("+1 234 567 890 123 456")).toBe(false);
  });

  it("rejects overly long values and an unknown language", () => {
    expect(errorsFor({ ...base, message: "x".repeat(2001) })).toEqual({
      message: "form_err_too_long",
    });
    expect(consultationSchema.safeParse({ ...base, lang: "de" }).success).toBe(false);
    expect(consultationSchema.safeParse({ ...base, submissionId: "not-a-uuid" }).success).toBe(
      false,
    );
  });

  it("rejects line breaks in single-line fields but allows them in the message", () => {
    expect(errorsFor({ ...base, name: "John\nEmail: x@y.z" })).toEqual({
      name: "form_err_invalid",
    });
    expect(errorsFor({ ...base, company: "A\rB" })).toEqual({ company: "form_err_invalid" });
    expect(errorsFor({ ...base, position: "A\u2028B" })).toEqual({ position: "form_err_invalid" });
    expect(errorsFor({ ...base, phone: "+998 90\n1234567" })).toEqual({
      phone: "form_err_phone_invalid",
    });
    expect(errorsFor({ ...base, email: "a@b.co\nx" })).toEqual({ email: "form_err_email_invalid" });
    expect(consultationSchema.safeParse({ ...base, message: "a\nb" }).success).toBe(true);
  });

  it("has every validation message translated in uz, en and ru", () => {
    const keys = [
      "form_err_name_required",
      "form_err_email_required",
      "form_err_email_invalid",
      "form_err_phone_invalid",
      "form_err_too_long",
      "form_err_invalid",
      "form_sending",
      "form_error",
      "form_sent",
    ] as const;
    for (const lang of ["uz", "en", "ru"] as const) {
      for (const key of keys) expect(translations[lang][key], `${lang}.${key}`).toBeTruthy();
    }
  });
});
