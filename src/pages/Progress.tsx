import { Fragment, useId, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { CardColumns } from '@/components/CardColumns'
import { Link } from 'react-router-dom'
import { allTemplates, COURSES, courseOfModule, courseOfSkill, modulesInUnit, retiredTemplate, unitsWithModules } from '@/content'
import { STORE } from '@/edition'
import { ERROR_PATTERNS } from '@/engine'
import type { ErrorPatternId } from '@/shared/types'
import { MistakeCardList } from '@/components/rewards/MistakeCards'
import { SkillRing } from '@/components/rewards/Rings'
import { RING_WORD } from '@/components/rewards/words'
import { SatProgress } from '@/components/sat/SatProgress'
import { SaveNotice } from '@/components/SaveNotice'
import { useBreakpoint } from '@/components/useBreakpoint'
import {
  dayKey,
  firstTryRate,
  hintRate,
  knownSkills,
  mastery,
  propertyAccuracy,
  relativeDays,
  skillRings,
  startOfIsoWeek,
  useDrillAccuracy,
  useEvents,
  useHabits,
  useRewards,
  useRewardsOn,
  useStore,
  useStreak,
  useWeekly,
  type Ev,
  type ImportMode,
  type RatioInfo,
  type SkillRingInfo,
  type Weekly,
} from '@/store'

function patternTitle(id: string): string {
  return id in ERROR_PATTERNS ? ERROR_PATTERNS[id as ErrorPatternId].title : id.replace(/_/g, ' ')
}

function NoData() {
  return (
    <span className="text-navy/60">
      <span aria-hidden>—</span>
      <span className="sr-only">no data yet</span>
    </span>
  )
}

function Percent({ r }: { r: RatioInfo }) {
  if (r.rate === null) return <NoData />
  return (
    <span>
      {Math.round(r.rate * 100)}%{' '}
      <span className="text-xs text-navy/70">
        ({r.numerator}/{r.denominator})
      </span>
    </span>
  )
}

function PerStep({ r }: { r: RatioInfo }) {
  if (r.rate === null) return <NoData />
  return (
    <span>
      {r.rate.toFixed(1)} per step{' '}
      <span className="text-xs text-navy/70">
        ({r.numerator}/{r.denominator})
      </span>
    </span>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-4">
      <p className="text-sm font-semibold text-navy/80">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-navy">{value}</p>
      <p className="mt-1 text-xs text-navy/70">{note}</p>
    </div>
  )
}

interface SkillRowInfo {
  id: string
  title: string
  m: ReturnType<typeof mastery>
  first: RatioInfo
  hints: RatioInfo
  prop: RatioInfo
}

function SkillRow({ r }: { r: SkillRowInfo }) {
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
            {Math.round(r.m.rate * 100)}%{' '}
            <span className="text-xs text-navy/70">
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
          <span className="text-navy/70">not yet</span>
        )}
      </td>
      <td className="px-3 py-2 text-navy">
        <Percent r={r.first} />
      </td>
      <td className="px-3 py-2 text-navy">
        <PerStep r={r.hints} />
      </td>
      <td className="px-3 py-2 text-navy">
        <Percent r={r.prop} />
      </td>
      <td className="px-3 py-2 text-navy">{r.m.lastAt === null ? 'never' : relativeDays(r.m.lastAt)}</td>
    </tr>
  )
}

interface ClassSkillGroup {
  id: string
  title: string
  modules: { id: string; title: string; rows: SkillRowInfo[] }[]
  /** Skills that belong to no registered module (a drill family, a retired id). */
  extra: SkillRowInfo[]
}

function SkillTables() {
  const events = useEvents()
  const weekly = useWeekly()
  const classes = useMemo(() => {
    function rowFor(skill: string, title: string): SkillRowInfo {
      return {
        id: skill,
        title,
        m: mastery(events, skill),
        first: firstTryRate(events, weekly, skill),
        hints: hintRate(events, weekly, skill),
        prop: propertyAccuracy(events, weekly, skill),
      }
    }
    const byId = new Map<string, ClassSkillGroup>()
    function ensure(id: string, title: string): ClassSkillGroup {
      let g = byId.get(id)
      if (!g) {
        g = { id, title, modules: [], extra: [] }
        byId.set(id, g)
      }
      return g
    }
    const moduleGroup = new Map<string, ClassSkillGroup['modules'][number]>()
    const templateIds = new Set<string>()
    for (const { module, template } of allTemplates()) {
      templateIds.add(template.id)
      const placed = courseOfModule(module.id)
      const cls = placed ? ensure(placed.course.id, placed.course.title) : ensure('other', 'Other')
      let mod = moduleGroup.get(module.id)
      if (!mod) {
        mod = { id: module.id, title: module.title, rows: [] }
        moduleGroup.set(module.id, mod)
        cls.modules.push(mod)
      }
      mod.rows.push(rowFor(template.id, template.title))
    }
    for (const skill of knownSkills(events, weekly)) {
      // SAT questions are not problem types: their numbers are in the SAT class.
      if (templateIds.has(skill) || skill.startsWith('sat:')) continue
      // A retired type keeps its row, under its class and by its name.
      const old = retiredTemplate(skill)
      const home = old ? courseOfModule(old.moduleId) : null
      const group = home ? ensure(home.course.id, home.course.title) : ensure('other', 'Other')
      group.extra.push(rowFor(skill, old?.template.title ?? skill))
    }
    const ordered: ClassSkillGroup[] = []
    for (const course of COURSES) {
      const g = byId.get(course.id)
      if (g && (g.modules.length > 0 || g.extra.length > 0)) ordered.push(g)
    }
    const other = byId.get('other')
    if (other && (other.modules.length > 0 || other.extra.length > 0)) ordered.push(other)
    return ordered
  }, [events, weekly])

  return (
    <>
      {classes.map((g) => (
        <section key={g.id} aria-labelledby={`progress-class-${g.id}`} className="space-y-2">
          <h3 id={`progress-class-${g.id}`} className="text-lg font-semibold text-navy">
            {g.title}
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-navy-100 bg-white">
            <table className="w-full min-w-[46rem] text-left text-sm [&_thead_th]:whitespace-nowrap">
              <caption className="sr-only">Mastery, first-try rate, hints and property picks for {g.title}</caption>
              <thead className="bg-navy-50 text-navy">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Problem type
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Mastery
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Mastered
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    First-try
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Hints
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Property picks
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Last practiced
                  </th>
                </tr>
              </thead>
              <tbody>
                {g.modules.map((mod) => (
                  <Fragment key={mod.id}>
                    <tr className="border-t border-navy-100">
                      <th
                        scope="colgroup"
                        colSpan={7}
                        className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-coral-700"
                      >
                        {mod.title}
                      </th>
                    </tr>
                    {mod.rows.map((r) => (
                      <SkillRow key={r.id} r={r} />
                    ))}
                  </Fragment>
                ))}
                {g.extra.map((r) => (
                  <SkillRow key={r.id} r={r} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  )
}

interface PatternRow {
  pattern: string
  thisWeek: number
  before: number
}

interface PatternGroup {
  id: string
  title: string
  rows: PatternRow[]
}

/**
 * Same split as `patternCounts` (this ISO week vs everything before, and every weekly bucket counts
 * as before), but each skill's mistakes stay with that skill's class. A skill on no registered
 * module goes under Other. A pattern that shows up in two classes is two rows.
 */
function patternGroups(events: Ev[], weekly: Weekly, now: number): PatternGroup[] {
  const weekStart = startOfIsoWeek(now)
  const groups = new Map<string, { title: string; rows: Map<string, PatternRow> }>()

  function groupFor(skill: string): { title: string; rows: Map<string, PatternRow> } {
    const placed = courseOfSkill(skill)
    const id = placed?.course.id ?? 'other'
    const title = placed?.course.title ?? 'Other'
    let group = groups.get(id)
    if (!group) {
      group = { title, rows: new Map() }
      groups.set(id, group)
    }
    return group
  }

  function add(skill: string, pattern: string, field: 'thisWeek' | 'before', n: number) {
    const group = groupFor(skill)
    let row = group.rows.get(pattern)
    if (!row) {
      row = { pattern, thisWeek: 0, before: 0 }
      group.rows.set(pattern, row)
    }
    row[field] += n
  }

  for (const event of events) {
    if ((event.t !== 'step_rejected' && event.t !== 'final_answer') || !event.pattern) continue
    add(event.skill, event.pattern, event.at >= weekStart ? 'thisWeek' : 'before', 1)
  }
  for (const skills of Object.values(weekly)) {
    for (const [skill, bucket] of Object.entries(skills)) {
      for (const [pattern, n] of Object.entries(bucket.patterns)) add(skill, pattern, 'before', n)
    }
  }

  function sortRows(rows: Map<string, PatternRow>): PatternRow[] {
    return [...rows.values()].sort(
      (a, b) => b.thisWeek - a.thisWeek || b.before - a.before || a.pattern.localeCompare(b.pattern),
    )
  }

  const ordered: PatternGroup[] = []
  for (const course of COURSES) {
    const group = groups.get(course.id)
    if (group && group.rows.size > 0) ordered.push({ id: course.id, title: group.title, rows: sortRows(group.rows) })
  }
  const other = groups.get('other')
  if (other && other.rows.size > 0) ordered.push({ id: 'other', title: other.title, rows: sortRows(other.rows) })
  return ordered
}

function PatternTables() {
  const events = useEvents()
  const weekly = useWeekly()
  const groups = useMemo(() => patternGroups(events, weekly, Date.now()), [events, weekly])
  if (groups.length === 0) {
    return (
      <p className="rounded-2xl border border-navy-100 bg-white p-4 text-navy/80">
        No mistakes logged yet. When the checker stops a step, the mistake gets a name and shows up here, so you can watch
        it fade week by week.
      </p>
    )
  }
  return (
    <>
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`progress-patterns-${group.id}`} className="space-y-2">
          <h3 id={`progress-patterns-${group.id}`} className="text-lg font-semibold text-navy">
            {group.title}
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-navy-100 bg-white">
            <table className="w-full min-w-[26rem] text-left text-sm">
              <caption className="sr-only">
                Error patterns for {group.title}, this week compared with everything before this week
              </caption>
              <thead className="bg-navy-50 text-navy">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Pattern
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    This week
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Before this week
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => (
                  <tr key={row.pattern} className="border-t border-navy-100">
                    <th scope="row" className="px-3 py-2 font-medium text-navy">
                      {patternTitle(row.pattern)}
                    </th>
                    <td className="px-3 py-2 text-navy">{row.thisWeek}</td>
                    <td className="px-3 py-2 text-navy">{row.before}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  )
}

const NEW_RING: SkillRingInfo = { level: 'new', fill: 0, strong: 0, count: 0 }

/**
 * Rewards on: a ring per problem type, grouped by class and unit (registered modules only), from the last-five
 * mastery rule: New, Practiced, Solid (three of the last five went well), Mastered.
 */
function ProblemTypeRings() {
  const events = useEvents()
  const rings = useMemo(() => skillRings(events), [events])
  const groups = useMemo(
    () =>
      COURSES.map((course) => ({
        course,
        units: unitsWithModules(course).map((unit) => ({
          unit,
          templates: modulesInUnit(unit).flatMap((module) => module.templates),
        })),
      })).filter((g) => g.units.length > 0),
    [],
  )
  return (
    <>
      {groups.map(({ course, units }) => (
        <section key={course.id} aria-labelledby={`progress-rings-${course.id}`} className="space-y-3">
          <h3 id={`progress-rings-${course.id}`} className="text-lg font-semibold text-navy">
            {course.title}
          </h3>
          {units.map(({ unit, templates }) => {
            const mastered = templates.filter((t) => rings.get(t.id)?.level === 'mastered').length
            // A unit opens by itself once she has finished a problem in it; the rest stay one line each, so a
            // phone does not scroll through screens of empty rings to reach her mistakes.
            const started = templates.some((t) => rings.has(t.id))
            return (
              <details key={unit.id} open={started} data-unit={unit.id} className="group rounded-2xl border border-navy-100 bg-white p-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
                  <h4 className="min-w-0 flex-1 text-sm font-semibold text-navy">
                    {unit.label} · {unit.title}{' '}
                    <span className="font-normal text-navy/70">
                      · {mastered} of {templates.length} mastered
                    </span>
                  </h4>
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-navy/60 transition-transform group-open:rotate-90">
                    <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <ul aria-label={`${unit.label} problem types`} className="mt-2 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 lg:grid-cols-6">
                  {templates.map((t) => {
                    const ring = rings.get(t.id) ?? NEW_RING
                    return (
                      <li key={t.id} className="flex flex-col items-center gap-1 text-center" data-skill={t.id}>
                        <SkillRing ring={ring} title={t.title} />
                        <span aria-hidden className="line-clamp-2 text-xs font-medium text-navy">
                          {t.title}
                        </span>
                        <span aria-hidden className={`text-[11px] ${ring.level === 'mastered' ? 'font-semibold text-ok' : 'text-navy/70'}`}>
                          {RING_WORD[ring.level]}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </details>
            )
          })}
        </section>
      ))}
    </>
  )
}

/** Rewards on: every mistake card, the open ones first (closest to squashed), then the squashed ones. */
function MistakeCollection() {
  const { cards } = useRewards()
  if (cards.length === 0) {
    return (
      <p className="rounded-2xl border border-navy-100 bg-white p-4 text-navy/80">
        No mistakes caught yet. When the checker names one, it gets a card here; three clean problems of that type squash
        it.
      </p>
    )
  }
  const open = cards.filter((c) => !c.squashed)
  const squashed = cards.filter((c) => c.squashed)
  return (
    <div className="space-y-3">
      <p className="text-sm text-navy">
        {open.length} caught · {squashed.length} squashed
      </p>
      {open.length > 0 && <MistakeCardList cards={open} practice label="Caught" />}
      {squashed.length > 0 && <MistakeCardList cards={squashed} label="Squashed" />}
    </div>
  )
}

function DrillRows() {
  const property = useDrillAccuracy('property')
  const legal = useDrillAccuracy('legal')
  const line = (r: RatioInfo) =>
    r.denominator === 0 ? 'not tried yet' : `${r.numerator} of ${r.denominator} right (${Math.round((r.rate ?? 0) * 100)}%)`
  return (
    <dl className="divide-y divide-navy-100">
      <div className="flex flex-wrap justify-between gap-2 py-2">
        <dt className="text-navy">Which property?</dt>
        <dd className="font-semibold text-navy">{line(property)}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-2 py-2">
        <dt className="text-navy">Legal or illegal?</dt>
        <dd className="font-semibold text-navy">{line(legal)}</dd>
      </div>
    </dl>
  )
}

type Result = { ok: boolean; message: string }

function BackupSection() {
  const exportJson = useStore((s) => s.exportJson)
  const importJson = useStore((s) => s.importJson)
  const lastBackupAt = useStore((s) => s.meta.lastBackupAt)
  const [exportText, setExportText] = useState<string | null>(null)
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [importText, setImportText] = useState('')
  const [mode, setMode] = useState<ImportMode>('merge')
  const [result, setResult] = useState<Result | null>(null)
  const exportRef = useRef<HTMLTextAreaElement>(null)
  const exportId = useId()
  const importId = useId()
  const fileId = useId()
  const modeName = useId()

  const lastMs = lastBackupAt ? Date.parse(lastBackupAt) : Number.NaN
  const lastLine = Number.isFinite(lastMs) ? `Last backup: ${relativeDays(lastMs)}` : 'No backup from this device yet.'

  function download() {
    const json = exportJson()
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `${STORE ? 'math' : 'math-science'}-trainer-backup-${dayKey(Date.now())}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportStatus('Backup file downloaded. Keep it somewhere safe, or import it on your other device.')
    } catch {
      setExportText(json)
      setExportStatus('This browser blocked the download, so the backup text is below. Copy it somewhere safe.')
    }
  }

  function showText() {
    setExportText(exportJson())
    setExportStatus(null)
  }

  async function copy() {
    if (exportText === null) return
    try {
      await navigator.clipboard.writeText(exportText)
      setExportStatus('Copied. Paste it into a note or into Import on your other device.')
    } catch {
      exportRef.current?.focus()
      exportRef.current?.select()
      setExportStatus('Copying is blocked here, so the text is selected — press Ctrl+C, or long-press and tap Copy.')
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setImportText(await file.text())
      setResult(null)
    } catch {
      setResult({ ok: false, message: "Couldn't read that file. Open it and paste the text into the box instead." })
    }
  }

  function runImport() {
    if (!importText.trim()) {
      setResult({ ok: false, message: 'Choose a backup file or paste the backup text first.' })
      return
    }
    const r = importJson(importText, mode)
    if (!r.ok) {
      setResult({ ok: false, message: `That backup couldn't be imported: ${r.error}` })
      return
    }
    if (r.unsaved) {
      setResult({
        ok: false,
        message:
          'The backup is open on this page, but it is not saved on this device yet: there is not enough room, or storage is blocked. Keep the backup, make room, and keep this page open until the "Not saving" notice is gone.',
      })
      return
    }
    const events = `${r.added} ${r.added === 1 ? 'event' : 'events'}`
    setResult({
      ok: true,
      message:
        mode === 'merge'
          ? r.added === 0
            ? 'Merged — nothing new. This device already had everything in that backup.'
            : `Merged — ${events} added. Your bars and patterns now include them.`
          : `Replaced — this device now holds the backup's progress (${events}).`,
    })
  }

  return (
    <section aria-labelledby="progress-backup" className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4">
      <div>
        <h2 id="progress-backup" className="text-lg font-semibold text-navy">
          Backup
        </h2>
        <p className="mt-0.5 text-sm text-navy/80">
          Progress is saved on this device only. Export it to keep a copy or to carry it to your other device.
        </p>
        {/* What store/backup.ts `buildBackup` writes, and what lives in storage keys of its own. */}
        <p className="mt-1 text-sm text-navy/80">
          A backup holds your progress and mistakes, streak, rewards, study sets, and class and settings choices. It does not
          hold a problem or a set you are in the middle of, scratch pads, saved graphs
          {STORE ? '' : ', or your conversations with the tutor'}.
        </p>
        <p className="mt-1 text-sm font-semibold text-navy">{lastLine}</p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-navy">Export</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={download}
            className="min-h-11 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-600"
          >
            Download backup (.json)
          </button>
          <button
            type="button"
            onClick={showText}
            className="min-h-11 rounded-xl border border-navy-100 bg-white px-4 text-sm font-semibold text-navy hover:bg-navy-50"
          >
            Show backup text
          </button>
        </div>
        {exportText !== null && (
          <div className="space-y-2">
            <label htmlFor={exportId} className="block text-sm font-semibold text-navy">
              Backup text
            </label>
            <textarea
              id={exportId}
              ref={exportRef}
              readOnly
              value={exportText}
              rows={6}
              className="w-full rounded-xl border-2 border-navy-100 p-2 font-mono text-xs text-navy"
            />
            <button
              type="button"
              onClick={() => void copy()}
              className="min-h-11 rounded-xl border border-navy-100 bg-white px-4 text-sm font-semibold text-navy hover:bg-navy-50"
            >
              Copy
            </button>
          </div>
        )}
        <p role="status" className="text-sm text-navy">
          {exportStatus && (
            <>
              <span aria-hidden className="text-ok">
                ✓{' '}
              </span>
              {exportStatus}
            </>
          )}
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-navy">Import</h3>
        <div>
          <label htmlFor={fileId} className="block text-sm font-semibold text-navy">
            Backup file
          </label>
          <input
            id={fileId}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void onFile(e)}
            className="mt-1 block min-h-11 w-full text-sm text-navy file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-navy-50 file:px-4 file:font-semibold file:text-navy"
          />
        </div>
        <div>
          <label htmlFor={importId} className="block text-sm font-semibold text-navy">
            …or paste the backup text
          </label>
          <textarea
            id={importId}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value)
              setResult(null)
            }}
            rows={5}
            spellCheck={false}
            className="mt-1 w-full rounded-xl border-2 border-navy-100 p-2 font-mono text-xs text-navy focus:border-navy"
          />
        </div>
        <fieldset>
          <legend className="text-sm font-semibold text-navy">How to import</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-navy">
            <input
              type="radio"
              name={modeName}
              checked={mode === 'merge'}
              onChange={() => setMode('merge')}
              className="h-5 w-5 accent-navy"
            />
            Merge with this device (keeps everything from both)
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-navy">
            <input
              type="radio"
              name={modeName}
              checked={mode === 'replace'}
              onChange={() => setMode('replace')}
              className="h-5 w-5 accent-navy"
            />
            Replace this device&apos;s progress with the backup
          </label>
        </fieldset>
        {mode === 'replace' && (
          <p className="text-sm text-navy">
            <span aria-hidden className="text-coral-700">
              !{' '}
            </span>
            Careful: replace wipes the progress on this device first. Export above if you might want it back.
          </p>
        )}
        <button
          type="button"
          onClick={runImport}
          className="min-h-11 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-600"
        >
          {mode === 'merge' ? 'Import and merge' : 'Replace my progress'}
        </button>
        {result &&
          (result.ok ? (
            <p role="status" className="text-sm font-semibold text-ok">
              <span aria-hidden>✓ </span>
              {result.message}
            </p>
          ) : (
            <p role="alert" className="text-sm font-semibold text-bad">
              <span aria-hidden>✗ </span>
              {result.message}
            </p>
          ))}
      </div>
    </section>
  )
}

/** With rewards on, the streak is the goal streak (days in a row she met her daily goal). */
function useShownStreak(rewards: boolean): { days: number; note: string } {
  const dayStreak = useStreak()
  const view = useRewards()
  return rewards
    ? { days: view.streak.days, note: `days in a row you met your daily goal · ${view.streak.weekMet} of 7 this week` }
    : { days: dayStreak, note: 'days in a row with a finished problem' }
}

export function ProgressPage() {
  const rewards = useRewardsOn()
  const phone = useBreakpoint() === 'mobile'
  const streak = useShownStreak(rewards)
  const habits = useHabits()
  const drill = useDrillAccuracy()
  const minutes = Math.round(habits.secs / 60)
  // On a phone the rings and the mistake collection take the tables' place; a wide screen keeps them below.
  const tables = !rewards || !phone

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold text-navy">Progress</h1>
        <p className="max-w-2xl text-navy/80">
          Mastery is your last 5 finished problems of each type. Mistakes are counted by name, so you can see which ones
          are fading.
        </p>
      </header>

      <SaveNotice />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Day streak" value={String(streak.days)} note={streak.note} />
        <Stat label="Finished" value={String(habits.done)} note={minutes > 0 ? `about ${minutes} min of focused work` : 'problems worked to the end'} />
        <Stat label="Left unfinished" value={String(habits.abandoned)} note="problems started and set aside" />
        <Stat
          label="Drill"
          value={drill.rate === null ? '—' : `${Math.round(drill.rate * 100)}%`}
          note={drill.denominator === 0 ? 'not tried yet' : `${drill.numerator} of ${drill.denominator} right`}
        />
      </div>

      <SatProgress />

      {/* The mistake collection first: it is short and each card has a Practice button; the rings can be long. */}
      {rewards && (
        <section aria-labelledby="progress-mistakes" className="space-y-2">
          <h2 id="progress-mistakes" className="text-lg font-semibold text-navy">
            Mistake collection
          </h2>
          <MistakeCollection />
          <Link to="/monsters" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">
            See them all as monsters
          </Link>
        </section>
      )}

      {rewards && (
        <section aria-labelledby="progress-rings" className="space-y-3">
          <div>
            <h2 id="progress-rings" className="text-lg font-semibold text-navy">
              Problem types
            </h2>
            <p className="mt-0.5 max-w-2xl text-sm text-navy/80">
              Each ring fills a fifth for each of your last five problems of that type that went well: most lines right the
              first time, nothing shown, the answer right. Three is Solid; all five is Mastered. Tap a unit to open it.
            </p>
          </div>
          <ProblemTypeRings />
        </section>
      )}

      {tables && (
        <section aria-labelledby="progress-skills" className="space-y-2">
          <h2 id="progress-skills" className="text-lg font-semibold text-navy">
            By problem type
          </h2>
          <SkillTables />
        </section>
      )}

      {tables && (
        <section aria-labelledby="progress-patterns" className="space-y-2">
          <h2 id="progress-patterns" className="text-lg font-semibold text-navy">
            Error patterns
          </h2>
          <PatternTables />
        </section>
      )}

      <CardColumns>
        <section aria-labelledby="progress-habits" className="rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="progress-habits" className="text-lg font-semibold text-navy">
            Habits
          </h2>
          <dl className="mt-1 divide-y divide-navy-100">
            <div className="flex flex-wrap justify-between gap-2 py-2">
              <dt className="text-navy">Finished</dt>
              <dd className="font-semibold text-navy">{habits.done}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 py-2">
              <dt className="text-navy">Left unfinished</dt>
              <dd className="font-semibold text-navy">{habits.abandoned}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 py-2">
              <dt className="text-navy">Day streak</dt>
              <dd className="font-semibold text-navy">{streak.days}</dd>
            </div>
          </dl>
        </section>
        <section aria-labelledby="progress-drill" className="rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="progress-drill" className="text-lg font-semibold text-navy">
            Drill accuracy
          </h2>
          <div className="mt-1">
            <DrillRows />
          </div>
          {/* The drill has no tab of its own: it is here, and in Unit 1's modules on Home. */}
          <Link to="/drill" className="mt-2 inline-flex min-h-11 items-center font-semibold text-navy underline">
            Open the properties drill
          </Link>
        </section>
      </CardColumns>

      <BackupSection />
    </div>
  )
}

export default ProgressPage
