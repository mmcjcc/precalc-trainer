/**
 * The problem types on the Progress page: a fold for each unit she has worked in, with the number mastered on its line.
 * In each class the unit she worked in last is open. The catalog has hundreds of types; listed one after the other they
 * pushed everything below them out of reach.
 */
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { COURSES, courseOfSkill, modulesInUnit, retiredTemplate, unitsWithModules, type CourseDef, type UnitDef } from '@/content'
import { SkillRing } from '@/components/rewards/Rings'
import { RING_WORD } from '@/components/rewards/words'
import { useBreakpoint } from '@/components/useBreakpoint'
import {
  firstTryRate,
  hintRate,
  mastery,
  propertyAccuracy,
  relativeDays,
  skillRings,
  useEvents,
  useWeekly,
  type Ev,
  type RatioInfo,
  type SkillRingInfo,
  type Weekly,
} from '@/store'

interface TypeRef {
  id: string
  title: string
  /** The app no longer makes it: it keeps its row where it was, and it does not count toward the unit. */
  retired?: boolean
}

interface ModuleWork {
  id: string
  title: string
  types: TypeRef[]
}

interface UnitWork {
  unit: UnitDef
  modules: ModuleWork[]
  /** When she last worked here; 0: never. */
  lastAt: number
}

interface ClassWork {
  course: CourseDef
  units: UnitWork[]
}

/** When she last worked on each type. An opened example is not work, and the drill has a section of its own. */
function lastWorked(events: readonly Ev[], weekly: Weekly): Map<string, number> {
  const last = new Map<string, number>()
  // Weeks that were folded away have no times: their order will do, and every event is later.
  Object.keys(weekly)
    .sort()
    .forEach((week, i) => {
      for (const [skill, w] of Object.entries(weekly[week]!)) {
        if (w.steps > 0 || w.done > 0 || Object.keys(w.patterns).length > 0) last.set(skill, i + 1)
      }
    })
  for (const e of events) {
    if (e.t !== 'step_accepted' && e.t !== 'step_rejected' && e.t !== 'final_answer' && e.t !== 'problem_done') continue
    last.set(e.skill, Math.max(last.get(e.skill) ?? 0, e.at))
  }
  return last
}

/** The classes she has worked in, in their usual order, and types that belong to no class any more. */
function classWork(events: readonly Ev[], weekly: Weekly): { classes: ClassWork[]; other: TypeRef[] } {
  const last = lastWorked(events, weekly)
  const retired = new Map<string, TypeRef[]>()
  const other: TypeRef[] = []
  for (const skill of [...last.keys()].sort()) {
    // SAT questions are not problem types: their numbers are in the SAT class.
    if (skill.startsWith('sat:')) continue
    const old = retiredTemplate(skill)
    if (old) retired.set(old.moduleId, [...(retired.get(old.moduleId) ?? []), { id: skill, title: old.template.title, retired: true }])
    else if (!courseOfSkill(skill)) other.push({ id: skill, title: skill })
  }
  const classes = COURSES.map((course) => ({
    course,
    units: unitsWithModules(course).map((unit) => {
      const modules = modulesInUnit(unit).map((m) => ({ id: m.id, title: m.title, types: [...m.templates, ...(retired.get(m.id) ?? [])] }))
      return { unit, modules, lastAt: Math.max(0, ...modules.flatMap((m) => m.types.map((t) => last.get(t.id) ?? 0))) }
    }),
  })).filter((c) => c.units.some((u) => u.lastAt > 0))
  return { classes, other }
}

function useClassWork() {
  const events = useEvents()
  const weekly = useWeekly()
  return useMemo(() => ({ ...classWork(events, weekly), rings: skillRings(events) }), [events, weekly])
}

const currentTypes = (work: UnitWork): TypeRef[] => work.modules.flatMap((m) => m.types).filter((t) => !t.retired)

/** The classes, each with its units folded. `children` draws an open unit. */
function UnitFolds({ classes, rings, id, children }: { classes: ClassWork[]; rings: Map<string, SkillRingInfo>; id: string; children: (work: UnitWork) => ReactNode }) {
  return classes.map(({ course, units }) => {
    const started = units.filter((u) => u.lastAt > 0)
    const newest = Math.max(...started.map((u) => u.lastAt))
    const rest = units.length - started.length
    return (
      <section key={course.id} aria-labelledby={`${id}-${course.id}`} className="space-y-3">
        <h3 id={`${id}-${course.id}`} className="text-lg font-semibold text-navy">
          {course.title}
        </h3>
        {started.map((work) => {
          const types = currentTypes(work)
          const mastered = types.filter((t) => rings.get(t.id)?.level === 'mastered').length
          return (
            <UnitFold key={work.unit.id} unit={work.unit} note={`${mastered} of ${types.length} mastered`} openAtFirst={work.lastAt === newest}>
              {() => children(work)}
            </UnitFold>
          )
        })}
        {rest > 0 && (
          <p className="px-1 text-sm text-navy/80">
            {rest} {rest === 1 ? 'unit' : 'units'} not started yet.
          </p>
        )}
      </section>
    )
  })
}

function UnitFold({ unit, note, openAtFirst, children }: { unit: UnitDef; note: string; openAtFirst: boolean; children: () => ReactNode }) {
  const [open, setOpen] = useState(openAtFirst)
  return (
    <details open={open} data-unit={unit.id} className="group rounded-2xl border border-navy-100 bg-white p-3">
      <summary
        onClick={(e) => {
          e.preventDefault()
          setOpen(!open)
        }}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden"
      >
        <h4 className="min-w-0 flex-1 text-sm font-semibold text-navy">
          {unit.label} · {unit.title} <span className="sr-only">·</span>{' '}
          <span className="block font-normal text-navy/80">{note}</span>
        </h4>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-navy/60 transition-transform group-open:rotate-90">
          <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      {open && children()}
    </details>
  )
}

const NEW_RING: SkillRingInfo = { level: 'new', fill: 0, strong: 0, count: 0 }

/**
 * Rewards on: a ring per problem type, grouped by class and unit (registered modules only), from the last-five
 * mastery rule: New, Practiced, Solid (three of the last five went well), Mastered.
 */
export function ProblemTypeRings() {
  const { classes, rings } = useClassWork()
  if (classes.length === 0) return <Nothing>Nothing finished yet. The first problem you finish gets its ring here.</Nothing>
  return (
    <UnitFolds classes={classes} rings={rings} id="progress-rings">
      {(work) => (
        <ul aria-label={`${work.unit.label} problem types`} className="mt-2 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 lg:grid-cols-6">
          {currentTypes(work).map((t) => {
            const ring = rings.get(t.id) ?? NEW_RING
            return (
              <li key={t.id} className="flex flex-col items-center gap-1 text-center" data-skill={t.id}>
                <SkillRing ring={ring} title={t.title} />
                <span aria-hidden className="line-clamp-2 text-xs font-medium text-navy">
                  {t.title}
                </span>
                <span aria-hidden className={`text-[11px] ${ring.level === 'mastered' ? 'font-semibold text-ok' : 'text-navy/80'}`}>
                  {RING_WORD[ring.level]}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </UnitFolds>
  )
}

/** The numbers of each problem type: a table for each unit, and on a phone a list (a table of seven columns is cut off there). */
export function SkillTables() {
  const { classes, other, rings } = useClassWork()
  if (classes.length === 0 && other.length === 0) return <Nothing>Nothing finished yet. The first problem you finish shows up here.</Nothing>
  return (
    <>
      <UnitFolds classes={classes} rings={rings} id="progress-class">
        {(work) => <Skills modules={work.modules} title={`${work.unit.label}, ${work.unit.title}`} />}
      </UnitFolds>
      {other.length > 0 && (
        <section aria-labelledby="progress-class-other" className="space-y-3">
          <h3 id="progress-class-other" className="text-lg font-semibold text-navy">
            Other
          </h3>
          <div className="rounded-2xl border border-navy-100 bg-white p-3">
            <Skills modules={[{ id: 'other', title: '', types: other }]} title="problem types of no class" />
          </div>
        </section>
      )}
    </>
  )
}

function Nothing({ children }: { children: string }) {
  return <p className="rounded-2xl border border-navy-100 bg-white p-4 text-navy/80">{children}</p>
}

interface SkillInfo {
  id: string
  title: string
  m: ReturnType<typeof mastery>
  first: RatioInfo
  hints: RatioInfo
  picks: RatioInfo
}

function Skills({ modules, title }: { modules: ModuleWork[]; title: string }) {
  const events = useEvents()
  const weekly = useWeekly()
  const phone = useBreakpoint() === 'mobile'
  const groups = useMemo(
    () =>
      modules.map((m) => ({
        id: m.id,
        title: m.title,
        rows: m.types.map(
          (t): SkillInfo => ({
            id: t.id,
            title: t.title,
            m: mastery(events, t.id),
            first: firstTryRate(events, weekly, t.id),
            hints: hintRate(events, weekly, t.id),
            picks: propertyAccuracy(events, weekly, t.id),
          }),
        ),
      })),
    [modules, events, weekly],
  )
  // Few types ask which property a line used: no empty column for the others.
  const picks = groups.some((g) => g.rows.some((r) => r.picks.rate !== null))
  if (phone)
    return (
      <div className="mt-1 space-y-4">
        {groups.map((g) => (
          <div key={g.id}>
            {g.title && <h5 className="text-xs font-semibold uppercase tracking-wide text-coral-700">{g.title}</h5>}
            <ul className="divide-y divide-navy-100">
              {g.rows.map((r) => (
                <SkillItem key={r.id} r={r} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  return (
    <div className="mt-1 overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-sm [&_thead_th]:whitespace-nowrap">
        <caption className="sr-only">
          Mastery, first-try rate and hints{picks ? ', property picks' : ''}: {title}
        </caption>
        <thead className="bg-navy-50 text-navy">
          <tr>
            {['Problem type', 'Mastery', 'Mastered', 'First-try', 'Hints', ...(picks ? ['Property picks'] : []), 'Last practiced'].map((name) => (
              <th key={name} scope="col" className="px-3 py-2 font-semibold">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.id}>
              {g.title && (
                <tr className="border-t border-navy-100">
                  <th scope="colgroup" colSpan={picks ? 7 : 6} className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-coral-700">
                    {g.title}
                  </th>
                </tr>
              )}
              {g.rows.map((r) => (
                <SkillRow key={r.id} r={r} picks={picks} />
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const percent = (rate: number) => `${Math.round(rate * 100)}%`

function SkillItem({ r }: { r: SkillInfo }) {
  const { m, first, hints, picks } = r
  const tried = first.rate !== null || m.rate !== null
  const facts = [
    m.count > 0 && m.count < m.window && `${m.count} of ${m.window} problems`,
    first.rate !== null && `first try ${percent(first.rate)}`,
    hints.rate !== null && hints.rate > 0 && `hints ${hints.rate.toFixed(1)} per step`,
    picks.rate !== null && `property picks ${percent(picks.rate)}`,
    tried && m.lastAt !== null && relativeDays(m.lastAt),
  ].filter((fact) => typeof fact === 'string')
  return (
    <li className="py-2" data-skill={r.id}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-medium text-navy">{r.title}</span>{' '}
        {m.mastered ? (
          <span className="shrink-0 text-sm font-semibold text-ok">
            <span aria-hidden>✓ </span>mastered
          </span>
        ) : m.rate !== null ? (
          <span className="shrink-0 text-sm font-medium text-navy">mastery {percent(m.rate)}</span>
        ) : (
          <span className="shrink-0 text-sm text-navy/80">{tried ? 'not finished yet' : 'not tried yet'}</span>
        )}
      </div>
      {facts.length > 0 && (
        <p className="text-sm text-navy/80">
          {facts.map((fact, i) => (
            // A line breaks between two facts, not inside one.
            <Fragment key={fact}>
              {i > 0 && ' '}
              <span className="whitespace-nowrap">
                {fact}
                {i < facts.length - 1 && ' ·'}
              </span>
            </Fragment>
          ))}
        </p>
      )}
    </li>
  )
}

function NoData() {
  return (
    <span className="text-navy/80">
      <span aria-hidden>—</span>
      <span className="sr-only">no data yet</span>
    </span>
  )
}

/** A rate and what it was counted from: "87% (45/52)". */
function Rate({ r, text }: { r: RatioInfo; text: (rate: number) => string }) {
  if (r.rate === null) return <NoData />
  return (
    <span>
      {text(r.rate)}{' '}
      <span className="text-xs text-navy/80">
        ({r.numerator}/{r.denominator})
      </span>
    </span>
  )
}

function SkillRow({ r, picks }: { r: SkillInfo; picks: boolean }) {
  return (
    <tr className="border-t border-navy-100 align-top">
      <th scope="row" className="px-3 py-2 font-medium text-navy">
        {r.title}
      </th>
      <td className="px-3 py-2 text-navy">
        {r.m.rate === null ? (
          <NoData />
        ) : (
          <span>
            {percent(r.m.rate)}{' '}
            <span className="text-xs text-navy/80">
              ({r.m.count} of {r.m.window})
            </span>
          </span>
        )}
      </td>
      <td className="px-3 py-2">
        {r.m.mastered ? (
          <span className="font-semibold text-ok">
            <span aria-hidden>✓ </span>mastered
          </span>
        ) : (
          <span className="text-navy/80">not yet</span>
        )}
      </td>
      <td className="px-3 py-2 text-navy">
        <Rate r={r.first} text={percent} />
      </td>
      <td className="px-3 py-2 text-navy">
        <Rate r={r.hints} text={(rate) => `${rate.toFixed(1)} per step`} />
      </td>
      {picks && (
        <td className="px-3 py-2 text-navy">
          <Rate r={r.picks} text={percent} />
        </td>
      )}
      <td className="px-3 py-2 text-navy">{r.m.lastAt === null ? 'never' : relativeDays(r.m.lastAt)}</td>
    </tr>
  )
}
