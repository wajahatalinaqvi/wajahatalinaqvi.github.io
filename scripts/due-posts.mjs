// Used by the daily scheduled workflow: prints "due=true" to $GITHUB_OUTPUT
// when a non-draft post's date is today (UTC), so the site rebuilds only on
// days when a scheduled post should go live.
import matter from "gray-matter";
import { existsSync } from "node:fs";
import { appendFile, readdir, readFile } from "node:fs/promises";
import path from "node:path";

const directory = path.join(process.cwd(), "content/blog");
const today = new Date().toISOString().slice(0, 10);
const due = [];
if (existsSync(directory))
  for (const file of await readdir(directory)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;
    const { data } = matter(await readFile(path.join(directory, file), "utf8"));
    const date =
      data.date instanceof Date
        ? data.date.toISOString().slice(0, 10)
        : String(data.date ?? "");
    if (!data.draft && date === today) due.push(file);
  }
console.log(
  due.length ? `Due today: ${due.join(", ")}` : "No posts due today.",
);
if (process.env.GITHUB_OUTPUT)
  await appendFile(process.env.GITHUB_OUTPUT, `due=${due.length > 0}\n`);
