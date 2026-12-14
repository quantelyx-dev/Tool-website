import type { NextConfig } from "next";

import { NOT_EMBEDDABLE_LINKS } from "./lib/not-embeddable";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ['radix-ui'],
    inlineCss: true,
  },
  async headers() {
    return [
      // Leaving a tool out of the embed panel does not stop a site framing its page.
      ...NOT_EMBEDDABLE_LINKS.map((source) => ({
        source,
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }],
      })),
      {
        source: '/:path*.(svg|png|jpg|jpeg|gif|webp|avif|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
