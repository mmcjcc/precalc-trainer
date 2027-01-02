import { useId, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { CardColumns } from '@/components/CardColumns'
import { Link } from 'react-router-dom'
import { COURSES, courseOfSkill } from '@/content'
import { FILE_NAME } from '@/appInfo'
import { STORE } from '@/edition'
import { mistakeTitle as patternTitle } from '@/engine/matchers/mistakeNames'
import { isNativeApp } from '@/components/nativeApp'
import { MistakeCardList } from '@/components/rewards/MistakeCards'
import { SatProgress } from '@/components/sat/SatProgress'
import { SaveNotice } from '@/components/SaveNotice'
import { useBreakpoint } from '@/components/useBreakpoint'
import { ProblemTypeRings, SkillTables } from '@/pages/progress/ProblemTypes'
import { saveFile } from '@/session/saveFile'
import {
  dayKey,
  relativeDays,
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
  type Weekly,
} from '@/store'


/** One number of the four at the top. `onDark`: the phone layout has the four on one card in the primary colour (docs/progress/phone-look.md). */
function Stat({ label, value, note, onDark = false }: { label: string; value: string; note: string; onDark?: boolean }) {
  return (
    <div className={onDark ? 'min-w-0' : 'rounded-2xl border border-navy-100 bg-white p-4'}>
      <p className={`text-sm font-semibold ${onDark ? 'text-white/85' : 'text-navy/80'}`}>{label}</p>
      <p className={`mt-1 text-3xl ${onDark ? 'font-bold text-gold' : 'font-semibold text-navy'}`}>{value}</p>
      <p className={`mt-1 text-xs ${onDark ? 'text-white/85' : 'text-navy/80'}`}>{note}</p>
    </div>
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
        <PatternTable key={group.id} group={group} />
      ))}
    </>
  )
}

/** This many of a class's mistakes, the newest and most frequent ones, before "Show all". */
const FIRST_PATTERNS = 10

function PatternTable({ group }: { group: PatternGroup }) {
  const [all, setAll] = useState(false)
  // Two more are no reason for a button.
  const long = group.rows.length > FIRST_PATTERNS + 2
  const rows = long && !all ? group.rows.slice(0, FIRST_PATTERNS) : group.rows
  return (
    <section aria-labelledby={`progress-patterns-${group.id}`} className="space-y-2">
      <h3 id={`progress-patterns-${group.id}`} className="text-lg font-semibold text-navy">
        {group.title}
      </h3>
      <div className="rounded-2xl border border-navy-100 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            Error patterns for {group.title}, this week compared with everything before this week
          </caption>
          <thead className="text-navy">
            <tr>
              <th scope="col" className="rounded-tl-2xl bg-navy-50 px-3 py-2 font-semibold">
                Pattern
              </th>
              <th scope="col" className="w-20 wrap-normal bg-navy-50 px-3 py-2 font-semibold sm:w-32">
                This week
              </th>
              <th scope="col" className="w-20 wrap-normal rounded-tr-2xl bg-navy-50 px-3 py-2 font-semibold sm:w-40">
                Before<span className="max-sm:sr-only"> this week</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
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
        {long && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            className="min-h-11 w-full border-t border-navy-100 px-3 text-left text-sm font-semibold text-navy underline"
          >
            {all ? 'Show fewer' : `Show all ${group.rows.length}`}
          </button>
        )}
      </div>
    </section>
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
  const noteBackup = useStore((s) => s.noteBackup)
  const importJson = useStore((s) => s.importJson)
  const lastBackupAt = useStore((s) => s.meta.lastBackupAt)
  const native = isNativeApp()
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

  async function save() {
    const json = exportJson({ kept: false })
    setExportStatus(null)
    try {
      const outcome = await saveFile(`${FILE_NAME}-backup-${dayKey(Date.now())}.json`, json)
      if (outcome === 'cancelled') return
      setExportStatus(`Backup file ${native ? 'saved' : 'downloaded'}. Keep it somewhere safe, or import it on your other device.`)
    } catch {
      setExportText(json)
      setExportStatus(`${native ? 'This phone could not save the file' : 'This browser blocked the download'}, so the backup text is below. Copy it somewhere safe.`)
    }
    noteBackup()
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
            onClick={() => void save()}
            className="min-h-11 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-600"
          >
            {native ? 'Save' : 'Download'} backup (.json)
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

      <div className={phone ? 'home-hero grid grid-cols-2 gap-x-4 gap-y-5' : 'grid grid-cols-2 gap-3 md:grid-cols-4'} data-progress-stats="">
        <Stat label="Day streak" value={String(streak.days)} note={streak.note} onDark={phone} />
        <Stat
          label="Finished"
          value={String(habits.done)}
          note={minutes > 0 ? `about ${minutes} min of focused work` : 'problems worked to the end'}
          onDark={phone}
        />
        <Stat label="Left unfinished" value={String(habits.abandoned)} note="problems started and set aside" onDark={phone} />
        <Stat
          label="Drill"
          value={drill.rate === null ? '—' : `${Math.round(drill.rate * 100)}%`}
          note={drill.denominator === 0 ? 'not tried yet' : `${drill.numerator} of ${drill.denominator} right`}
          onDark={phone}
        />
      </div>

      <SatProgress />

      {/* Her mistakes come before the problem types: they are the short part, and the one to do something about. */}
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
        <section aria-labelledby="progress-patterns" className="space-y-2">
          <h2 id="progress-patterns" className="text-lg font-semibold text-navy">
            Error patterns
          </h2>
          <PatternTables />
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

      <CardColumns>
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
        <BackupSection />
      </CardColumns>
    </div>
  )
}

export default ProgressPage
