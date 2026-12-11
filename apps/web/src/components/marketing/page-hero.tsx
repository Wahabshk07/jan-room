import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CmsPage } from "@/lib/sanity/types";
import { CmsPortableText } from "./portable-text";

export function PageHero({ page, showHighlights = true }: { page: CmsPage; showHighlights?: boolean }) {
  return (
    <>
      <section className="border-b border-border pb-16 pt-14 sm:pb-20 sm:pt-20">
        {page.eyebrow ? <p className="jr-eyebrow">{page.eyebrow}</p> : null}
        <h1 className="jr-display mt-4 max-w-4xl text-[clamp(2.75rem,6vw,5.5rem)] leading-[.94]">
          {page.headline || page.title}
        </h1>
        {page.intro ? <p className="mt-6 max-w-xl text-[15px] leading-7 text-muted-foreground">{page.intro}</p> : null}
        {(page.primaryCta?.href || page.secondaryCta?.href) ? (
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            {page.primaryCta?.href && page.primaryCta.label ? (
              <Link href={page.primaryCta.href} className="jr-button-primary">
                {page.primaryCta.label} <ArrowUpRight size={16} />
              </Link>
            ) : null}
            {page.secondaryCta?.href && page.secondaryCta.label ? (
              <Link href={page.secondaryCta.href} className="jr-button-secondary">
                {page.secondaryCta.label}
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>
      {showHighlights && page.highlights?.length ? (
        <section className="grid gap-8 border-b border-border py-16 sm:grid-cols-3 sm:py-20">
          {page.highlights.map((item) => (
            <div key={`${item.label}-${item.title}`} className="border-l border-border pl-5">
              {item.label ? <span className="jr-eyebrow">{item.label}</span> : null}
              {item.title ? <h2 className="mt-4 text-base font-semibold">{item.title}</h2> : null}
              {item.body ? <p className="mt-2 max-w-xs text-[13px] leading-6 text-muted-foreground">{item.body}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
      {page.body?.length ? (
        <section className="py-12 sm:py-16">
          <CmsPortableText value={page.body} />
        </section>
      ) : null}
    </>
  );
}
