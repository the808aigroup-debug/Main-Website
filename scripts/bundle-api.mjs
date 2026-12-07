import { build } from "esbuild";
import { mkdir } from "node:fs/promises";

await mkdir(new URL("../api/bundles/", import.meta.url), { recursive: true });

const entries = [
  ["api/handlers/config.ts", "api/bundles/config.mjs"],
  ["api/handlers/visibility.ts", "api/bundles/visibility.mjs"],
  ["api/handlers/report.ts", "api/bundles/report.mjs"],
];

for (const [entry, outfile] of entries) {
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    logLevel: "info",
  });
}
