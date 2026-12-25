import path from "node:path";
import type { NextConfig } from "next";

const root = path.join(import.meta.dirname, "../..");
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:4000";

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  // The browser only talks to this site, so the login cookie stays first-party. Read at build time.
  rewrites: async () => [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
    ],
  }],
};

export default config;
