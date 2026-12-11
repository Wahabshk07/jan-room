import Link from "next/link";
import { getPosts } from "@/lib/sanity/client";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata() {
  return buildMetadata({
    title: "Blog — Orpheo",
    description: "Notes on collaborative listening, rooms, and product updates.",
    path: "/blog",
  });
}

export default async function BlogIndexPage() {
  const posts = await getPosts();
  return (
    <section className="py-14 sm:py-20">
      <p className="jr-eyebrow">Journal</p>
      <h1 className="jr-display mt-4 text-[clamp(2.75rem,6vw,5rem)] leading-[.94]">Listening notes.</h1>
      <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted-foreground">
        Essays and product writing from the Orpheo team.
      </p>
      <ul className="mt-12 divide-y divide-border border-y border-border">
        {posts.map((post) => (
          <li key={post._id}>
            <Link href={`/blog/${post.slug}`} className="flex flex-col gap-2 py-6 transition hover:bg-muted/40 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">{post.title}</h2>
                {post.excerpt ? <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted-foreground">{post.excerpt}</p> : null}
              </div>
              {post.publishedAt ? (
                <time dateTime={post.publishedAt} className="shrink-0 text-[11px] uppercase tracking-[.14em] text-muted-foreground">
                  {new Date(post.publishedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                </time>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
