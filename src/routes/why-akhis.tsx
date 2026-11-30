import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Clock, BadgeCheck, FileCheck2, Calculator, Globe2, Handshake, BarChart3, Scale, MapPin } from "lucide-react";

export const Route = createFileRoute("/why-akhis")({
  head: () => ({
    meta: [
      { title: "Why AKHIS — Actuarial Expertise You Can Audit" },
      { name: "description", content: "Senior-led engagements, certified actuaries, IFRS 17 and IAS 19 expertise, Big Four cooperation." },
      { property: "og:title", content: "Why AKHIS" },
      { property: "og:description", content: "Senior-led engagements with certified actuaries and international audit experience." },
      { property: "og:url", content: "/why-akhis" },
    ],
    links: [{ rel: "canonical", href: "/why-akhis" }],
  }),
  component: WhyPage,
});

const items = [
  { i: Clock, k: 1 },
  { i: BadgeCheck, k: 2 },
  { i: FileCheck2, k: 3 },
  { i: Calculator, k: 4 },
  { i: Globe2, k: 5 },
  { i: Handshake, k: 6 },
  { i: BarChart3, k: 7 },
  { i: Scale, k: 8 },
  { i: MapPin, k: 9 },
];

function WhyPage() {
  const { t } = useI18n();
  return (
    <SiteLayout>
      <PageHero kicker={t("why_kicker")} title={t("why_title")} lead={t("why_lead")} />
      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <div className="grid gap-px bg-border md:grid-cols-2 lg:grid-cols-3">
          {items.map(({ i: Icon, k }) => (
            <div key={k} className="bg-background p-8">
              <Icon className="h-7 w-7 text-gold" strokeWidth={1.5} />
              <h3 className="mt-5 font-serif text-lg text-primary">{t(`why_${k}_t` as any)}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(`why_${k}_b` as any)}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
