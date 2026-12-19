import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against the production build. Uses the Chrome already installed
 * (no browser download). The 3D world renders in software here, so its test is slow.
 * Run against another server with BASE_URL=http://localhost:5290 npm run test:e2e
 */
const port = 4173;
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: external ?? `http://localhost:${port}`,
    channel: 'chrome',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' }, grepInvert: /@desktop-only/ },
  ],
  webServer: external
    ? undefined
    : { command: `npx vite preview --port ${port} --strictPort`, port, reuseExistingServer: true, timeout: 60_000 },
});
