import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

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

const withNextIntl = createNextIntlPlugin({
  // Writes messages/sr.d.json.ts, so the build knows which values each sentence needs.
  experimental: { createMessagesDeclaration: './messages/sr.json' },
});

export default withNextIntl(nextConfig);
