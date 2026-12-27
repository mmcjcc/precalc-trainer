import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { satBankPlugin } from './src/content/sat/bankShip.ts'
import { storePage } from './src/fonts/storePage.ts'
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

/** The store app's page asks Google for nothing and has the store app's name (src/fonts/storePage.ts). */
const forTheStore = (): Plugin => {
  let store = false
  return {
    name: 'store-page',
    configResolved: (config) => void (store = config.env.VITE_EDITION === 'store'),
    transformIndexHtml: { order: 'pre', handler: (html) => (store ? storePage(html) : html) },
    writeBundle: ({ dir }) => {
      if (store && dir) rmSync(join(dir, 'manifest.webmanifest'), { force: true })
    },
  }
}

/**
 * `@/engine` names the functions of every class. A problem screen that takes one of them gets the files of the others as
 * well, unless the build is told that an engine file does nothing by being loaded: then it is left out when nothing in
 * it is used. The parser is the exception (engine/math.ts teaches the math library ln and log).
 */
const engineFileWithoutEffects = (id: string) => /\/src\/engine\/(?!math\.ts|numberMath\.ts)/.test(id.replaceAll('\\', '/'))

export default defineConfig({
  plugins: [react(), tailwindcss(), satBankPlugin(), neverCacheGlobs, freshSeeds, freshCatalog, woff2Only, forTheStore()],
  resolve: {
    // The app loads its content and some pages when they are needed; the tests have them at once. Vitest sets VITEST
    // before it reads this file. The first alias that fits is taken, so these come before '@' (`test.alias` comes after).
    alias: { ...(process.env.VITEST ? TEST_TWINS : {}), '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // The store app's copy of this project holds the Android project: thousands of build files that no page uses.
    watch: { ignored: ['**/android/**', '**/ios/**'] },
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

    // The suite runs many sweeps of 300 to 2,000 seeds in parallel. How long one takes depends on the machine: a test of 13 s needed
    // more than 20 s on a slow day at GitHub and stopped a deploy. 60 s still catches a real hang.
    testTimeout: 60_000,
    // On the dev box: keep the transformed files between runs (node_modules/.experimental-vitest-cache). Most of a run
    // there is reading and transforming, not testing. CI starts empty each time and is the gate.
    experimental: { fsModuleCache: !process.env.CI },
  },
})
