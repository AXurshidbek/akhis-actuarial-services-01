import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function SiteFooter() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border/60 bg-primary text-primary-foreground">
      <div className="container-px mx-auto max-w-[1400px] py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center border border-gold/60 bg-transparent">
                <span className="font-serif text-lg leading-none text-gold">A</span>
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-wide">AKHIS</div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60">Actuarial Services</div>
              </div>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-primary-foreground/70">
              {t("footer_tag")}
            </p>
          </div>

          <div>
            <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">{t("footer_company")}</div>
            <ul className="space-y-2.5 text-sm text-primary-foreground/80">
              <li><Link to="/about" className="hover:text-gold">{t("nav_about")}</Link></li>
              <li><Link to="/why-akhis" className="hover:text-gold">{t("nav_why")}</Link></li>
              <li><Link to="/team" className="hover:text-gold">{t("nav_team")}</Link></li>
              <li><Link to="/clients" className="hover:text-gold">{t("nav_clients")}</Link></li>
              <li><Link to="/insights" className="hover:text-gold">{t("nav_insights")}</Link></li>
            </ul>
          </div>

          <div>
            <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">{t("footer_practice")}</div>
            <ul className="space-y-2.5 text-sm text-primary-foreground/80">
              <li><Link to="/services/$slug" params={{ slug: "ifrs-17" }} className="hover:text-gold">IFRS 17</Link></li>
              <li><Link to="/services/$slug" params={{ slug: "ias-19" }} className="hover:text-gold">IAS 19</Link></li>
              <li><Link to="/services/$slug" params={{ slug: "actuarial-audit" }} className="hover:text-gold">{t("svc_audit_t")}</Link></li>
              <li><Link to="/services/$slug" params={{ slug: "insurance-consulting" }} className="hover:text-gold">{t("svc_consulting_t")}</Link></li>
              <li><Link to="/services/$slug" params={{ slug: "risk-management" }} className="hover:text-gold">{t("svc_risk_t")}</Link></li>
              <li><Link to="/services/$slug" params={{ slug: "data-analytics" }} className="hover:text-gold">{t("svc_analytics_t")}</Link></li>
            </ul>
          </div>

          <div>
            <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">{t("footer_contact")}</div>
            <ul className="space-y-2.5 text-sm text-primary-foreground/80">
              <li>{t("contact_address_v")}</li>
              <li>{t("contact_phone_v")}</li>
              <li>{t("contact_email_v")}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/60 md:flex-row md:items-center">
          <div>© {year} AKHIS Actuarial Services. {t("footer_rights")}</div>
          <div className="tracking-wide uppercase text-[10px]">IFRS 17 · IAS 19 · Risk · Analytics</div>
        </div>
      </div>
    </footer>
  );
}
