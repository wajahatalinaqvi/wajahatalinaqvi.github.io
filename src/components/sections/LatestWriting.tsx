import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatDate, getPosts } from "@/lib/blog";

// Home-page teaser for the newest posts. Renders nothing until a post is
// published, so the home page never shows an empty "blog" block.
export function LatestWriting() {
  const posts = getPosts().slice(0, 3);
  if (!posts.length) return null;
  return (
    <section
      id="writing"
      className="section latest-writing container"
      aria-labelledby="writing-heading"
    >
      <SectionHeading
        label="Latest writing"
        title="Notes from the build."
        description="Practical write-ups on Shopify, React, Laravel and the details that make products feel right."
      />
      <ol className="post-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <article className="post-card">
              <p className="post-card-meta">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                <span aria-hidden="true">·</span>
                {post.readingMinutes} min read
              </p>
              <h3 className="post-card-title">
                <Link href={`/blog/${post.slug}/`}>
                  {post.title}
                  <ArrowUpRight size={22} aria-hidden="true" />
                </Link>
              </h3>
              <p>{post.description}</p>
            </article>
          </li>
        ))}
      </ol>
      <Link href="/blog/" className="text-link latest-writing-more">
        All articles <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </section>
  );
}
