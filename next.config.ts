import type { NextConfig } from "next";
import { execSync } from "child_process";

// One id per build: the commit on Vercel, else the local git commit, else a fixed value.
// Baked into both the browser bundle and the server, so an open page can tell when a newer version is live.
function buildId() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  if (process.env.BUILD_ID) return process.env.BUILD_ID;
  try { return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return "local"; }
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: buildId() },
};

export default nextConfig;
