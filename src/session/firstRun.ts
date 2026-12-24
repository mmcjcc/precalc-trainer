/**
 * Who is new here, and where a class opens when no unit was ever chosen in it. Pure. Home and the daily quests
 * (session/quests.ts) both ask here, so the path quest is always in the unit Home shows.
 *
 * A new student gets the first-run picker (pages/Welcome.tsx) and starts each class at its first unit. A student whose
 * record is older than that rule and who has chosen or done anything keeps what she had: no picker, and a class she
 * never chose a unit in opens on the last unit that has modules, as it always did for her.
 */
import { unitsWithModules, type CourseDef, type UnitDef } from '@/content'
import type { PersistedState } from '@/store/types'

/** Records begun from this moment on start a class at its first unit. */
export const FIRST_UNIT_SINCE = Date.parse('2026-12-24T00:00:00Z')

type StudentRecord = Pick<PersistedState, 'meta' | 'settings' | 'events' | 'weekly' | 'attempt' | 'streak' | 'rewards' | 'studySets'>

/**
 * Nothing chosen and nothing done on this device. The weekly counters and the streak count as history too: after a long
 * break the compaction may have folded every event away (store/compaction.ts). The record's age does not matter: a
 * device that was only looked at before the rule, or only had a setting changed, has no place to lose and gets the picker.
 */
export function isNewStudent(s: StudentRecord): boolean {
  return (
    s.settings.courseId === undefined &&
    s.settings.unitByCourse === undefined &&
    s.events.length === 0 &&
    s.attempt === null &&
    Object.keys(s.weekly).length === 0 &&
    s.streak.lastDay === '' &&
    Object.keys(s.rewards.days).length === 0 &&
    s.studySets.length === 0
  )
}

/**
 * Does a class with no unit chosen open on its first unit? Only for a record begun after the rule. A backup carries its
 * events' times, so an older student's work imported on a new device keeps the older behaviour. A missing or unreadable
 * start date is taken as old (the store fills a missing one with 1970, not today): changing nothing is the safe side.
 */
export function startsAtFirstUnit(s: Pick<PersistedState, 'meta' | 'events'>): boolean {
  const created = Date.parse(s.meta.createdAt)
  if (!(created >= FIRST_UNIT_SINCE)) return false
  return !s.events.some((e) => e.at < FIRST_UNIT_SINCE)
}

/** Where a class with no unit chosen opens: its first (or last) unit that has modules, else its first unit. */
export function defaultUnit(course: CourseDef, fromTheFirst: boolean): UnitDef {
  const ready = unitsWithModules(course)
  return ready[fromTheFirst ? 0 : ready.length - 1] ?? course.units[0]!
}
