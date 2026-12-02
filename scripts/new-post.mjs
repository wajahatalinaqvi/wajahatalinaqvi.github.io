// Scaffold a blog post:
//   npm run new-post -- "How I build Shopify checkout extensions"
//   npm run new-post -- "Title" --date 2026-12-15 --tags "Shopify,Checkout"
// Creates content/blog/<slug>.md as a draft. Set `draft: false` to publish;
// a future `date` schedules it (the daily deploy publishes it that day).
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (name) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args.splice(index, 2)[1] : undefined;
};
const date = flag("date") ?? new Date().toISOString().slice(0, 10);
const tags = (flag("tags") ?? "")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);
const title = args.join(" ").trim();

if (!title) {
  console.error(
    'Usage: npm run new-post -- "Post title" [--date YYYY-MM-DD] [--tags "A,B"]',
  );
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  console.error(`--date must be YYYY-MM-DD, got "${date}"`);
  process.exit(1);
}

const slug = title
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[^\w\s-]/g, "")
  .trim()
  .replace(/[\s_]+/g, "-")
  .replace(/-+/g, "-")
  .slice(0, 60)
  .replace(/-$/, "");
const directory = path.join(process.cwd(), "content/blog");
const file = path.join(directory, `${slug}.md`);
if (existsSync(file)) {
  console.error(`A post already exists at content/blog/${slug}.md`);
  process.exit(1);
}

const yamlList = tags.length
  ? `\n${tags.map((tag) => `  - ${tag}`).join("\n")}`
  : "\n  - Shopify";
const body = `---
title: "${title.replace(/"/g, '\\"')}"
description: "One or two sentences (70–160 characters) that answer: what will the reader learn? This becomes the Google snippet."
date: ${date}
tags:${yamlList}
draft: true
---

Open with the problem in one short paragraph. Say who this is for and what they will be able to do by the end.

## The problem

Describe the situation concretely: the store, the constraint, the error message, or the requirement.

## The approach

Explain the decision and why you chose it over the alternatives.

\`\`\`ts title="example.ts"
// Show the smallest code that proves the point.
\`\`\`

## What I learned

The takeaway a reader can reuse on their own project.

## Wrapping up

Summarise in two or three sentences, and link to a related project or post.
`;

await mkdir(directory, { recursive: true });
await writeFile(file, body);
console.log(`Created content/blog/${slug}.md (draft).

Next:
  1. Write the post. Keep the title under ~60 characters and fill in the description.
  2. Preview drafts locally:  npm run dev:drafts  →  http://localhost:3100/blog/${slug}/
  3. Set draft: false, run "npm run check:blog", commit, and push to main.
     A future date (${date}) publishes automatically on that day.`);
