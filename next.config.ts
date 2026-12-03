import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This project sits beside other projects; keep the build inside its own folder.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  // The pages that were folded into two: old links and bookmarks still land somewhere sensible.
  async redirects() {
    return [
      { source: "/records", destination: "/", permanent: false },
      { source: "/timesheets", destination: "/overview", permanent: false },
    ];
  },
};

export default nextConfig;
