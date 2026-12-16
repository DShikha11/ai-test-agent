import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: 'generated.spec.ts',
  respectGitIgnore: false, // the generated tests are git-ignored on purpose
  reporter: [['list'], ['html', { open: 'never', title: 'AI test agent report' }]],
  use: { baseURL: 'http://127.0.0.1:4173', channel: process.env.BROWSER_CHANNEL, screenshot: 'on' },
  webServer: { command: 'node server.mjs', url: 'http://127.0.0.1:4173' },
});
