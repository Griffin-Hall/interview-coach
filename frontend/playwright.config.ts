import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3101;

/** End-to-end tests: real frontend + real backend, without an OpenAI key (built-in scoring). */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173/interview-coach/',
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `npx tsx src/index.ts`,
      cwd: '../backend',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), OPENAI_API_KEY: '' },
      reuseExistingServer: !process.env.CI
    },
    {
      command: 'npx vite --port 5173 --strictPort',
      url: 'http://localhost:5173/interview-coach/',
      env: { VITE_API_URL: `http://localhost:${API_PORT}/api` },
      reuseExistingServer: !process.env.CI
    }
  ]
});
