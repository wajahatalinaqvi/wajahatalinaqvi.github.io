import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { formatDate, getPosts, getTags, tagSlug } from "@/lib/blog";

export const dynamicParams = false;
export function generateStaticParams() {
  return getTags().map((tag) => ({ tag: tag.slug }));
}

type Props = { params: Promise<{ tag: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const match = getTags().find((item) => item.slug === tag);
  if (!match) return {};
  return {
    title: `${match.name} articles`,
    description: `Articles by Wajahat Naqvi about ${match.name}: practical notes from building Shopify apps, storefronts, and full-stack web products.`,
    alternates: { canonical: `/blog/tags/${tag}/` },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const match = getTags().find((item) => item.slug === tag);
  if (!match) notFound();
  const posts = getPosts().filter((post) =>
    post.tags.some((name) => tagSlug(name) === tag),
  );
  return (
    <main id="main-content" tabIndex={-1} className="blog container">
      <nav aria-label="Breadcrumb">
        <Link href="/blog/" className="text-link case-back">
          <ArrowLeft size={16} aria-hidden="true" />
          All articles
        </Link>
      </nav>
      <header className="blog-hero">
        <p className="eyebrow">
          <span />
          Topic
        </p>
        <h1>{match.name}</h1>
        <p>
          {match.count} article{match.count > 1 ? "s" : ""} about {match.name}.
        </p>
      </header>
      <ol className="post-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <article className="post-card">
              <p className="post-card-meta">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                <span aria-hidden="true">·</span>
                {post.readingMinutes} min read
              </p>
              <h2>
                <Link href={`/blog/${post.slug}/`}>
                  {post.title}
                  <ArrowUpRight size={22} aria-hidden="true" />
                </Link>
              </h2>
              <p>{post.description}</p>
            </article>
          </li>
        ))}
      </ol>
    </main>
  );
}
