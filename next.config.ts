import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  experimental: {
    serverActions: {
      // Report photos are uploaded through a Server Action, and phone camera
      // shots routinely exceed the 1MB default, which fails the whole report.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
