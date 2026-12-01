import path from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

// Prefer apps/web/.env, then fill gaps from the monorepo root .env.
loadEnvConfig(__dirname);
loadEnvConfig(path.join(__dirname, '../..'));

const webHost = (() => {
  try {
    return new URL(process.env.WEB_URL ?? 'http://localhost:3000').hostname;
  } catch {
    return 'localhost';
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  allowedDevOrigins: [webHost, '127.0.0.1', 'localhost'],
};

export default nextConfig;
