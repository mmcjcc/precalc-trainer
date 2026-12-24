import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { satBankPlugin } from './src/content/sat/bankShip.ts'

/**
 * Vitest keeps transformed files between runs on the dev box (test.experimental below). A file with `import.meta.glob`
 * turns into a list of what is on the disk, so a kept copy would miss a lesson or a question file added since. Vitest
 * leaves such files out by itself, but only when they are written `import.meta.glob(`, not `import.meta.glob<Type>(`.
 */
const neverCacheGlobs: Plugin = {
  name: 'never-cache-globs',
  configureVitest({ experimental_defineCacheKeyGenerator }) {
    experimental_defineCacheKeyGenerator(({ sourceCode }) => (sourceCode.includes('import.meta.glob') ? false : undefined))
  },
}

/**
 * `SEED_SHIFT=5000000 node node_modules/vitest/vitest.mjs run`: the whole suite on problems no test has ever drawn. Every
 * random choice of a generator comes from `mulberry32` (src/content/rng.ts); its seed is moved here, in the tests only.
 * A test that names one problem by its seed fails then, and that means nothing. A wide test ("300 seeds of ...") that
 * fails has found a rare fault. On GitHub: `gh workflow run ci --ref <branch> -f seed_shift=5000000`.
 */
const SEED_SHIFT = Number(process.env.SEED_SHIFT || 0)
const freshSeeds: Plugin = {
  name: 'fresh-seeds',
  enforce: 'pre',
  apply: () => SEED_SHIFT !== 0 && process.env.VITEST !== undefined,
  configureVitest({ experimental_defineCacheKeyGenerator }) {
    experimental_defineCacheKeyGenerator(({ id }) => (isRng(id) ? false : undefined))
  },
  transform(code, id) {
    if (!isRng(id)) return undefined
    const start = 'let a = seed >>> 0'
    if (!code.includes(start)) throw new Error(`SEED_SHIFT: mulberry32 no longer starts with "${start}"`)
    return { code: code.replace(start, `let a = (seed + ${SEED_SHIFT}) >>> 0`), map: null }
  },
}
const isRng = (id: string): boolean => id.replaceAll('\\', '/').endsWith('/src/content/rng.ts')

export default defineConfig({
  plugins: [react(), tailwindcss(), satBankPlugin(), neverCacheGlobs, freshSeeds],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
        // Plays Container Apps sign-in; server/dev-mock.mjs allows exactly this account (and makes it a parent).
        headers: { 'X-MS-CLIENT-PRINCIPAL-NAME': 'dev@localhost.test' },
      },
    },
  },
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'server/src/**/*.test.ts'],
    setupFiles: ['./src/test-setup.ts'],
    // The suite runs many 300-seed sweeps in parallel; on the OneDrive dev box a few of them pass
    // 5 s under full load although each takes 1-3 s alone. 20 s still catches a real hang.
    testTimeout: 20_000,
    // On the dev box: keep the transformed files between runs (node_modules/.experimental-vitest-cache). Most of a run
    // there is reading and transforming, not testing. CI starts empty each time and is the gate.
    experimental: { fsModuleCache: !process.env.CI },
  },
})
