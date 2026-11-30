import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { MapPin, Phone, Mail, Loader2 } from "lucide-react";
import { submitConsultationRequest } from "@/lib/api/consultation.functions";
import {
  consultationSchema,
  fieldErrors,
  type ConsultationErrorKey,
  type ConsultationField,
} from "@/lib/consultation/schema";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — AKHIS Actuarial Services" },
      {
        name: "description",
        content: "Request a confidential consultation with a senior actuary.",
      },
      { property: "og:title", content: "Contact AKHIS" },
      { property: "og:url", content: "/contact" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t, lang } = useI18n();
  const submit = useServerFn(submitConsultationRequest);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errors, setErrors] = useState<Partial<Record<ConsultationField, ConsultationErrorKey>>>(
    {},
  );
  // Guards against double submission even before React re-renders the disabled button.
  const inFlight = useRef(false);
  // One id per form fill: retries of the same data are deduplicated by the server.
  const submissionId = useRef<string | null>(null);

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => setStatus("idle"), 6000);
    return () => clearTimeout(timer);
  }, [status]);

  function onFieldChange(e: React.FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name as ConsultationField;
    submissionId.current = null;
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    submissionId.current ??= crypto.randomUUID();
    const parsed = consultationSchema.safeParse({
      name: fd.get("name") ?? "",
      company: fd.get("company") ?? "",
      position: fd.get("position") ?? "",
      email: fd.get("email") ?? "",
      phone: fd.get("phone") ?? "",
      message: fd.get("message") ?? "",
      lang,
      submissionId: submissionId.current,
    });
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      setStatus("idle");
      const first = Object.keys(found)[0];
      if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    setErrors({});
    inFlight.current = true;
    setStatus("submitting");
    try {
      const result = await submit({ data: parsed.data });
      if (result.ok) {
        form.reset();
        submissionId.current = null;
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  const submitting = status === "submitting";
  const err = (field: ConsultationField) => (errors[field] ? t(errors[field]) : undefined);

  return (
    <SiteLayout>
      <PageHero kicker={t("contact_kicker")} title={t("contact_title")} lead={t("contact_lead")} />

      <section className="container-px mx-auto grid max-w-[1400px] gap-12 py-20 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5">
          <div className="space-y-8">
            {[
              { i: MapPin, t: "contact_address_t", v: "contact_address_v" },
              { i: Phone, t: "contact_phone_t", v: "contact_phone_v" },
              { i: Mail, t: "contact_email_t", v: "contact_email_v" },
            ].map(({ i: Icon, t: tk, v }) => (
              <div key={tk} className="flex gap-4 border-b border-border pb-6">
                <Icon className="mt-1 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    {t(tk as any)}
                  </div>
                  <div className="mt-1 text-base text-foreground">{t(v as any)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 aspect-[4/3] w-full border border-border bg-secondary/50 flex items-center justify-center text-sm text-muted-foreground">
            Google Maps placeholder
          </div>
        </div>

        <div className="md:col-span-7">
          <form
            onSubmit={onSubmit}
            onChange={onFieldChange}
            noValidate
            aria-busy={submitting}
            className="grid gap-5 border border-border bg-background p-8 md:p-10"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <Field
                label={t("form_name")}
                name="name"
                required
                error={err("name")}
                autoComplete="name"
              />
              <Field
                label={t("form_company")}
                name="company"
                error={err("company")}
                autoComplete="organization"
              />
              <Field
                label={t("form_position")}
                name="position"
                error={err("position")}
                autoComplete="organization-title"
              />
              <Field
                label={t("form_email")}
                name="email"
                type="email"
                required
                error={err("email")}
                autoComplete="email"
              />
              <Field
                label={t("form_phone")}
                name="phone"
                type="tel"
                error={err("phone")}
                autoComplete="tel"
              />
            </div>
            <div>
              <label
                htmlFor="field-message"
                className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground"
              >
                {t("form_message")}
              </label>
              <textarea
                id="field-message"
                name="message"
                rows={5}
                maxLength={2000}
                aria-invalid={!!err("message")}
                aria-describedby={err("message") ? "field-message-error" : undefined}
                className={`mt-2 w-full border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none ${
                  err("message") ? "border-destructive" : "border-border"
                }`}
              />
              {err("message") && (
                <p id="field-message-error" className="mt-1.5 text-xs text-destructive">
                  {err("message")}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex items-center justify-center gap-2 bg-primary px-6 py-3.5 text-sm font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-primary"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {submitting ? t("form_sending") : t("form_submit")}
            </button>
            {status === "success" && (
              <div
                role="status"
                className="border-l-2 border-gold bg-secondary/50 p-4 text-sm text-foreground"
              >
                {t("form_sent")}
              </div>
            )}
            {status === "error" && (
              <div
                role="alert"
                className="border-l-2 border-destructive bg-secondary/50 p-4 text-sm text-foreground"
              >
                {t("form_error")}
              </div>
            )}
          </form>
        </div>
      </section>
    </SiteLayout>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  error,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  error?: string;
  autoComplete?: string;
}) {
  const id = `field-${name}`;
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground"
      >
        {label}
        {required && <span className="ml-1 text-gold">*</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        maxLength={name === "phone" ? 32 : 255}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-2 w-full border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none ${
          error ? "border-destructive" : "border-border"
        }`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
