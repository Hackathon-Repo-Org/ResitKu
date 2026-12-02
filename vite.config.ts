import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // i18n and draft tests touch localStorage; supabase/api tests are not unit-tested here.
    environment: 'jsdom',
    // 'canvas' npm package gives jsdom real 2D-canvas support (EXIF test)
    setupFiles: ['src/tests/fixtures/jsdom-setup.ts'],
  },
})
