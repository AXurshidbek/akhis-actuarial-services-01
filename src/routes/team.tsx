import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import founderImg from "@/assets/founder.jpg";
import { User } from "lucide-react";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team — AKHIS Actuarial Services" },
      { name: "description", content: "Executive leadership and senior actuarial practitioners at AKHIS." },
      { property: "og:title", content: "AKHIS — Team" },
      { property: "og:url", content: "/team" },
    ],
    links: [{ rel: "canonical", href: "/team" }],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { t } = useI18n();
  const others = [
    { role: t("team_placeholder_role_1") },
    { role: t("team_placeholder_role_2") },
    { role: t("team_placeholder_role_3") },
  ];
  return (
    <SiteLayout>
      <PageHero kicker={t("team_kicker")} title={t("team_title")} lead={t("team_lead")} />

      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        {/* Founder */}
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src={founderImg}
              alt={t("founder_name")}
              width={896}
              height={1152}
              loading="lazy"
              className="w-full object-cover grayscale-[15%]"
            />
          </div>
          <div className="md:col-span-7">
            <div className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-gold">{t("founder_kicker")}</div>
            <h2 className="font-serif text-3xl text-primary md:text-4xl">{t("founder_name")}</h2>
            <div className="mt-2 text-sm text-muted-foreground">{t("founder_role")}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-gold">{t("founder_degree")}</div>
            <p className="mt-6 text-base leading-relaxed text-foreground/85">{t("founder_message")}</p>
            <ul className="mt-6 grid gap-2 text-sm text-foreground/80">
              <li>• {t("founder_cred_1")}</li>
              <li>• {t("founder_cred_2")}</li>
              <li>• {t("founder_cred_3")}</li>
              <li>• {t("founder_cred_4")}</li>
            </ul>
          </div>
        </div>

        {/* Others */}
        <div className="mt-20 grid gap-px bg-border md:grid-cols-3">
          {others.map((m, i) => (
            <div key={i} className="bg-background p-8">
              <div className="flex h-40 w-full items-center justify-center bg-secondary">
                <User className="h-16 w-16 text-muted-foreground/40" strokeWidth={1} />
              </div>
              <h3 className="mt-5 font-serif text-lg text-primary">{t("team_member")}</h3>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-gold">{m.role}</div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Certified actuary with international audit and reporting experience.
              </p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
