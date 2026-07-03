import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prevent pdf-parse's dependency on 'canvas' from crashing the build
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'canvas'],
};

export default nextConfig;
