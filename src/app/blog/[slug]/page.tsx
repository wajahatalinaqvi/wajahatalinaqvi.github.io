import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Linkedin } from "lucide-react";
import {
  formatDate,
  getPost,
  getPosts,
  relatedPosts,
  tagSlug,
} from "@/lib/blog";
import { profile } from "@/content/profile";
import { blogPostingGraph, jsonLd, postOgImage } from "@/lib/seo";

export const dynamicParams = false;
export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPosts().find((item) => item.slug === slug);
  if (!post) return {};
  const image = {
    url: postOgImage(slug),
    width: 1200,
    height: 630,
    alt: post.title,
  };
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: profile.name, url: `${profile.url}/` }],
    alternates: {
      canonical: `/blog/${slug}/`,
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: `/blog/${slug}/`,
      siteName: "Wajahat Naqvi",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [`${profile.url}/`],
      tags: post.tags,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [image.url],
    },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const url = `${profile.url}/blog/${slug}/`;
  const related = relatedPosts(post);
  const share = encodeURIComponent(url);
  return (
    <main id="main-content" tabIndex={-1} className="post container">
      <nav aria-label="Breadcrumb">
        <Link href="/blog/" className="text-link case-back">
          <ArrowLeft size={16} aria-hidden="true" />
          All articles
        </Link>
      </nav>
      <header className="post-header">
        {post.tags.length > 0 && (
          <p className="post-tags">
            {post.tags.map((tag) => (
              <Link key={tag} href={`/blog/tags/${tagSlug(tag)}/`}>
                {tag}
              </Link>
            ))}
          </p>
        )}
        <h1>{post.title}</h1>
        <p className="post-lead">{post.description}</p>
        <div className="post-byline">
          <Image
            src="/images/wajahat-naqvi.webp"
            alt=""
            width={44}
            height={44}
          />
          <div>
            <Link href="/#about" rel="author">
              {profile.name}
            </Link>
            <p>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              {post.updated && post.updated !== post.date && (
                <>
                  {" "}
                  · Updated{" "}
                  <time dateTime={post.updated}>
                    {formatDate(post.updated)}
                  </time>
                </>
              )}{" "}
              · {post.readingMinutes} min read
            </p>
          </div>
        </div>
      </header>
      <div className="post-layout">
        {post.headings.length > 2 && (
          <aside className="post-toc">
            <p className="eyebrow">
              <span />
              On this page
            </p>
            <nav aria-label="Table of contents">
              <ol>
                {post.headings.map((heading) => (
                  <li key={heading.id} data-depth={heading.depth}>
                    <a href={`#${heading.id}`}>{heading.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
        <div className="post-body">
          <article
            className="prose"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />
          <footer className="post-footer">
            <div className="post-share">
              <span>Share</span>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`}
                target="_blank"
                rel="noopener"
              >
                <Linkedin size={15} aria-hidden="true" /> LinkedIn
              </a>
              <a
                href={`https://x.com/intent/post?url=${share}&text=${encodeURIComponent(post.title)}`}
                target="_blank"
                rel="noopener"
              >
                X / Twitter
              </a>
            </div>
            <section className="post-author" aria-label="About the author">
              <Image
                src="/images/wajahat-naqvi.webp"
                alt="Wajahat Naqvi"
                width={72}
                height={72}
              />
              <div>
                <p className="eyebrow">
                  <span />
                  Written by
                </p>
                <h2>{profile.name}</h2>
                <p>
                  Shopify full-stack developer in Lahore, building Shopify apps,
                  Liquid storefronts, React interfaces, and Laravel APIs.
                </p>
                <div className="post-author-links">
                  <Link href="/#work" className="text-link">
                    See my work <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                  <Link href="/#contact" className="text-link">
                    Work with me <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </section>
          </footer>
        </div>
      </div>
      {related.length > 0 && (
        <section className="post-related" aria-labelledby="related-heading">
          <h2 id="related-heading">Keep reading</h2>
          <ul>
            {related.map((item) => (
              <li key={item.slug}>
                <Link href={`/blog/${item.slug}/`}>
                  <strong>{item.title}</strong>
                  <span>
                    {formatDate(item.date)} · {item.readingMinutes} min read
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          blogPostingGraph({
            ...post,
            wordCount: post.readingMinutes * 220,
          }),
        )}
      />
    </main>
  );
}
