import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Without these two, `next dev` writes its own AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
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
