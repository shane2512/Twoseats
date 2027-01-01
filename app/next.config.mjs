const backend = process.env.TWOSEATS_BACKEND_URL;
const origin = process.env.TWOSEATS_SITE_ORIGIN || process.env.TWOSEATS_ORIGIN;
if (backend && (!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(backend) || origin)) {
  throw new Error("Set only the Render HTTPS backend origin on the frontend.");
}
if (process.env.RENDER && (!origin || !origin.startsWith("https://") || !process.env.TWOSEATS_DATABASE_URL)) {
  throw new Error("The API requires durable storage and the exact HTTPS frontend origin.");
}

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'"},
      {key:"Permissions-Policy",value:"microphone=(), geolocation=()"},
    ]}];
  },
  async rewrites() {
    return { beforeFiles: backend ? [{ source: "/api/:path((?!session/(?:challenge|verify)$).*)", destination: backend + "/api/:path" }] : [] };
  },
  async redirects() {
    return process.env.RENDER ? [
      { source: "/:path((?!api/).*)", destination: origin + "/:path", permanent: false },
    ] : [];
  },
  webpack: (configuration) => {
    configuration.resolve.extensionAlias = {".js": [".ts", ".tsx", ".js"]};
    return configuration;
  }
};
export default config;
