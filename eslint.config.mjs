import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "assets/**",
    "public/**",
    "next-env.d.ts",
    // Vendored from bilalgursen/liquid-glass (MIT); kept verbatim, as the library asks.
    "src/components/liquid-glass/**",
  ]),
]);
