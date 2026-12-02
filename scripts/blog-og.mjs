// Generates a 1200x630 Open Graph card for every blog post into
// public/og/blog/<slug>.jpg. Runs automatically before each build
// ("prebuild"), so a new post gets its share image with no manual step.
import sharp from "sharp";
import matter from "gray-matter";
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "content/blog");
const output = path.join(root, "public/og/blog");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

// Greedy word wrap; the title gets up to four lines at a size that fits.
function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

let files = [];
try {
  files = (await readdir(source)).filter(
    (file) => file.endsWith(".md") && !file.startsWith("_"),
  );
} catch {
  // no posts yet
}

for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  const { data } = matter(await readFile(path.join(source, file), "utf8"));
  const title = String(data.title ?? slug);
  let size = 68;
  let lines = wrap(title, 26);
  if (lines.length > 3) {
    size = 54;
    lines = wrap(title, 33);
  }
  lines = lines.slice(0, 4);
  const top = 175 + size;
  const titleSvg = lines
    .map(
      (line, i) =>
        `<text x="80" y="${Math.round(top + i * size * 1.12)}" fill="#f5f7fa" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="600" letter-spacing="-2">${escape(line)}</text>`,
    )
    .join("");
  const tags = (Array.isArray(data.tags) ? data.tags : [])
    .slice(0, 3)
    .map(String);
  let x = 80;
  const tagSvg = tags
    .map((tag) => {
      const width = 24 + tag.length * 10.5;
      const svg = `<rect x="${x}" y="470" width="${width}" height="36" rx="18" fill="#152620" stroke="#63e6be" stroke-opacity="0.4"/><text x="${x + width / 2}" y="494" text-anchor="middle" fill="#63e6be" font-family="Consolas, monospace" font-size="16">${escape(tag)}</text>`;
      x += width + 12;
      return svg;
    })
    .join("");
  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#a0a8b5" fill-opacity="0.12"/></pattern>
    <radialGradient id="glow" cx="85%" cy="10%" r="60%"><stop offset="0" stop-color="#63e6be" stop-opacity="0.16"/><stop offset="1" stop-color="#63e6be" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#0b0f14"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <text x="80" y="96" fill="#63e6be" font-family="Segoe UI, Arial, sans-serif" font-size="32" font-weight="700">w/n.</text>
  <text x="80" y="150" fill="#a0a8b5" font-family="Consolas, monospace" font-size="17" letter-spacing="3">BLOG</text>
  ${titleSvg}
  ${tagSvg}
  <rect x="80" y="545" width="1040" height="1" fill="#252d36"/>
  <text x="80" y="590" fill="#f5f7fa" font-family="Segoe UI, Arial, sans-serif" font-size="21" font-weight="600">Wajahat Naqvi</text>
  <text x="1120" y="590" text-anchor="end" fill="#a0a8b5" font-family="Segoe UI, Arial, sans-serif" font-size="18">wajahatalinaqvi.github.io/blog</text>
</svg>`;
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(output, `${slug}.jpg`));
}
console.log(`Generated ${files.length} blog Open Graph card(s).`);
