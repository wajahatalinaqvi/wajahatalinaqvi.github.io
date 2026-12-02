// SEO and quality gate for blog posts. Runs in `npm test` and CI, so a post
// with a missing description, a too-long title, or a broken internal link
// fails the build before it can go live. Drafts get warnings only.
import matter from "gray-matter";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const directory = path.join(root, "content/blog");
const { projects } = await import("../src/content/projects.ts");
const errors = [];
const warnings = [];

let files = [];
if (existsSync(directory))
  files = (await readdir(directory)).filter(
    (file) => file.endsWith(".md") && !file.startsWith("_"),
  );
const slugs = new Set(files.map((file) => file.replace(/\.md$/, "")));
const projectSlugs = new Set(projects.map((project) => project.slug));
const today = new Date().toISOString().slice(0, 10);
let published = 0;

for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  const raw = await readFile(path.join(directory, file), "utf8");
  const { data, content } = matter(raw);
  const draft = Boolean(data.draft);
  const report = (message) =>
    (draft ? warnings : errors).push(`${file}: ${message}`);
  const date =
    data.date instanceof Date
      ? data.date.toISOString().slice(0, 10)
      : String(data.date ?? "");

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 70)
    errors.push(
      `${file}: file name must be lowercase-hyphenated, ≤ 70 characters`,
    );
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    errors.push(`${file}: "date" must be YYYY-MM-DD`);
  const title = String(data.title ?? "");
  if (!title) report('missing "title"');
  else if (title.length > 70)
    report(
      `title is ${title.length} characters; keep it ≤ 70 so Google shows it whole`,
    );
  const description = String(data.description ?? "");
  if (description.length < 70 || description.length > 170)
    report(`description is ${description.length} characters; aim for 70–160`);
  if (/answer: what will the reader learn/.test(description))
    report("description is still the template placeholder");
  const tags = Array.isArray(data.tags) ? data.tags : [];
  if (tags.length < 1 || tags.length > 5) report("use 1–5 tags");

  const body = content.replace(/```[\s\S]*?```/g, "");
  if (/^#\s/m.test(body))
    report(
      "don't use a level-1 heading (#) in the body; the title is the page's h1",
    );
  if ((body.match(/^##\s/gm) || []).length < 2)
    report(
      "add at least two ## sections so the post has structure and a table of contents",
    );
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 300)
    report(`only ${words} words; aim for 600+ for a post that can rank`);
  for (const match of body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g))
    if (!match[1].trim()) report(`image ${match[2]} needs alt text`);
  for (const match of body.matchAll(/\]\((\/[^)#\s]*)/g)) {
    const url = match[1];
    const post = /^\/blog\/([^/]+)\/?$/.exec(url);
    const project = /^\/projects\/([^/]+)\/?$/.exec(url);
    if (post && !slugs.has(post[1])) report(`link to unknown post ${url}`);
    else if (project && !projectSlugs.has(project[1]))
      report(`link to unknown project ${url}`);
    else if (
      !post &&
      !project &&
      !existsSync(path.join(root, "public", url)) &&
      url !== "/" &&
      !url.startsWith("/#") &&
      url !== "/blog/"
    )
      report(`internal link ${url} does not match a page or file`);
  }
  if (!draft && date <= today) published++;
}

for (const warning of warnings) console.warn(`warn  ${warning}`);
if (errors.length) {
  for (const error of errors) console.error(`error ${error}`);
  console.error(`\nBlog check failed with ${errors.length} error(s).`);
  process.exit(1);
}
console.log(
  `PASS: ${files.length} blog post file(s), ${published} published, ${warnings.length} draft warning(s).`,
);
