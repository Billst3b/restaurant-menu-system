import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permitir requisições de outros origins em desenvolvimento
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '11.4.90.101',
    '*.11.4.90.101',
    '192.168.138.1',
    '192.168.*.*',
  ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  
  // Headers CORS para desenvolvimento
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ];
  },

  
};

export default nextConfig;