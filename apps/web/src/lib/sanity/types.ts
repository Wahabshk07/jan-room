export type SeoFields = { seoTitle?: string | null; seoDescription?: string | null };

export type NavLink = { label: string; href: string };

export type SiteSettings = SeoFields & {
  siteName: string;
  tagline?: string | null;
  navLinks?: NavLink[] | null;
  footerText?: string | null;
};

export type Cta = { label?: string | null; href?: string | null };

export type Highlight = { label?: string | null; title?: string | null; body?: string | null };

export type CmsPage = SeoFields & {
  _id: string;
  title: string;
  slug: string;
  eyebrow?: string | null;
  headline?: string | null;
  intro?: string | null;
  primaryCta?: Cta | null;
  secondaryCta?: Cta | null;
  highlights?: Highlight[] | null;
  body?: unknown[] | null;
  _updatedAt?: string;
};

export type CmsPost = SeoFields & {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  coverImage?: { asset?: { _ref?: string }; alt?: string } | null;
  publishedAt?: string | null;
  contentPillar?: string | null;
  paidDisclosure?: boolean | null;
  body?: unknown[] | null;
  _updatedAt?: string;
};
