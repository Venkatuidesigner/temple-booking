import { defineConfig, devices } from '@playwright/test';
import { API_PORT, WEBSITE_PORT } from './e2e/support/ports';

/**
 * Starts the API and the website on ports of their own, with a new database each time.
 * The ones you have open on 5080 and 4200 are not touched.
 */
export default defineConfig({
  testDir: 'e2e',
  // The tests share one database, so each file looks after the records it changes.
  workers: 3,
  forbidOnly: !!process.env['CI'],
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEBSITE_PORT}`,
    channel: 'chrome', // the Chrome on this computer, so no browser has to be downloaded
    // SLOW=300 waits that many milliseconds after each step, so a person can follow it.
    launchOptions: { slowMo: Number(process.env['SLOW'] ?? 0) },
    timezoneId: 'Asia/Kolkata',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'computer', use: devices['Desktop Chrome'], testIgnore: 'gate.spec.ts' },
    {
      name: 'phone',
      use: { ...devices['Pixel 7'] },
      testMatch: ['public-pages.spec.ts', 'booking.spec.ts', 'gate.spec.ts'],
    },
  ],
  webServer: [
    {
      name: 'API',
      command: 'node e2e/support/start-api.mjs',
      url: `http://localhost:${API_PORT}/api/public/site`,
      env: { API_PORT: String(API_PORT) },
      timeout: 120_000,
    },
    {
      name: 'Website',
      command: `npx ng serve --port ${WEBSITE_PORT}`,
      url: `http://localhost:${WEBSITE_PORT}`,
      env: { API_PORT: String(API_PORT) },
      timeout: 120_000,
    },
  ],
});
