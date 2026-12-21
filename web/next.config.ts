import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Without these two, `next dev` writes its own AGENTS.md into the project.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // A cover can have 10 MB, and the form around it needs a little more.
    proxyClientMaxBodySize: '11mb',
    // The form for a cover waits for 60 seconds, so the site must not give up first.
    proxyTimeout: 65_000,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
