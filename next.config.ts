import type { NextConfig } from "next";

// One id per build: the commit on Vercel, otherwise the build time. Baked into both the
// browser bundle and the server, so an open page can tell when a newer version is live.
const buildId = process.env.VERCEL_GIT_COMMIT_SHA || process.env.BUILD_ID || String(Date.now());

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
};

export default nextConfig;
