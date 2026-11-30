import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { TEAM } from "@/data/team";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team — AKHIS Actuarial Services" },
      {
        name: "description",
        content: "Executive leadership and senior actuarial practitioners at AKHIS.",
      },
      { property: "og:title", content: "AKHIS — Team" },
      { property: "og:url", content: "/team" },
    ],
    links: [{ rel: "canonical", href: "/team" }],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { t, lang } = useI18n();
  return (
    <SiteLayout>
      <PageHero kicker={t("team_kicker")} title={t("team_title")} lead={t("team_lead")} />

      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <ul className="divide-y divide-border">
          {TEAM.map((member) => {
            const { name, headline, bio } = member.content[lang];
            return (
              <li key={member.id} className="py-16 first:pt-0 last:pb-0 md:py-20">
                <article className="grid gap-10 md:grid-cols-12 md:gap-12">
                  <div className="md:col-span-4">
                    <img
                      src={member.photo}
                      alt={name}
                      loading="lazy"
                      className="mx-auto aspect-[4/5] w-full max-w-sm object-cover object-top grayscale-[15%] md:max-w-none"
                    />
                  </div>
                  <div className="md:col-span-8">
                    <h2 className="font-serif text-3xl text-primary md:text-4xl">{name}</h2>
                    {headline && (
                      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {headline}
                      </div>
                    )}
                    <div className="mt-6 h-[2px] w-16 bg-gold" />
                    <p className="mt-6 text-base leading-relaxed text-foreground/85">{bio}</p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </section>
    </SiteLayout>
  );
}
