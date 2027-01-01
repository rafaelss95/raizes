import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const COVERAGE_MINIMUM_IN_PERCENT = 90;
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
  resolve: { alias: importAliases },
  test: {
    coverage: {
      include: ['source/**/*.ts'],
      provider: 'v8',
      reporter: ['text'],
      thresholds: {
        branches: COVERAGE_MINIMUM_IN_PERCENT,
        functions: COVERAGE_MINIMUM_IN_PERCENT,
        lines: COVERAGE_MINIMUM_IN_PERCENT,
        statements: COVERAGE_MINIMUM_IN_PERCENT,
      },
    },
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    sequence: { shuffle: true },
    testTimeout: TIMEOUT_IN_MILLISECONDS,
  },
});
