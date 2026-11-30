import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Lang } from "@/lib/i18n/translations";

const LANGS: { code: Lang; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ru", label: "RU" },
  { code: "uz", label: "UZ" },
];

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const nav = [
    { to: "/", label: t("nav_home") },
    { to: "/about", label: t("nav_about") },
    { to: "/why-akhis", label: t("nav_why") },
    { to: "/services", label: t("nav_services") },
    { to: "/team", label: t("nav_team") },
    { to: "/clients", label: t("nav_clients") },
    { to: "/insights", label: t("nav_insights") },
    { to: "/contact", label: t("nav_contact") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container-px mx-auto flex h-20 max-w-[1400px] items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center bg-primary text-primary-foreground">
            <span className="font-serif text-lg leading-none">A</span>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-wide text-primary">AKHIS</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Actuarial Services</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 min-[1400px]:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="whitespace-nowrap text-[13px] font-medium tracking-wide text-foreground/75 transition-colors hover:text-primary"
              activeProps={{ className: "text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1 border border-border px-2.5 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-primary hover:text-primary"
              aria-label="Language"
            >
              {LANGS.find((l) => l.code === lang)?.label}
              <ChevronDown className="h-3 w-3" />
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-1 w-24 border border-border bg-background shadow-md">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLang(l.code);
                      setLangOpen(false);
                    }}
                    className={`block w-full px-3 py-2 text-left text-xs hover:bg-accent ${
                      lang === l.code ? "text-primary font-semibold" : "text-foreground/80"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/contact"
            className="hidden bg-primary px-4 py-2.5 text-xs font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-navy-light md:inline-block"
          >
            {t("nav_consult")}
          </Link>

          <button
            className="min-[1400px]:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background min-[1400px]:hidden">
          <nav className="container-px mx-auto flex max-w-[1400px] flex-col py-4">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="py-2.5 text-sm font-medium text-foreground/80"
                activeProps={{ className: "text-primary" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
