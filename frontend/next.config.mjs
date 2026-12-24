export default {
  devIndicators: false,
  distDir: process.env.PRACTICA_BUILD_DIR || ".next",
  experimental: { cpus: 2 },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          (process.env.API_URL || "http://127.0.0.1:5000") + "/api/:path*",
      },
    ];
  },
};
