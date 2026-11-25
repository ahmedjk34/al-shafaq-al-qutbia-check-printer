import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  snapshotPathTemplate:
    '{testDir}/{testFilePath}-snapshots/{arg}-{projectName}{ext}',
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4173', acceptDownloads: true },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    ...(['chrome', 'msedge'] as const)
      .map((channel) => ({
        name: channel,
        use: {
          browserName: 'chromium' as const,
          channel,
          launchOptions:
            channel === 'msedge' && process.env.EDGE_EXECUTABLE
              ? { executablePath: process.env.EDGE_EXECUTABLE }
              : {},
        },
      }))
      .filter((p) => process.env.BRANDED_BROWSERS?.split(',').includes(p.name)),
  ],
  webServer: {
    command:
      'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
