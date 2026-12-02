import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings, {
  type Options as AutolinkOptions,
} from "rehype-autolink-headings";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";

// Posts are Markdown files in content/blog/<slug>.md. A post is published
// when it is not a draft and its date is today or earlier, so a future date
// schedules it: the daily deploy picks it up on that day.
const directory = path.join(process.cwd(), "content/blog");

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  draft: boolean;
  readingMinutes: number;
}
export interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}
export interface Post extends PostMeta {
  html: string;
  headings: Heading[];
}

const showDrafts = process.env.BLOG_DRAFTS === "1";

function isPublished(meta: PostMeta, now = new Date()) {
  if (showDrafts) return true;
  if (meta.draft) return false;
  return new Date(`${meta.date}T00:00:00Z`) <= now;
}

const toDate = (value: unknown) =>
  value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value ?? "").slice(0, 10);

function readSource(slug: string) {
  const raw = readFileSync(path.join(directory, `${slug}.md`), "utf8");
  const { data, content } = matter(raw);
  const words = content.split(/\s+/).filter(Boolean).length;
  const meta: PostMeta = {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    date: toDate(data.date),
    updated: data.updated ? toDate(data.updated) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    draft: Boolean(data.draft),
    readingMinutes: Math.max(1, Math.round(words / 220)),
  };
  return { meta, content };
}

function allSlugs() {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
    .map((file) => file.replace(/\.md$/, ""));
}

let cache: PostMeta[] | null = null;
export function getPosts(): PostMeta[] {
  if (cache) return cache;
  cache = allSlugs()
    .map((slug) => readSource(slug).meta)
    .filter((meta) => isPublished(meta))
    .sort((a, b) => b.date.localeCompare(a.date));
  return cache;
}

export function getTags() {
  const counts = new Map<string, number>();
  for (const post of getPosts())
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, slug: tagSlug(name), count }));
}

export const tagSlug = (tag: string) =>
  tag
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export async function getPost(slug: string): Promise<Post | null> {
  const meta = getPosts().find((post) => post.slug === slug);
  if (!meta) return null;
  const { content } = readSource(slug);

  // Table of contents from h2/h3, with ids matching rehype-slug's output.
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inFence = false;
  for (const line of content.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const match = !inFence && /^(##|###)\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      const text = match[2].replace(/[*_`]/g, "");
      headings.push({
        id: slugger.slug(text),
        text,
        depth: match[1].length as 2 | 3,
      });
    }
  }

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      properties: {
        className: ["heading-anchor"],
        ariaHidden: "true",
        tabIndex: -1,
      },
      content: { type: "text", value: "#" },
    } satisfies AutolinkOptions)
    .use(rehypePrettyCode, {
      theme: "github-dark-dimmed",
      keepBackground: false,
    })
    .use(rehypeStringify)
    .process(content);

  return { ...meta, html: String(file), headings };
}

export function relatedPosts(post: PostMeta, limit = 3) {
  return getPosts()
    .filter((other) => other.slug !== post.slug)
    .map((other) => ({
      other,
      score: other.tags.filter((tag) => post.tags.includes(tag)).length,
    }))
    .sort(
      (a, b) => b.score - a.score || b.other.date.localeCompare(a.other.date),
    )
    .slice(0, limit)
    .map((item) => item.other);
}

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
