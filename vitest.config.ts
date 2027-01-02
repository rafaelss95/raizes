import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const COVERAGE_MINIMUM_IN_PERCENT = 90;
const IS_PART = process.argv.includes('--shard');
const TIMEOUT_IN_MILLISECONDS = 15_000;
const importAliases = [
  {
    find: 'cloudflare:sockets',
    replacement: fileURLToPath(new URL('tests/support/mail-server.ts', import.meta.url)),
  },
  { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
  { find: /^#tests\//u, replacement: fileURLToPath(new URL('tests/', import.meta.url)) },
];

export default defineConfig({
  test: {
    coverage: {
      include: ['source/**/*.{ts,tsx}'],
      provider: 'v8',
      reporter: ['text'],
      ...(!IS_PART && {
        thresholds: {
          branches: COVERAGE_MINIMUM_IN_PERCENT,
          functions: COVERAGE_MINIMUM_IN_PERCENT,
          lines: COVERAGE_MINIMUM_IN_PERCENT,
          statements: COVERAGE_MINIMUM_IN_PERCENT,
        },
      }),
    },
    projects: [
      {
        plugins: [react()],
        resolve: { alias: importAliases },
        test: {
          environment: 'node',
          include: ['tests/**/*.test.ts'],
          name: 'site',
          setupFiles: ['tests/client/site-setup.ts'],
          testTimeout: TIMEOUT_IN_MILLISECONDS,
        },
      },
      {
        plugins: [react()],
        resolve: { alias: importAliases },
        test: {
          environment: 'jsdom',
          include: ['tests/client/**/*.test.tsx'],
          name: 'screens',
          setupFiles: ['@testing-library/jest-dom/vitest', 'tests/client/setup.ts'],
          testTimeout: TIMEOUT_IN_MILLISECONDS,
        },
      },
    ],
    sequence: { shuffle: true },
  },
});
