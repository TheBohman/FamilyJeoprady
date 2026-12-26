import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dev-only: lets the HMR websocket and dev assets load when the site is
  // opened via 127.0.0.1 or a LAN IP instead of localhost.
  allowedDevOrigins: ["127.0.0.1", "169.254.83.107"],
};

export default nextConfig;
