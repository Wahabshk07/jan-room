import { createClient, type SanityClient } from '@sanity/client';
import {
  fallbackHome, fallbackPages, fallbackPosts, fallbackSettings,
} from './fallbacks';
import {
  pageBySlugQuery, pagesSitemapQuery, postBySlugQuery, postsQuery, siteSettingsQuery,
} from './queries';
import type { CmsPage, CmsPost, SiteSettings } from './types';

export const sanityConfigured = Boolean(
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID && process.env.NEXT_PUBLIC_SANITY_DATASET,
);

let client: SanityClient | null = null;

function getClient() {
  if (!sanityConfigured) return null;
  if (!client) {
    client = createClient({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
      apiVersion: '2025-01-01',
      useCdn: true,
      token: process.env.SANITY_API_READ_TOKEN || undefined,
    });
  }
  return client;
}

async function fetchSanity<T>(query: string, params: Record<string, unknown> = {}): Promise<T | null> {
  const sanity = getClient();
  if (!sanity) return null;
  try {
    return await sanity.fetch<T>(query, params);
  } catch {
    return null;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return (await fetchSanity<SiteSettings>(siteSettingsQuery)) ?? fallbackSettings;
}

export async function getPageBySlug(slug: string): Promise<CmsPage | null> {
  const page = await fetchSanity<CmsPage>(pageBySlugQuery, { slug });
  if (page) return page;
  return fallbackPages[slug] ?? null;
}

export async function getHomePage(): Promise<CmsPage> {
  return (await getPageBySlug('home')) ?? fallbackHome;
}

export async function getPosts(): Promise<CmsPost[]> {
  const posts = await fetchSanity<CmsPost[]>(postsQuery);
  return posts?.length ? posts : fallbackPosts;
}

export async function getPostBySlug(slug: string): Promise<CmsPost | null> {
  const post = await fetchSanity<CmsPost>(postBySlugQuery, { slug });
  if (post) return post;
  return fallbackPosts.find((item) => item.slug === slug) ?? null;
}

export async function getSitemapEntries() {
  const pages = (await fetchSanity<Array<{ slug: string; _updatedAt?: string }>>(pagesSitemapQuery))
    ?? Object.keys(fallbackPages).map((slug) => ({ slug, _updatedAt: undefined }));
  const posts = await getPosts();
  return { pages, posts };
}
