import type { MetadataRoute } from 'next';
import { getSitemapEntries } from '@/lib/sanity/client';
import { siteUrl } from '@/lib/seo';

const STATIC = ['/', '/about', '/features', '/privacy', '/terms', '/blog', '/rooms'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { pages, posts } = await getSitemapEntries();
  const pageEntries = pages
    .filter((page) => page.slug && page.slug !== 'home')
    .map((page) => ({
      url: `${base}/${page.slug}`,
      lastModified: page._updatedAt ? new Date(page._updatedAt) : new Date(),
    }));
  const postEntries = posts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: post._updatedAt || post.publishedAt ? new Date(post._updatedAt || post.publishedAt!) : new Date(),
  }));

  return [
    ...STATIC.map((path) => ({ url: `${base}${path === '/' ? '' : path}`, lastModified: new Date() })),
    ...pageEntries,
    ...postEntries,
  ];
}
