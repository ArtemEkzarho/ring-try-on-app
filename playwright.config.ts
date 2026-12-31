import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const PORT = 4174
// Set BASE_URL to check a deployed site instead of the local build
const { BASE_URL } = process.env

/** Chrome plays the video in a loop in place of the camera. */
const playVideo = (name: string) => {
  const path = `e2e/media/${name}.mjpeg`
  if (!existsSync(path)) {
    throw new Error(`${path} is missing. "Browser tests" in the README tells how to make it.`)
  }
  return {
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        `--use-file-for-fake-video-capture=${path}`,
      ],
    },
  }
}

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  // Each browser runs hand detection on the GPU; with more of them, they slow each other down
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    channel: 'chrome',
    permissions: ['camera', 'clipboard-read', 'clipboard-write'],
    viewport: { width: 390, height: 844 },
    actionTimeout: 15_000,
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'behavior', testIgnore: 'speed.spec.ts', use: playVideo('hand') },
    { name: 'speed', testMatch: 'speed.spec.ts', use: playVideo('moving-hand') },
  ],
  webServer: BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
        port: PORT,
      },
})
