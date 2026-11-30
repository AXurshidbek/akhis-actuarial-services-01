import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { CLIENTS } from "@/data/clients";

export const Route = createFileRoute("/clients")({
  head: () => ({
    meta: [
      { title: "Clients — AKHIS Actuarial Services" },
      {
        name: "description",
        content:
          "Insurance companies and major enterprises of Uzbekistan that trust AKHIS with their actuarial work.",
      },
      { property: "og:title", content: "AKHIS — Clients" },
      { property: "og:url", content: "/clients" },
    ],
    links: [{ rel: "canonical", href: "/clients" }],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  const { t } = useI18n();
  return (
    <SiteLayout>
      <PageHero kicker={t("clients_kicker")} title={t("clients_title")} lead={t("clients_lead")} />

      <section className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {CLIENTS.map((client) => (
            <li
              key={client.id}
              className="flex flex-col items-center bg-background p-8 text-center transition-colors hover:bg-secondary/50"
            >
              <div className="flex h-28 w-full items-center justify-center">
                <img
                  src={client.logo}
                  alt={client.name}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <h2 className="mt-6 font-sans text-sm font-medium leading-snug text-primary">
                {client.name}
              </h2>
            </li>
          ))}
        </ul>
      </section>
    </SiteLayout>
  );
}
