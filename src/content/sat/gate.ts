/**
 * The release gate of the new SAT practice: one check, and it opens by itself. Every math skill must have an item file
 * (items/math/<skill id>.items.ts); until the last one is there, Home, the reviews and the Monsters page show what they
 * showed before, and nothing of the new feature. Everything asks here and nowhere else.
 */
import { SAT_MISTAKE_IDS } from './slipNames'
import { SAT_RW_SKILLS, SAT_SKILLS } from './skills'

// Only the names are read here, and from a bank how many rows passed: the questions themselves load with registry.ts.
const mathFiles = Object.keys(import.meta.glob('./items/math/*.items.ts'))
// Written as a test of the edition itself, as in registry.ts, so the store build carries no reading chunk.
const store = import.meta.env.VITE_EDITION === 'store'
const rwFiles = store ? [] : Object.keys(import.meta.glob('./items/rw/*.items.ts'))
// A bank file may hold only rows nobody has passed yet: the build ships none of them (bankShip.ts), so it does not count.
const passed: Record<string, number> = store ? {} : import.meta.glob<number>('./items/rw/bank/*.json', { query: '?passed', import: 'default', eager: true })
const bankFiles = Object.keys(passed).filter((path) => passed[path]! > 0)

/** The skills of a list that no file is named for. */
export function skillsWithoutFile(ids: readonly string[], files: readonly string[]): string[] {
  const names = files.map((f) => f.slice(f.lastIndexOf('/') + 1))
  return ids.filter((id) => !names.some((n) => n.startsWith(`${id}.`)))
}

export const MATH_SKILLS_WITHOUT_ITEMS: readonly string[] = skillsWithoutFile(SAT_SKILLS.map((k) => k.id), mathFiles)
/** Reading skills with nothing to practise yet. They keep the reading mistakes off the Monsters page, not the gate shut. */
export const RW_SKILLS_WITHOUT_ITEMS: readonly string[] = skillsWithoutFile(SAT_RW_SKILLS.map((k) => k.id), [...rwFiles, ...bankFiles])

let forced: boolean | null = null

/**
 * A look at the screens before the items exist: `VITE_SAT_PREVIEW=1` with the dev server. It opens the gate and loads
 * reading rows nobody has passed yet. A build never has it: `DEV` is false there, so this is `false` in the bundle.
 */
export function satPreview(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_SAT_PREVIEW === '1'
}

/** Is the new SAT practice live? */
export function satOpen(): boolean {
  return forced ?? (MATH_SKILLS_WITHOUT_ITEMS.length === 0 || satPreview())
}

/** Tests: open or close the gate; null gives it back to the files. */
export function setSatGateForTests(open: boolean | null): void {
  forced = open
}

const FROM_ITEMS = new Set<string>(SAT_MISTAKE_IDS)

/**
 * Can she meet this mistake at all? The ones only SAT questions name wait for the gate, and the reading ones until every
 * reading skill has questions too: a monster nobody can catch must not stand on the Monsters page as "not caught yet".
 */
export function mistakeIsLive(patternId: string): boolean {
  if (!FROM_ITEMS.has(patternId)) return true
  return satOpen() && (!patternId.startsWith('rw_') || RW_SKILLS_WITHOUT_ITEMS.length === 0)
}
