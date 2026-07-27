import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  transpilePackages: ["@junkdiff/github", "@junkdiff/reviewer"]
};

export default nextConfig;
