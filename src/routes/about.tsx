import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Compass, Eye, Gem, Globe2 } from "lucide-react";
import founderImg from "@/assets/Shamsuddinov_Bahodir_Raximovich.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — AKHIS Actuarial Services" },
      { name: "description", content: "Independent actuarial consultancy serving insurers, banks, pension funds and regulators." },
      { property: "og:title", content: "About AKHIS" },
      { property: "og:description", content: "Independent actuarial consultancy serving insurers, banks, pension funds and regulators." },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

const timeline = ["tl_1", "tl_2", "tl_3", "tl_4", "tl_5"] as const;
const aboutStats = [
  { n: "25+", k: "stat_1" },
  { n: "100+", k: "stat_2" },
  { n: "50+", k: "stat_3" },
  { n: "10 000+", k: "stat_4" },
] as const;

function AboutPage() {
  const { t } = useI18n();
  return (
    <SiteLayout>
      <PageHero kicker={t("about_kicker")} title={t("about_title")} lead={t("about_lead")} />

      {/* Overview — flyer-inspired: geometric accents + framed portrait + stat strip */}
      <section className="relative overflow-hidden bg-background">
        {/* Diagonal navy/gold geometric accents */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-32 hidden h-[28rem] w-[28rem] rotate-12 bg-primary/[0.04] md:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-[-6rem] hidden h-64 w-64 -rotate-12 bg-gold/15 md:block"
        />

        <div className="container-px relative mx-auto grid max-w-[1400px] gap-12 py-20 md:grid-cols-12 md:py-28">
          {/* Portrait with gold corner frame */}
          <div className="md:col-span-5">
            <div className="relative mx-auto max-w-md">
              <div
                aria-hidden
                className="absolute -left-3 -top-3 h-20 w-20 border-l-2 border-t-2 border-gold md:-left-4 md:-top-4"
              />
              <div
                aria-hidden
                className="absolute -bottom-3 -right-3 h-20 w-20 border-b-2 border-r-2 border-gold md:-bottom-4 md:-right-4"
              />
              <div className="absolute -bottom-6 -right-6 hidden h-32 w-32 bg-primary md:block" />
              <img
                src={founderImg}
                alt="AKHIS leadership"
                loading="lazy"
                className="relative z-10 aspect-[4/5] w-full object-cover grayscale-[15%]"
              />
              <div className="relative z-10 -mt-px bg-primary px-6 py-4 text-primary-foreground">
                <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                  {t("founder_kicker")}
                </div>
                <div className="mt-1 font-serif text-lg">{t("founder_name")}</div>
                <div className="text-sm text-primary-foreground/70">{t("founder_role")}</div>
              </div>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-gold">01 — {t("about_kicker")}</div>
            <h2 className="font-serif text-3xl text-primary md:text-4xl">{t("about_overview_title")}</h2>
            <div className="mt-4 h-[2px] w-16 bg-gold" />
            <div className="mt-6 space-y-5 text-base leading-relaxed text-foreground/85">
              <p>{t("about_overview_p1")}</p>
              <p>{t("about_overview_p2")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* By the Numbers — gold numerals on navy */}
      <section className="relative overflow-hidden border-y border-border bg-primary text-primary-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rotate-45 bg-gold/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 -bottom-32 h-80 w-80 -rotate-12 bg-primary-foreground/[0.04]"
        />
        <div className="container-px relative mx-auto max-w-[1400px] py-16 md:py-20">
          <div className="grid gap-10 md:grid-cols-4">
            {aboutStats.map(({ n, k }) => (
              <div key={k} className="relative pl-6">
                <span aria-hidden className="absolute left-0 top-2 h-12 w-[3px] bg-gold" />
                <div className="font-serif text-5xl leading-none text-gold md:text-6xl">{n}</div>
                <div className="mt-3 text-sm uppercase tracking-[0.18em] text-primary-foreground/75">
                  {t(k as any)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="border-t border-border bg-secondary/40">
        <div className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
          <div className="mb-12 text-xs font-semibold uppercase tracking-[0.22em] text-gold">{t("timeline_title")}</div>
          <div className="relative grid gap-px bg-border md:grid-cols-5">
            {timeline.map((k) => (
              <div key={k} className="bg-background p-6">
                <div className="font-serif text-2xl text-gold">{t(`${k}_y` as any)}</div>
                <div className="mt-3 font-serif text-base text-primary">{t(`${k}_t` as any)}</div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`${k}_b` as any)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission / Vision / Values */}
      <section className="container-px mx-auto grid max-w-[1400px] gap-px bg-border py-0 md:grid-cols-3">
        {[
          { i: Compass, t: "mission_title", b: "mission_body" },
          { i: Eye, t: "vision_title", b: "vision_body" },
          { i: Gem, t: "values_title", b: "values_body" },
        ].map(({ i: Icon, t: tk, b }) => (
          <div key={tk} className="bg-background p-10">
            <Icon className="h-7 w-7 text-gold" strokeWidth={1.5} />
            <h3 className="mt-5 font-serif text-xl text-primary">{t(tk as any)}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(b as any)}</p>
          </div>
        ))}
      </section>

      {/* Memberships */}
      <section className="border-t border-border bg-primary text-primary-foreground">
        <div className="container-px mx-auto grid max-w-[1400px] gap-10 py-16 md:grid-cols-12 md:py-20">
          <div className="md:col-span-4">
            <Globe2 className="h-8 w-8 text-gold" strokeWidth={1.5} />
            <h2 className="mt-5 font-serif text-2xl md:text-3xl">{t("memberships_title")}</h2>
          </div>
          <p className="text-base leading-relaxed text-primary-foreground/80 md:col-span-8">
            {t("memberships_body")}
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
