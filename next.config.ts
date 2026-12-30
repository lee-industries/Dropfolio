import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: '.next-store',
  async redirects() {
    return [{ source: '/shop/:path*', destination: '/drops/:path*', permanent: true }];
  },
};

export default nextConfig;
