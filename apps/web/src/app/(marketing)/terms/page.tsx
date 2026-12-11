import { notFound } from "next/navigation";
import { PageHero } from "@/components/marketing/page-hero";
import { getPageBySlug } from "@/lib/sanity/client";
import { buildMetadata, jsonLdScript, siteUrl } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageBySlug("terms");
  if (!page) return {};
  return buildMetadata({ title: `${page.title} — Orpheo`, description: page.intro || "", path: "/terms", seo: page });
}

export default async function TermsPage() {
  const page = await getPageBySlug("terms");
  if (!page) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: page.seoTitle || page.title,
          description: page.seoDescription || page.intro,
          url: `${siteUrl()}/terms`,
        })}
      />
      <PageHero page={page} showHighlights={false} />
    </>
  );
}
