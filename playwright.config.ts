import { defineConfig, devices } from '@playwright/test';

const PORT = 4179;

// The tests run the built page (npm run build) against the simulated snapserver in dev/mock-server.mjs
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'en-US',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    // the installed Chrome, no download needed
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    // the engine of Safari, needs: npx playwright install webkit
    ...(process.env.CI || process.env.WEBKIT ? [{ name: 'iphone', testIgnore: /(listen|autoplay|pwa)\.spec/, use: devices['iPhone 15'] }] : []),
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
  },
});
