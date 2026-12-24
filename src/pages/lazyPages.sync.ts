/** lazyPages.ts for the tests: the same pages, there at once (testing/twins.ts). */
export { StudyPage } from './Study'
export { StudyFlashPage } from './StudyFlash'
export { StudyImportPage } from './StudyImport'
export { StudyLearnPage } from './StudyLearn'
export { StudyMatchPage } from './StudyMatch'
export { StudySetPage } from './StudySet'
export { StudyTestPage } from './StudyTest'
export { ProgressPage } from './Progress'
export { SettingsPage } from './Settings'
export { TutorLogPage } from './TutorLog'

export const loadLazyPages = (): Promise<void> => Promise.resolve()
