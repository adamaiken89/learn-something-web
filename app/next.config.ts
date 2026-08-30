import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // repo root contains the outer workspace lockfile; keep resolution inside app/
    root: __dirname,
  },
};

export default nextConfig;
