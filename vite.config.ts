import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { satBankPlugin } from './src/content/sat/bankShip.ts'
import { TEST_TWINS } from './src/testing/twins.ts'

/**
 * Vitest keeps transformed files between runs on the dev box (test.experimental below). A file with `import.meta.glob`
 * turns into a list of what is on the disk, so a kept copy would miss a lesson or a question file added since. Vitest
 * leaves such files out by itself, but only when they are written `import.meta.glob(`, not `import.meta.glob<Type>(`.
 * The generated catalog is left out as well: `freshCatalog` may have read it empty.
 */
const neverCacheGlobs: Plugin = {
  name: 'never-cache-globs',
  configureVitest({ experimental_defineCacheKeyGenerator }) {
    experimental_defineCacheKeyGenerator(({ id, sourceCode }) => (sourceCode.includes('import.meta.glob') || GENERATED.test(id) ? false : undefined))
  },
}

/**
 * UPDATE_CATALOG=1 (src/content/catalog.test.ts) writes the generated catalog from the modules alone, so the old one is
 * read as empty: it may be out of date, or full of conflict marks after a merge.
 */
const GENERATED = /\.generated\.ts$/
const freshCatalog: Plugin = {
  name: 'fresh-catalog',
  enforce: 'pre',
  load: (id) =>
    process.env.UPDATE_CATALOG === '1' && GENERATED.test(id)
      ? 'export const MODULE_OUTLINES = [], RETIRED_TYPES = [], LESSON_MISTAKES = {}, SAT_MISTAKES = [], MISTAKE_TITLES = {}'
      : null,
}

/**
 * KaTeX names each font in three formats, and a browser takes the first it knows. Every browser that can run this app
 * knows woff2, so the other two only made the build larger.
 */
const woff2Only: Plugin = {
  name: 'katex-woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!/\/katex\/dist\/katex(\.min)?\.css$/.test(id)) return null
    const css = code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/g, '')
    if (/\.(?:woff|ttf)\)/.test(css) || !css.includes('.woff2)')) throw new Error('katex.css is written in another way now: see woff2Only in vite.config.ts.')
    return { code: css, map: null }
  },
}

/**
 * `@/engine` names the functions of every class. A problem screen that takes one of them gets the files of the others as
 * well, unless the build is told that an engine file does nothing by being loaded: then it is left out when nothing in
 * it is used. The parser is the exception (engine/math.ts teaches the math library ln and log).
 */
const engineFileWithoutEffects = (id: string) => /\/src\/engine\/(?!math\.ts|numberMath\.ts)/.test(id.replaceAll('\\', '/'))

export default defineConfig({
  plugins: [react(), tailwindcss(), satBankPlugin(), neverCacheGlobs, freshCatalog, woff2Only],
  resolve: {
    // The app loads its content and some pages when they are needed; the tests have them at once. Vitest sets VITEST
    // before it reads this file. The first alias that fits is taken, so these come before '@' (`test.alias` comes after).
    alias: { ...(process.env.VITEST ? TEST_TWINS : {}), '@': fileURLToPath(new URL('./src', import.meta.url)) },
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
  // The manifest is for scripts/size-budget.mjs, which keeps the first load small.
  build: {
    chunkSizeWarningLimit: 1500,
    manifest: true,
    rollupOptions: { treeshake: { moduleSideEffects: (id) => !engineFileWithoutEffects(id) } },
  },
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
