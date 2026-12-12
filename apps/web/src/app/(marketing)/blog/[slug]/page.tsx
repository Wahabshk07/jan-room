import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CmsPortableText } from "@/components/marketing/portable-text";
import { getPostBySlug, getPosts } from "@/lib/sanity/client";
import { urlForImage } from "@/lib/sanity/image";
import { buildMetadata, jsonLdScript, siteUrl } from "@/lib/seo";

export const revalidate = 60;

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return buildMetadata({
    title: `${post.title} — Orpheo`,
    description: post.excerpt || "",
    path: `/blog/${post.slug}`,
    seo: post,
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const cover = post.coverImage ? urlForImage(post.coverImage)?.width(1400).height(788).url() : null;

  return (
    <article className="py-14 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript({
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.seoTitle || post.title,
          description: post.seoDescription || post.excerpt,
          datePublished: post.publishedAt,
          url: `${siteUrl()}/blog/${post.slug}`,
        })}
      />
      <Link href="/blog" className="inline-flex items-center gap-2 text-[12px] text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} /> All posts
      </Link>
      <p className="jr-eyebrow mt-8">{post.contentPillar ? post.contentPillar.replace(/-/g, " ") : "Blog"}</p>
      <h1 className="jr-display mt-4 max-w-4xl text-[clamp(2.5rem,5.5vw,4.5rem)] leading-[.94]">{post.title}</h1>
      {post.publishedAt ? (
        <time dateTime={post.publishedAt} className="mt-4 block text-[11px] uppercase tracking-[.14em] text-muted-foreground">
          {new Date(post.publishedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
        </time>
      ) : null}
      {post.paidDisclosure ? (
        <p role="note" className="mt-4 max-w-2xl border border-border bg-muted px-3 py-2 text-[12px] leading-5 text-muted-foreground">
          This piece includes paid or sponsored placement. Editorial independence rules still apply.
        </p>
      ) : null}
      {post.excerpt ? <p className="mt-6 max-w-2xl text-[15px] leading-7 text-muted-foreground">{post.excerpt}</p> : null}
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="mt-10 w-full border border-border object-cover" />
      ) : null}
      <div className="mt-10">
        <CmsPortableText value={post.body} />
      </div>
    </article>
  );
}
