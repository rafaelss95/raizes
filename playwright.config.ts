import type { ReporterDescription } from '@playwright/test';
import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { screenFontsFile } from '#tests/screens/screen-fonts';
import { PICTURE_CACHE_FOLDER } from '#tests/screens/stored-pictures';

const ADDRESS = 'http://localhost:4620';
const BROWSER_FILE = '/opt/pw-browsers/headless_shell_as_downloaded/chrome-headless-shell';
const SERVER_TIMEOUT_IN_MILLISECONDS = 120_000;
const TEST_TIMEOUT_IN_MILLISECONDS = 60_000;
const desktop = { viewport: { height: 800, width: 1280 } } as const;
const phone = { hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } } as const;
const EXPECT_TIMEOUT_IN_MILLISECONDS = 15_000;
const PICTURE_FILES = /screens\.spec\.ts$/u;
const pageReportSettings = [
  'html',
  { open: 'never', outputFolder: 'node_modules/.cache/screens/report' },
] satisfies ReporterDescription;
const testReportSettings = [
  'json',
  { outputFile: 'node_modules/.cache/screens/report.json' },
] satisfies ReporterDescription;
const partReportSettings = [
  'blob',
  { outputDir: 'node_modules/.cache/screens/blobs' },
] satisfies ReporterDescription;
const launchOptions = {
  args: ['--disable-partial-raster', '--font-render-hinting=none'],
  env: { ...process.env, FONTCONFIG_FILE: screenFontsFile() },
  ...(existsSync(BROWSER_FILE) && { executablePath: BROWSER_FILE }),
};
const safari = {
  name: 'safari',
  testMatch: /(?:address|windows)\.spec\.ts$/u,
  use: { ...phone, browserName: 'webkit', colorScheme: 'light', launchOptions: {} },
} as const;

export default defineConfig({
  expect: {
    timeout: EXPECT_TIMEOUT_IN_MILLISECONDS,
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixels: 12,
      stylePath: './tests/screens/still-picture.css',
      threshold: 0.1,
    },
  },
  failOnFlakyTests: true,
  forbidOnly: true,
  fullyParallel: true,
  globalSetup: './tests/screens/open-pictures.ts',
  globalTeardown: './tests/screens/close-pictures.ts',
  outputDir: 'node_modules/.cache/screens/results',
  projects: [
    { name: 'phone', use: { ...phone, colorScheme: 'light' } },
    { grepInvert: /@phone/u, name: 'desktop', use: { ...desktop, colorScheme: 'light' } },
    {
      grepInvert: /@phone/u,
      name: 'night',
      testMatch: PICTURE_FILES,
      use: { ...phone, colorScheme: 'dark', viewport: { height: 2600, width: 390 } },
    },
    ...(process.env.CI == null ? [] : [safari]),
  ],
  reporter:
    process.env.CI == null
      ? [['line'], pageReportSettings, testReportSettings]
      : [['line'], partReportSettings],
  snapshotPathTemplate: `${PICTURE_CACHE_FOLDER}/{projectName}/{arg}{ext}`,
  testDir: 'tests/browser',
  timeout: TEST_TIMEOUT_IN_MILLISECONDS,
  use: { baseURL: ADDRESS, launchOptions, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  webServer: {
    command: 'tsx tests/screens/screen-server.ts',
    reuseExistingServer: true,
    timeout: SERVER_TIMEOUT_IN_MILLISECONDS,
    url: ADDRESS,
  },
  workers: '200%',
});
