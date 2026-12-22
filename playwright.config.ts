import { defineConfig } from '@playwright/test';

/** Necesita la API de pruebas: `npm run e2e:api` en otra terminal. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  // Con más, un portátil con batería se satura y vencen las esperas.
  workers: 4,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4201',
    channel: 'chrome',
    locale: 'es-GT',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx ng serve --configuration e2e --port 4201',
    url: 'http://localhost:4201',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
