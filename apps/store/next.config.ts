import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import path from "node:path";

// Shared settings (DATA_DIR) live at the repo root: .env here, .env.production on the server.
const root = path.resolve(process.cwd(), "../..");
for (const file of [`.env.${process.env.NODE_ENV ?? "development"}`, ".env"]) {
  const full = path.join(root, file);
  if (existsSync(full)) process.loadEnvFile(full);
}

const nextConfig: NextConfig = {
  transpilePackages: ["@ruby/db"],
  // A self-contained server for the Docker image; traced from the repo root for the shared package.
  output: "standalone",
  outputFileTracingRoot: root,
};

export default nextConfig;
