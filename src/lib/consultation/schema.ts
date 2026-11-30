import { z } from "zod";

// Shared by the Contact form (client-side validation) and the server function.
// Error messages are translation keys, rendered with t() on the client.

export const LANGS = ["uz", "en", "ru"] as const;

export const consultationErrorKeys = [
  "form_err_name_required",
  "form_err_email_required",
  "form_err_email_invalid",
  "form_err_phone_invalid",
  "form_err_too_long",
  "form_err_invalid",
] as const;
export type ConsultationErrorKey = (typeof consultationErrorKeys)[number];

const err = (key: ConsultationErrorKey) => key;

/** Digits, spaces, dashes, dots and parentheses with an optional leading "+"; 7–15 digits. */
export function isValidPhone(value: string): boolean {
  if (!/^\+?[\d \-().]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15;
}

const optionalText = (max: number) =>
  z.string().trim().max(max, err("form_err_too_long")).default("");

// Single-line fields must not contain line breaks: the Telegram notification
// relies on a fixed line layout to read the request back (see parseNotification).
const LINE_BREAK = /[\r\n\u0085\u2028\u2029]/;
const singleLine = (v: string) => !LINE_BREAK.test(v);

export const consultationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, err("form_err_name_required"))
    .max(255, err("form_err_too_long"))
    .refine(singleLine, err("form_err_invalid")),
  company: optionalText(255).refine(singleLine, err("form_err_invalid")),
  position: optionalText(255).refine(singleLine, err("form_err_invalid")),
  email: z
    .string()
    .trim()
    .min(1, err("form_err_email_required"))
    .max(254, err("form_err_too_long"))
    .email(err("form_err_email_invalid")),
  phone: optionalText(32).refine((v) => v === "" || isValidPhone(v), err("form_err_phone_invalid")),
  message: optionalText(2000),
  lang: z.enum(LANGS),
  submissionId: z.string().uuid(),
});

export type ConsultationInput = z.input<typeof consultationSchema>;
export type ConsultationData = z.output<typeof consultationSchema>;

export type ConsultationField = "name" | "company" | "position" | "email" | "phone" | "message";

/** Field → first error translation key, for showing messages next to inputs. */
export function fieldErrors(
  error: z.ZodError,
): Partial<Record<ConsultationField, ConsultationErrorKey>> {
  const out: Partial<Record<ConsultationField, ConsultationErrorKey>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as ConsultationField;
    if (!out[field]) out[field] = issue.message as ConsultationErrorKey;
  }
  return out;
}
