import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This project sits beside other projects; keep the build inside its own folder.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
};

export default nextConfig;
