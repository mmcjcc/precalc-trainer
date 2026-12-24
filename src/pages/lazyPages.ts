/**
 * Pages that are not needed for the first screen but are small and often opened: Study, Progress, Settings, the tutor's
 * log. Each loads when it is opened, and all of them quietly after the first screen (prefetch.ts). The tests have
 * lazyPages.sync.ts in this file's place (testing/twins.ts), so a page here has a line there too.
 */
import { fetchPage, lazyRetry } from '@/lazyRetry'

/** Fetched ahead in this order: the smallest first. */
const load = {
  Progress: () => import('./Progress').then((m) => ({ default: m.ProgressPage })),
  Settings: () => import('./Settings').then((m) => ({ default: m.SettingsPage })),
  Study: () => import('./Study').then((m) => ({ default: m.StudyPage })),
  StudyFlash: () => import('./StudyFlash').then((m) => ({ default: m.StudyFlashPage })),
  StudyImport: () => import('./StudyImport').then((m) => ({ default: m.StudyImportPage })),
  StudyLearn: () => import('./StudyLearn').then((m) => ({ default: m.StudyLearnPage })),
  StudyMatch: () => import('./StudyMatch').then((m) => ({ default: m.StudyMatchPage })),
  StudySet: () => import('./StudySet').then((m) => ({ default: m.StudySetPage })),
  StudyTest: () => import('./StudyTest').then((m) => ({ default: m.StudyTestPage })),
  TutorLog: () => import('./TutorLog').then((m) => ({ default: m.TutorLogPage })),
}

export const StudyPage = lazyRetry(load.Study, 'Study')
export const StudyFlashPage = lazyRetry(load.StudyFlash, 'StudyFlash')
export const StudyImportPage = lazyRetry(load.StudyImport, 'StudyImport')
export const StudyLearnPage = lazyRetry(load.StudyLearn, 'StudyLearn')
export const StudyMatchPage = lazyRetry(load.StudyMatch, 'StudyMatch')
export const StudySetPage = lazyRetry(load.StudySet, 'StudySet')
export const StudyTestPage = lazyRetry(load.StudyTest, 'StudyTest')
export const ProgressPage = lazyRetry(load.Progress, 'Progress')
export const SettingsPage = lazyRetry(load.Settings, 'Settings')
export const TutorLogPage = lazyRetry(load.TutorLog, 'TutorLog')

/** All of them, one after another. */
export async function loadLazyPages(): Promise<void> {
  for (const [part, page] of Object.entries(load)) await fetchPage(page, part)
}
