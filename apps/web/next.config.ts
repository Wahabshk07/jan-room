import path from 'node:path';
import { loadEnvConfig } from '@next/env';
import withSerwistInit from '@serwist/next';
import type { NextConfig } from 'next';

loadEnvConfig(__dirname);
loadEnvConfig(path.join(__dirname, '../..'));

const webHost = (() => {
  try {
    return new URL(process.env.WEB_URL ?? 'http://localhost:3000').hostname;
  } catch {
    return 'localhost';
  }
})();

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  register: true,
});

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  allowedDevOrigins: [webHost, '127.0.0.1', 'localhost'],
  // Serwist injects webpack config; Next 16 defaults to Turbopack unless build uses --webpack.
  turbopack: {},
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io' },
    ],
  },
};

export default withSerwist(nextConfig);
