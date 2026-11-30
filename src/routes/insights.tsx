import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import insightsImg from "@/assets/insights.jpg";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Insights — AKHIS Actuarial Services" },
      { name: "description", content: "Technical commentary on IFRS 17, IAS 19, insurance, risk and analytics." },
      { property: "og:title", content: "AKHIS — Insights" },
      { property: "og:url", content: "/insights" },
    ],
    links: [{ rel: "canonical", href: "/insights" }],
  }),
  component: InsightsPage,
});

const CATEGORIES = ["IFRS 17", "IAS 19", "Insurance", "Risk Management", "Analytics", "Regulation"] as const;

const ARTICLES = [
  { cat: "IFRS 17", t: "Measurement models under IFRS 17: choosing between GMM, PAA and VFA", d: "Practical considerations when selecting a measurement model for short-duration and participating contracts." },
  { cat: "IAS 19", t: "Long-service awards: hidden materiality in employee benefit valuations", d: "Why severance and seniority bonuses often produce larger liabilities than expected on first-time adoption." },
  { cat: "Risk Management", t: "From ORSA to capital allocation: a pragmatic framework", d: "A staged approach to embedding risk-based capital thinking in mid-sized insurers." },
  { cat: "Insurance", t: "Reserving for medical lines: data quality first, methodology second", d: "Why even sophisticated reserving methods produce poor results without disciplined data preparation." },
  { cat: "Analytics", t: "Power BI dashboards for actuarial reporting", d: "Translating technical actuarial output into board-ready visualisations." },
  { cat: "Regulation", t: "Aligning national reporting with IFRS principles", d: "Bridging local statutory templates and group-level IFRS disclosures." },
];

function InsightsPage() {
  const { t } = useI18n();
  const [cat, setCat] = useState<string>("all");
  const filtered = cat === "all" ? ARTICLES : ARTICLES.filter((a) => a.cat === cat);

  return (
    <SiteLayout>
      <PageHero kicker={t("insights_kicker")} title={t("insights_title")} lead={t("insights_lead")} />

      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <div className="mb-10 flex flex-wrap gap-2">
          <button
            onClick={() => setCat("all")}
            className={`border px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              cat === "all" ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground/70 hover:border-primary"
            }`}
          >
            {t("cat_all")}
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`border px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
                cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground/70 hover:border-primary"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a, i) => (
            <article key={i} className="group flex flex-col bg-background">
              <div
                className="aspect-[16/10] w-full bg-cover bg-center"
                style={{ backgroundImage: `url(${insightsImg})` }}
              />
              <div className="flex flex-1 flex-col p-6">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">{a.cat}</div>
                <h3 className="mt-3 font-serif text-lg leading-tight text-primary">{a.t}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{a.d}</p>
                <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary group-hover:text-gold">
                  {t("insights_read")} <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
