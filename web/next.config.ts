import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Receipt photos from phones routinely exceed the 1 MB default.
      // Cap at 10 MB; we'll add client-side resizing later to keep this bounded.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
