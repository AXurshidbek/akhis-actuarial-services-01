import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Award, GraduationCap, Globe2, BarChart3, Building2, Calculator, FileCheck2, LineChart, Layers, TrendingUp } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import founderImg from "@/assets/Shamsuddinov_Bahodir_Raximovich.jpg";
import heroBg from "@/assets/hero-bg.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AKHIS Actuarial Services — IFRS 17, IAS 19 & Risk Advisory" },
      { name: "description", content: "25+ years of actuarial expertise for insurers, banks, pension funds and large enterprises. IFRS 17, IAS 19, audit, pricing and risk." },
      { property: "og:title", content: "AKHIS Actuarial Services" },
      { property: "og:description", content: "Independent actuarial advisory under IFRS 17, IAS 19 and national standards." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

const services = [
  { key: "ifrs17", slug: "ifrs-17", icon: FileCheck2 },
  { key: "ias19", slug: "ias-19", icon: Calculator },
  { key: "audit", slug: "actuarial-audit", icon: ShieldCheck },
  { key: "pricing", slug: "insurance-consulting", icon: TrendingUp },
  { key: "solvency", slug: "risk-management", icon: Layers },
  { key: "risk", slug: "risk-management", icon: LineChart },
] as const;

const trust = ["trust_1", "trust_2", "trust_3", "trust_4"] as const;
const stats = [
  { n: "25+", k: "stat_1" },
  { n: "100+", k: "stat_2" },
  { n: "50+", k: "stat_3" },
  { n: "10 000+", k: "stat_4" },
] as const;

function HomePage() {
  const { t } = useI18n();

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `url(${heroBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/95 to-primary/60" />
        <div className="container-px relative mx-auto max-w-[1400px] py-24 md:py-32 lg:py-40">
          <div className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            <span className="h-px w-10 bg-gold" />
            AKHIS Actuarial Services
          </div>
          <h1 className="max-w-4xl font-serif text-4xl leading-[1.05] md:text-5xl lg:text-6xl xl:text-7xl">
            {t("hero_title")}
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-primary-foreground/80 md:text-lg">
            {t("hero_sub")}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-gold px-6 py-3.5 text-sm font-semibold tracking-wide text-gold-foreground transition-colors hover:bg-gold/90"
            >
              {t("hero_cta1")} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 border border-primary-foreground/30 px-6 py-3.5 text-sm font-semibold tracking-wide text-primary-foreground transition-colors hover:border-gold hover:text-gold"
            >
              {t("hero_cta2")}
            </Link>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border bg-secondary/40">
        <div className="container-px mx-auto grid max-w-[1400px] grid-cols-2 gap-6 py-8 md:grid-cols-4">
          {trust.map((k) => (
            <div key={k} className="flex items-center gap-3 text-sm font-medium text-foreground/80">
              <ShieldCheck className="h-5 w-5 shrink-0 text-gold" />
              {t(k)}
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border">
        <div className="container-px mx-auto grid max-w-[1400px] gap-px bg-border md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.k} className="bg-background px-6 py-12 text-center md:px-8 md:py-16">
              <div className="font-serif text-4xl text-primary md:text-5xl">{s.n}</div>
              <div className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t(s.k)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <div className="mb-12 max-w-2xl">
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-gold">{t("services_kicker")}</div>
          <h2 className="font-serif text-3xl text-primary md:text-4xl">{t("services_title")}</h2>
          <p className="mt-4 text-base text-muted-foreground">{t("services_lead")}</p>
        </div>
        <div className="grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
          {services.map(({ key, slug, icon: Icon }) => (
            <Link
              key={key}
              to="/services/$slug"
              params={{ slug }}
              className="group relative bg-background p-8 transition-colors hover:bg-secondary/50"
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

      {/* Founder */}
      <section className="border-t border-border bg-secondary/40">
        <div className="container-px mx-auto grid max-w-[1400px] gap-12 py-20 md:grid-cols-12 md:py-28">
          <div className="md:col-span-5">
            <div className="relative">
              <img
                src={founderImg}
                alt={t("founder_name")}
                width={896}
                height={1152}
                loading="lazy"
                className="w-full object-cover grayscale-[15%]"
              />
              <div className="absolute -bottom-3 -right-3 hidden h-24 w-24 border-b-2 border-r-2 border-gold md:block" />
            </div>
          </div>
          <div className="md:col-span-7">
            <div className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-gold">{t("founder_kicker")}</div>
            <h2 className="font-serif text-3xl text-primary md:text-4xl">{t("founder_title")}</h2>
            <p className="mt-6 border-l-2 border-gold pl-5 font-serif text-lg italic leading-relaxed text-foreground/85 md:text-xl">
              “{t("founder_message")}”
            </p>
            <div className="mt-8 border-t border-border pt-6">
              <div className="font-serif text-xl text-primary">{t("founder_name")}</div>
              <div className="mt-1 text-sm text-muted-foreground">{t("founder_role")}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-gold">{t("founder_degree")}</div>
            </div>
            <ul className="mt-6 grid gap-3 text-sm text-foreground/80">
              {(["founder_cred_1", "founder_cred_2", "founder_cred_3", "founder_cred_4"] as const).map((k) => (
                <li key={k} className="flex gap-3">
                  <Award className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-primary text-primary-foreground">
        <div className="container-px mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-6 py-16 md:flex-row md:items-center md:py-20">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl md:text-3xl">{t("cta_title")}</h2>
            <p className="mt-3 text-primary-foreground/75">{t("cta_sub")}</p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-gold px-6 py-3.5 text-sm font-semibold tracking-wide text-gold-foreground transition-colors hover:bg-gold/90"
          >
            {t("nav_consult")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
