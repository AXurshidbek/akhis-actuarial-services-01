import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({
  kicker,
  title,
  lead,
}: {
  kicker?: string;
  title: string;
  lead?: string;
}) {
  return (
    <section className="border-b border-border bg-primary text-primary-foreground">
      <div className="container-px mx-auto max-w-[1400px] py-20 md:py-28">
        {kicker && (
          <div className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            {kicker}
          </div>
        )}
        <h1 className="max-w-3xl font-serif text-4xl leading-[1.1] md:text-5xl lg:text-6xl">
          {title}
        </h1>
        {lead && (
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-primary-foreground/75 md:text-lg">
            {lead}
          </p>
        )}
      </div>
    </section>
  );
}
