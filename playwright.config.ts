import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const PORT = 8123;

/**
 * Use a Chromium that is already on the machine when one is present (CI images
 * often pre-install it at a version that does not match this package's pinned
 * revision). Falls back to Playwright's own download everywhere else.
 */
const PREINSTALLED_CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const executablePath = existsSync(PREINSTALLED_CHROME) ? PREINSTALLED_CHROME : undefined;

export default defineConfig({
  testDir: './tests/e2e',
  // Generous: one test deliberately waits out a full 30-second round.
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices['Pixel 7'],
    // The tap-control path is what a desktop/headless browser exercises;
    // deviceorientation cannot be produced without a real device.
    isMobile: true,
    hasTouch: true,
    launchOptions: { executablePath },
  },
  webServer: {
    command: `npm run build && PORT=${PORT} node dist/server/index.js`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
