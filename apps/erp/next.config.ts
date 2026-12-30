import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ruby/db"],
  experimental: {
    // Product photos are sent through server actions.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
