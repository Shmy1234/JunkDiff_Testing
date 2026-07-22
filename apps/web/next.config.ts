import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  transpilePackages: ["@junkdiff/shared", "@junkdiff/github", "@junkdiff/reviewer"]
};

export default nextConfig;
