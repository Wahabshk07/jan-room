import type { Metadata } from 'next';
import type { SeoFields } from '@/lib/sanity/types';

export function siteUrl() {
  return (process.env.WEB_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export function buildMetadata({
  title,
  description,
  path = '/',
  seo,
}: {
  title: string;
  description: string;
  path?: string;
  seo?: SeoFields | null;
}): Metadata {
  const finalTitle = seo?.seoTitle || title;
  const finalDescription = seo?.seoDescription || description;
  const url = `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  return {
    title: finalTitle,
    description: finalDescription,
    alternates: { canonical: url },
    openGraph: {
      title: finalTitle,
      description: finalDescription,
      url,
      siteName: 'Orpheo',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: finalTitle,
      description: finalDescription,
    },
  };
}

export function jsonLdScript(data: Record<string, unknown> | Array<Record<string, unknown>>) {
  return {
    __html: JSON.stringify(data).replace(/</g, '\\u003c'),
  };
}
