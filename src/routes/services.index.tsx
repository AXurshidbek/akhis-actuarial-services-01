import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { ArrowRight, FileCheck2, Calculator, ShieldCheck, TrendingUp, Layers, LineChart, BarChart3, Building2 } from "lucide-react";

export const Route = createFileRoute("/services/")({
  head: () => ({
    meta: [
      { title: "Services — AKHIS Actuarial Services" },
      { name: "description", content: "Practice areas: IFRS 17, IAS 19, actuarial audit, pricing, solvency, risk management and data analytics." },
      { property: "og:title", content: "AKHIS — Services" },
      { property: "og:description", content: "Full-spectrum actuarial advisory across reporting, valuation, pricing and risk." },
      { property: "og:url", content: "/services" },
    ],
    links: [{ rel: "canonical", href: "/services" }],
  }),
  component: ServicesIndex,
});

export const SERVICES = [
  { slug: "ifrs-17", key: "ifrs17", icon: FileCheck2 },
  { slug: "ias-19", key: "ias19", icon: Calculator },
  { slug: "actuarial-audit", key: "audit", icon: ShieldCheck },
  { slug: "insurance-consulting", key: "consulting", icon: TrendingUp },
  { slug: "risk-management", key: "risk", icon: Layers },
  { slug: "data-analytics", key: "analytics", icon: BarChart3 },
] as const;

function ServicesIndex() {
  const { t } = useI18n();
  return (
    <SiteLayout>
      <PageHero kicker={t("services_kicker")} title={t("services_title")} lead={t("services_lead")} />
      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <div className="grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(({ slug, key, icon: Icon }) => (
            <Link
              key={slug}
              to="/services/$slug"
              params={{ slug }}
              className="group bg-background p-8 transition-colors hover:bg-secondary/50"
            >
              <Icon className="h-7 w-7 text-gold" strokeWidth={1.5} />
              <h3 className="mt-5 font-serif text-xl text-primary">{t(`svc_${key}_t` as any)}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(`svc_${key}_b` as any)}</p>
              <div className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary transition-colors group-hover:text-gold">
                {t("svc_details")} <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
