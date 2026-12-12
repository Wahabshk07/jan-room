export const siteSettingsQuery = `*[_type == "siteSettings"][0]{
  siteName, tagline, navLinks[]{label, href}, footerText, seoTitle, seoDescription
}`;

export const pageBySlugQuery = `*[_type == "page" && slug.current == $slug][0]{
  _id, title, "slug": slug.current, eyebrow, headline, intro,
  primaryCta, secondaryCta, highlights[]{label, title, body},
  body, seoTitle, seoDescription, _updatedAt
}`;

export const pagesSitemapQuery = `*[_type == "page" && defined(slug.current)]{
  "slug": slug.current, _updatedAt
}`;

export const postsQuery = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc){
  _id, title, "slug": slug.current, excerpt, coverImage, publishedAt, contentPillar, paidDisclosure, seoTitle, seoDescription, _updatedAt
}`;

export const postBySlugQuery = `*[_type == "post" && slug.current == $slug][0]{
  _id, title, "slug": slug.current, excerpt, coverImage, publishedAt, contentPillar, paidDisclosure, body, seoTitle, seoDescription, _updatedAt
}`;
