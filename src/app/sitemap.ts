import { execFileSync } from "node:child_process";
import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { profile } from "@/content/profile";
import { getPosts, getTags, tagSlug } from "@/lib/blog";
export const dynamic = "force-static";

// Date of the last commit that touched any of these paths, so lastmod only moves when a page
// really changes. Falls back to the build time if git history is unavailable.
function lastModified(...paths: string[]): Date {
  try {
    const iso = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", ...paths],
      {
        encoding: "utf8",
      },
    ).trim();
    if (iso) return new Date(iso);
  } catch {
    // not a git checkout
  }
  return new Date();
}

export default function sitemap(): MetadataRoute.Sitemap {
  const projectPages = lastModified(
    "src/content/projects.ts",
    "src/app/projects",
  );
  return [
    {
      url: `${profile.url}/`,
      lastModified: lastModified(
        "src/app",
        "src/components",
        "src/content",
        "public",
      ),
      changeFrequency: "monthly",
      priority: 1,
    },
    ...projects.map((project) => ({
      url: `${profile.url}/projects/${project.slug}/`,
      lastModified: projectPages,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...blogEntries(),
  ];
}

// A post's lastmod is its "updated" date (or publish date). The blog index
// and topic pages change whenever their newest post does.
function blogEntries(): MetadataRoute.Sitemap {
  const posts = getPosts();
  if (!posts.length) return [];
  const modified = (post: (typeof posts)[number]) =>
    new Date(`${post.updated ?? post.date}T00:00:00Z`);
  const newest = (list: typeof posts) =>
    new Date(Math.max(...list.map((post) => modified(post).getTime())));
  return [
    {
      url: `${profile.url}/blog/`,
      lastModified: newest(posts),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...posts.map((post) => ({
      url: `${profile.url}/blog/${post.slug}/`,
      lastModified: modified(post),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...getTags().map((tag) => ({
      url: `${profile.url}/blog/tags/${tag.slug}/`,
      lastModified: newest(
        posts.filter((post) => post.tags.some((t) => tagSlug(t) === tag.slug)),
      ),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];
}
