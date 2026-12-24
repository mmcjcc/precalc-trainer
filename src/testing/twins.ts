/**
 * What the tests load in the place of a few files of the app (`resolve.alias` in vite.config.ts and vitest.sweep.config.mjs).
 * The app loads its lessons, its smaller pages, its problem screens and the worked example when they are needed; a test
 * finds them all at once, and can look at the screen without waiting. The build never sees this. A test of the real start
 * takes the real files back:
 *
 *   vi.mock('@/content/boot', () => import('@/content/catalog'))
 *   vi.mock('@/pages/lazyPages', () => vi.importActual('../pages/lazyPages'))   // the path from the test file
 */
import { fileURLToPath } from 'node:url'

// With forward slashes, as Vite names its files: another spelling would be another copy of the file.
const src = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url)).replaceAll("\\", "/")

export const TEST_TWINS: Record<string, string> = {
  '@/content/boot': src('content/modules/index.ts'),
  '@/pages/lazyPages': src('pages/lazyPages.sync.ts'),
  '@/pages/flows/now': src('pages/flows/now.sync.ts'),
  '@/components/WorkedExampleLater': src('components/WorkedExampleLater.sync.tsx'),
}
