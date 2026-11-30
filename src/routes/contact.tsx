import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { MapPin, Phone, Mail } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — AKHIS Actuarial Services" },
      { name: "description", content: "Request a confidential consultation with a senior actuary." },
      { property: "og:title", content: "Contact AKHIS" },
      { property: "og:url", content: "/contact" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent(true);
    (e.target as HTMLFormElement).reset();
    setTimeout(() => setSent(false), 6000);
  }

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
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t(tk as any)}</div>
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
          <form onSubmit={onSubmit} className="grid gap-5 border border-border bg-background p-8 md:p-10">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label={t("form_name")} name="name" required />
              <Field label={t("form_company")} name="company" />
              <Field label={t("form_position")} name="position" />
              <Field label={t("form_email")} name="email" type="email" required />
              <Field label={t("form_phone")} name="phone" type="tel" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t("form_message")}
              </label>
              <textarea
                name="message"
                rows={5}
                required
                maxLength={2000}
                className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="mt-2 inline-flex items-center justify-center bg-primary px-6 py-3.5 text-sm font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-navy-light"
            >
              {t("form_submit")}
            </button>
            {sent && (
              <div className="border-l-2 border-gold bg-secondary/50 p-4 text-sm text-foreground">
                {t("form_sent")}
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
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
        {required && <span className="ml-1 text-gold">*</span>}
      </label>
      <input
        name={name}
        type={type}
        required={required}
        maxLength={255}
        className="mt-2 w-full border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none"
      />
    </div>
  );
}
