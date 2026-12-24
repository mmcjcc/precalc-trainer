// Opt-in engine regression sweep: `npm run test:sweep` (about 100 s). Not part of `npm test`.
import { fileURLToPath } from 'node:url'
import { TEST_TWINS } from './src/testing/twins.ts'

export default {
  // The same twins as in vite.config.ts: a sweep needs every module at once.
  resolve: { alias: { ...TEST_TWINS, '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['src/**/*.sweep.ts'], environment: 'node', testTimeout: 300000 },
}
