import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Rss } from "lucide-react";
import { formatDate, getPosts, getTags } from "@/lib/blog";
import { blogGraph, jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Blog: Shopify, React & Laravel development notes",
  description:
    "Articles by Wajahat Naqvi on Shopify app development, Liquid storefronts, React interfaces, Laravel APIs, and building fast, accessible websites.",
  alternates: {
    canonical: "/blog/",
    types: { "application/rss+xml": "/blog/rss.xml" },
  },
  openGraph: {
    title: "Blog — Wajahat Naqvi",
    description:
      "Notes on Shopify app development, Liquid storefronts, React, Laravel, and building for the web.",
    url: "/blog/",
    type: "website",
    images: [{ url: "/images/social-card.png", width: 1200, height: 630 }],
  },
};

export default function BlogIndex() {
  const posts = getPosts();
  const tags = getTags();
  return (
    <main id="main-content" tabIndex={-1} className="blog container">
      <header className="blog-hero">
        <p className="eyebrow">
          <span />
          Writing
        </p>
        <h1>Notes from building for the web.</h1>
        <p>
          Shopify apps, Liquid storefronts, React interfaces, Laravel APIs, and
          the lessons in between.
        </p>
        <a className="blog-rss text-link" href="/blog/rss.xml">
          <Rss size={15} aria-hidden="true" /> RSS feed
        </a>
      </header>
      {tags.length > 0 && (
        <nav className="blog-tags" aria-label="Browse by topic">
          {tags.map((tag) => (
            <Link key={tag.slug} href={`/blog/tags/${tag.slug}/`}>
              {tag.name}
              <small>{tag.count}</small>
            </Link>
          ))}
        </nav>
      )}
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
              {post.tags.length > 0 && (
                <ul className="tech-list" aria-label="Topics">
                  {post.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
            </article>
          </li>
        ))}
      </ol>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(blogGraph(posts))}
      />
    </main>
  );
}
