import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // The browser tests in e2e are run by Playwright
    include: ['src/**/*.test.ts'],
  },
})
