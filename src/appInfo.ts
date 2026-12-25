/**
 * What the app says about itself: its name, its version, who to write to. One place, read by Home, the navigation rail,
 * the browser tab's title (components/PageAnnouncer.tsx) and the About page (pages/About.tsx).
 */
import { STORE } from '@/edition'

export const APP_NAME = STORE ? 'Math Trainer' : 'Math & Science Trainer'

/**
 * Where someone using the store app can write to: an email address. Empty: the About page shows no contact and no
 * "Report a problem", because there would be nobody to send it to. SET THIS BEFORE THE STORE APP IS PUBLISHED. The
 * family site does not use it: there the student sends the details to the person who runs the site.
 */
export const STORE_CONTACT: string = ''

/**
 * True while index.html loads Inter from Google Fonts, which the About page has to say. Set it to false in the same
 * change that bundles the font (docs/progress/site-shell.md has the steps; src/fonts/inter.test.ts checks they agree).
 * The store app never does (src/fonts/storePage.ts).
 */
export const FONT_FROM_GOOGLE: boolean = !STORE

/** The same words wherever the app talks about the SAT. The SAT pages add whose questions theirs are (components/sat/SatNotice). */
export const SAT_NOTICE =
  'SAT is a trademark registered by the College Board, which is not affiliated with, and does not endorse, this app.'

/**
 * The build's version: the first seven characters of its commit. The Docker build passes the commit as VITE_COMMIT
 * (Dockerfile, .github/workflows/deploy.yml). Anything that is not a commit id (a build on a laptop) says so.
 */
export function versionOf(commit: string | undefined): string {
  const id = (commit ?? '').trim().toLowerCase()
  return /^[0-9a-f]{7,64}$/.test(id) ? id.slice(0, 7) : 'local build'
}

export const VERSION = versionOf(import.meta.env.VITE_COMMIT as string | undefined)
