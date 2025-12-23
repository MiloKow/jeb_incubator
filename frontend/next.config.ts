import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
        pathname: '/events/**',
      },
      {
        protocol: 'https',
        hostname: 'jeb-incubator-website.onrender.com',
        pathname: '/events/**',
      },
      {
        protocol: 'https',
        hostname: '*.vercel.app',
        pathname: '/events/**',
      },
    ],
  },
};

export default nextConfig;
