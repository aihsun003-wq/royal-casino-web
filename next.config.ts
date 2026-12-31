import type { NextConfig } from "next";
/** Dual mode: default = full-stack Render. STATIC_EXPORT=1 = static
 * frontend for GitHub Pages (API stays on the private Render backend). */
const staticExport = process.env.STATIC_EXPORT === "1";
const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  ...(staticExport ? {
    output: "export" as const,
    trailingSlash: true,
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
    images: { unoptimized: true },
  } : {}),
};
export default config;
