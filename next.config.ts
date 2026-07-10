import type { NextConfig } from "next";

const githubPagesBasePath = process.env.GITHUB_PAGES === "true" ? "/HistoryofRecording" : "";

const nextConfig: NextConfig = {
  basePath: githubPagesBasePath,
};

export default nextConfig;
