# Writing and publishing blog posts

Posts are Markdown files in `content/blog/`. Everything else is automatic: the page, its share image, the RSS feed, the sitemap, `llms.txt`, structured data, and pinging search engines.

## Write a post

```bash
npm run new-post -- "How I build Shopify checkout extensions" --tags "Shopify,Checkout UI"
```

This creates `content/blog/how-i-build-shopify-checkout-extensions.md` as a **draft** with front-matter and an outline:

```yaml
---
title: "How I build Shopify checkout extensions" # ≤ 70 characters, ideally ~60
description: "…" # 70–160 characters: this is your Google snippet
date: 2026-12-10 # publish date (YYYY-MM-DD)
updated: 2027-01-20 # optional; set when you revise a post
tags: # 1–5 topics; each gets its own /blog/tags/ page
  - Shopify
  - Checkout UI
draft: true # set to false to publish
---
```

Preview it locally, drafts included:

```bash
npm run dev:drafts
```

Then open http://localhost:3100/blog/.

## Publish

1. Set `draft: false`.
2. Run `npm run check:blog`. It fails on SEO problems such as a missing description, a title that's too long, no `##` sections, images without alt text, or links to pages that don't exist.
3. Commit and push to `main`. GitHub Actions builds, tests and deploys it.

**Schedule a post:** give it a future `date` and push it with `draft: false`. It stays hidden until that day. A daily workflow (03:15 UTC, 08:15 in Lahore) rebuilds the site on any day a post is due, so it goes live on its own.

## What happens automatically

| On build                                                          | On deploy                                                  |
| ----------------------------------------------------------------- | ---------------------------------------------------------- |
| Share image `public/og/blog/<slug>.jpg` (1200×630)                | IndexNow ping to Bing/Yandex with every sitemap URL        |
| Article page with `BlogPosting` + breadcrumb structured data      | (Bing also feeds ChatGPT search)                           |
| Topic pages, RSS feed at `/blog/rss.xml`                          | Google picks changes up from the sitemap in Search Console |
| Sitemap entries with `lastmod` from `updated`/`date`              |                                                            |
| "Latest writing" on the home page, ⌘K palette entries, `llms.txt` |                                                            |

## Writing posts that rank

- **One topic per post, aimed at a real search.** "How to add a Shopify checkout UI extension with React" beats "My thoughts on checkout".
- **Put the main phrase in the title, the description, and the first paragraph.**
- **Use `##` sections** (they become the table of contents) and show real code.
- **Link to your work.** Link related case studies (`/projects/<slug>/`) and earlier posts (`/blog/<slug>/`); internal links help both readers and crawlers.
- **Update instead of duplicating.** When you revise a post, set `updated:` so Google sees it's fresh.
- **Consistency beats volume.** One solid post every two to four weeks compounds over time.
