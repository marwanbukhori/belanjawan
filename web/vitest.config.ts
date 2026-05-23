import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const integration = process.env.VITEST_MODE === 'integration';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: integration ? 'node' : 'jsdom',
    setupFiles: integration ? [] : ['./tests/setup.ts'],
    include: integration
      ? ['tests/integration/**/*.test.ts']
      : ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    testTimeout: integration ? 30_000 : 5_000,
    pool: integration ? 'forks' : 'threads',
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
