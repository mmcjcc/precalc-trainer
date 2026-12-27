/**
 * What the app says about itself: its name, its version, who to write to. One place, read by Home, the navigation rail,
 * the browser tab's title (components/PageAnnouncer.tsx) and the About page (pages/About.tsx).
 */
import { STORE } from '@/edition'
import { SITE_NAME, STORE_NAME } from '@/names'

export const APP_NAME = STORE ? STORE_NAME : SITE_NAME

/** The name as the start of a file's name: "math-science-trainer-backup-2026-12-26.json". */
export const FILE_NAME = APP_NAME.toLowerCase().replace(/[^a-z]+/g, '-')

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
  'SAT® is a trademark registered by the College Board, which is not affiliated with, and does not endorse, this app.'

/** Whose names the calculators have: on the About page, and the last line of the text for Google Play. */
export const CALC_NOTICE =
  'TI-84 Plus and TI-Nspire are trademarks of Texas Instruments, which is not affiliated with, and does not endorse, this app.'

/**
 * What the app calls the exam practice. The exam's name belongs to the College Board. The family site simply says it. The
 * store app is for strangers and keeps to their rules for the name: it is in no title, button or link, and where a sentence
 * needs it, it says "the SAT® exam" on a page that has SAT_NOTICE too (pages/sat/SatStore.test.tsx looks at every page).
 */
export const EXAM = STORE
  ? { prep: 'College Exam Prep', short: 'Exam Prep', practice: 'Exam practice', reading: 'Exam Reading & Writing', readingShort: 'Exam R&W' }
  : { prep: 'SAT Prep', short: 'SAT', practice: 'SAT practice', reading: 'SAT Reading & Writing', readingShort: 'SAT R&W' }

/**
 * The build's version: the first seven characters of its commit. The Docker build passes the commit as VITE_COMMIT
 * (Dockerfile, .github/workflows/deploy.yml). Anything that is not a commit id (a build on a laptop) says so.
 */
export function versionOf(commit: string | undefined): string {
  const id = (commit ?? '').trim().toLowerCase()
  return /^[0-9a-f]{7,64}$/.test(id) ? id.slice(0, 7) : 'local build'
}

export const VERSION = versionOf(import.meta.env.VITE_COMMIT as string | undefined)
