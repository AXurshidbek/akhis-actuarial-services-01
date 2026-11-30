import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { ArrowLeft, Check } from "lucide-react";

type SvcKey = "ifrs17" | "ias19" | "audit" | "consulting" | "risk" | "analytics";

const SLUG_MAP: Record<string, SvcKey> = {
  "ifrs-17": "ifrs17",
  "ias-19": "ias19",
  "actuarial-audit": "audit",
  "insurance-consulting": "consulting",
  "risk-management": "risk",
  "data-analytics": "analytics",
};

const SCOPES: Record<SvcKey, { en: string[]; ru: string[]; uz: string[] }> = {
  ifrs17: {
    en: ["Gap analysis", "Implementation roadmap", "Measurement model selection (GMM / PAA / VFA)", "Transition and opening balance", "Reporting and disclosures", "Actuarial calculations", "Process and systems transformation", "Training and knowledge transfer"],
    ru: ["Gap-анализ", "Дорожная карта внедрения", "Выбор модели оценки (GMM / PAA / VFA)", "Переход и начальный баланс", "Отчётность и раскрытия", "Актуарные расчёты", "Трансформация процессов и систем", "Обучение и передача знаний"],
    uz: ["Gap-tahlil", "Joriy etish yo'l xaritasi", "Baholash modelini tanlash (GMM / PAA / VFA)", "O'tish va boshlang'ich balans", "Hisobot va oshkor qilish", "Aktuariy hisob-kitoblar", "Jarayonlar va tizimlarni transformatsiya qilish", "O'qitish va bilim uzatish"],
  },
  ias19: {
    en: ["Employee benefit valuation", "Defined benefit pension obligations", "Severance and long-service awards", "Social and post-employment obligations", "Actuarial reports for IFRS reporting", "Audit support and reconciliation", "Sensitivity and scenario analysis"],
    ru: ["Оценка вознаграждений работникам", "Обязательства по пенсионным планам с фиксированными выплатами", "Выходные пособия и долгосрочные премии", "Социальные и постзанятые обязательства", "Актуарные отчёты для МСФО", "Аудиторская поддержка и сверка", "Анализ чувствительности и сценариев"],
    uz: ["Xodimlarga to'lovlarni baholash", "Belgilangan to'lovli pensiya majburiyatlari", "Ishdan bo'shash to'lovlari va uzoq xizmat mukofotlari", "Ijtimoiy va ishdan keyingi majburiyatlar", "IFRS hisoboti uchun aktuariy hisobotlar", "Audit qo'llab-quvvatlash va solishtirish", "Sezgirlik va stsenariy tahlili"],
  },
  audit: {
    en: ["Independent actuarial review", "Reserve validation (Life and Non-Life)", "Solvency and capital adequacy assessment", "Annual statutory actuarial reporting", "Peer review for audit firms", "Methodology benchmarking"],
    ru: ["Независимый актуарный обзор", "Валидация резервов (жизнь и нон-лайф)", "Оценка платёжеспособности и достаточности капитала", "Годовая нормативная актуарная отчётность", "Peer-review для аудиторских фирм", "Бенчмаркинг методологии"],
    uz: ["Mustaqil aktuariy ko'rib chiqish", "Zaxiralarni tasdiqlash (Hayot va Non-Life)", "To'lov qobiliyati va kapital yetarliligini baholash", "Yillik me'yoriy aktuariy hisobot", "Audit firmalari uchun peer-review", "Metodologiya benchmarking"],
  },
  consulting: {
    en: ["Pricing and tariff development", "Reserving (IBNR, UPR, claims)", "Profitability and portfolio analysis", "Product development and design", "Reinsurance optimisation", "Embedded value and appraisal"],
    ru: ["Тарификация и разработка тарифов", "Резервирование (IBNR, UPR, претензии)", "Анализ прибыльности и портфеля", "Разработка и дизайн продуктов", "Оптимизация перестрахования", "Embedded value и оценка"],
    uz: ["Tariflash va tariflarni ishlab chiqish", "Zaxiralash (IBNR, UPR, da'volar)", "Foyda va portfel tahlili", "Mahsulotni ishlab chiqish va dizayn", "Qayta sug'urtani optimallashtirish", "Embedded value va baholash"],
  },
  risk: {
    en: ["Risk modelling and quantification", "Capital adequacy and allocation", "Financial risk analysis (market, credit, liquidity)", "ORSA-style assessments", "Stress testing and scenario analysis", "Risk appetite framework support"],
    ru: ["Моделирование и количественная оценка рисков", "Достаточность и распределение капитала", "Финансовый риск-анализ (рыночный, кредитный, ликвидность)", "Оценки типа ORSA", "Стресс-тестирование и сценарный анализ", "Поддержка фреймворка риск-аппетита"],
    uz: ["Risklarni modellashtirish va miqdoriy baholash", "Kapital yetarliligi va taqsimoti", "Moliyaviy risk tahlili (bozor, kredit, likvidlik)", "ORSA turidagi baholashlar", "Stress-test va stsenariy tahlili", "Risk ishtahasi tizimini qo'llab-quvvatlash"],
  },
  analytics: {
    en: ["Business intelligence platforms", "Actuarial analytics models", "Data warehousing and ETL", "Power BI dashboards and reporting", "Predictive modelling", "Data quality and governance"],
    ru: ["Платформы бизнес-аналитики", "Актуарные аналитические модели", "Хранилища данных и ETL", "Дашборды и отчётность Power BI", "Прогнозное моделирование", "Качество данных и data governance"],
    uz: ["Business intelligence platformalari", "Aktuariy analitik modellar", "Ma'lumotlar omborlari va ETL", "Power BI panellari va hisobotlar", "Bashoratli modellashtirish", "Ma'lumotlar sifati va boshqaruvi"],
  },
};

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const key = SLUG_MAP[params.slug];
    if (!key) throw notFound();
    return { key };
  },
  head: ({ params }) => {
    const slug = params.slug;
    return {
      meta: [
        { title: `${slug.replace("-", " ").toUpperCase()} — AKHIS` },
        { property: "og:url", content: `/services/${slug}` },
      ],
      links: [{ rel: "canonical", href: `/services/${slug}` }],
    };
  },
  component: ServiceDetail,
  notFoundComponent: () => (
    <SiteLayout>
      <PageHero title="Service not found" />
    </SiteLayout>
  ),
});

function ServiceDetail() {
  const { key } = Route.useLoaderData() as { key: SvcKey };
  const { t, lang } = useI18n();
  const titleKey = `svc_${key}_t` as const;
  const bodyKey = `svc_${key}_b` as const;
  const scope = SCOPES[key][lang];

  return (
    <SiteLayout>
      <PageHero kicker={t("services_kicker")} title={t(titleKey as any)} lead={t(bodyKey as any)} />
      <section className="container-px mx-auto grid max-w-[1400px] gap-12 py-20 md:grid-cols-12 md:py-28">
        <div className="md:col-span-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-gold">{t("svc_details")}</div>
          <Link to="/services" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> {t("svc_back")}
          </Link>
        </div>
        <div className="md:col-span-8">
          <ul className="grid gap-4">
            {scope.map((s: string) => (
              <li key={s} className="flex items-start gap-3 border-b border-border pb-4">
                <Check className="mt-1 h-4 w-4 shrink-0 text-gold" />
                <span className="text-base text-foreground/85">{s}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-primary px-6 py-3.5 text-sm font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-navy-light"
            >
              {t("nav_consult")}
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
