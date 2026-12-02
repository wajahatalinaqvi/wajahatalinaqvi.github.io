// `npm run dev:drafts`: the dev server with draft and future-dated posts
// visible, on any OS (PowerShell has no `VAR=1 cmd` syntax).
import { spawn } from "node:child_process";

spawn("npx", ["next", "dev", "-p", "3100"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, BLOG_DRAFTS: "1" },
}).on("exit", (code) => process.exit(code ?? 0));
