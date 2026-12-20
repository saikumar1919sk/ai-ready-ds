import path from 'node:path';
import type { NextConfig } from 'next';

// @ai-ready-ds/ui ships TypeScript source, so Next compiles it. The root is the monorepo, because the pages read registry/.
const config: NextConfig = {
  transpilePackages: ['@ai-ready-ds/ui'],
  turbopack: { root: path.join(__dirname, '../..') },
};

export default config;
