import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/login', '/register', '/forgot-password', '/reset-password', '/invite/', '/*/music'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
