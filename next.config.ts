import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps Next.js from treating a stray package-lock.json in a parent folder as the project root.
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
