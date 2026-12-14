/** @type {import('next').NextConfig} */
const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://sgs-backend-ebon.vercel.app/api"
    : "http://localhost:5050/api");
const apiOrigin = new URL(apiUrl);

if (!["http:", "https:"].includes(apiOrigin.protocol)) {
  throw new Error("NEXT_PUBLIC_API_URL must use HTTP or HTTPS.");
}

const nextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: apiOrigin.protocol.slice(0, -1),
        hostname: apiOrigin.hostname,
        port: apiOrigin.port,
        pathname: "/uploads/**",
      },
    ],
  },
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
