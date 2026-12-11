import Link from "next/link";
import { ArrowUpRight, LockKeyhole, Radio, Users, Waves } from "lucide-react";
import { AdUnit } from "@/components/adsense/ad-unit";
import { PageHero } from "@/components/marketing/page-hero";
import { getHomePage, getSiteSettings } from "@/lib/sanity/client";
import { buildMetadata, jsonLdScript, siteUrl } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getHomePage();
  return buildMetadata({
    title: "Orpheo — Listen together",
    description: "Create a room, invite your people, and experience music in sync.",
    path: "/",
    seo: page,
  });
}

export default async function HomePage() {
  const [page, settings] = await Promise.all([getHomePage(), getSiteSettings()]);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: settings.siteName,
      url: siteUrl(),
      description: settings.seoDescription || page.seoDescription,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: settings.siteName,
      url: siteUrl(),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <PageHero page={page} showHighlights={false} />
      <section className="grid gap-6 border-b border-border py-12 sm:grid-cols-3 sm:py-14">
        {[
          { icon: Users, label: "Up to 100 listeners" },
          { icon: Waves, label: "Host-led sessions" },
          { icon: LockKeyhole, label: "Private by invitation" },
        ].map((item) => (
          <p key={item.label} className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
            <item.icon size={15} className="text-primary" /> {item.label}
          </p>
        ))}
      </section>
      <AdUnit slot={process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT} className="my-8" />
      <section className="border-b border-border py-16 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="jr-eyebrow">Live rooms</p>
            <h2 className="jr-display mt-3 text-4xl sm:text-5xl">Find your frequency.</h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground">
              Discover real listening rooms from the community—no fabricated previews.
            </p>
          </div>
          <Link href="/rooms" className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">
            Browse every room <ArrowUpRight size={15} />
          </Link>
        </div>
        <Link href="/rooms" className="jr-panel flex items-center justify-between gap-4 p-6 transition hover:border-ring">
          <div>
            <p className="text-sm font-semibold">Open the room directory</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Public sessions update as hosts go live.</p>
          </div>
          <Radio size={18} className="text-primary" />
        </Link>
      </section>
      {page.highlights?.length ? (
        <section id="how" className="grid gap-8 py-16 sm:grid-cols-3 sm:py-20">
          {page.highlights.map((item) => (
            <div key={`${item.label}-${item.title}`} className="border-l border-border pl-5">
              {item.label ? <span className="jr-eyebrow">{item.label}</span> : null}
              {item.title ? <h2 className="mt-4 text-base font-semibold">{item.title}</h2> : null}
              {item.body ? <p className="mt-2 max-w-xs text-[13px] leading-6 text-muted-foreground">{item.body}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
    </>
  );
}
