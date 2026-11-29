import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: 'http://127.0.0.1:8080',
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Safari's engine on an iPad: horizontal panning shows up there first.
      name: 'webkit-ipad',
      use: { ...devices['iPad (gen 7)'] },
      testMatch: /mobile-overflow\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 8080 --strictPort',
    url: 'http://127.0.0.1:8080',
    reuseExistingServer: false,
  },
});
