/**
 * "Practice test" on the hub: the tests this app has, why one cannot start yet, and what she should know before she
 * starts one. `canRun` counts the questions that are really there; the first count takes a moment, so it waits until the
 * hub is on the screen.
 */
import { useCallback, useEffect, useId, useState } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import type { SatSection } from '@/content/sat/types'
import type { AssembleOptions } from '@/session/sat/assemble'
import { canRun, type TestOffer } from '@/session/sat/drawTest'
import { BREAK_SECS, modulePlan, type TestKind } from '@/session/sat/plan'
import type { SatResult } from '@/store'
import { SatNotice } from './SatNotice'
import { limitText, minutesText, SECTION_TITLE } from './words'

interface Test {
  id: 'full' | SatSection
  kind: TestKind
  section?: SatSection
  title: string
}

const TESTS: readonly Test[] = [
  { id: 'full', kind: 'full', title: 'Full test' },
  { id: 'rw', kind: 'section', section: 'rw', title: SECTION_TITLE.rw },
  { id: 'math', kind: 'section', section: 'math', title: SECTION_TITLE.math },
]

type Offers = { test: Test; offer: TestOffer }[]

/** The tests this build has, or null while they are counted. */
function useOffers(results: readonly SatResult[]): Offers | null {
  const [offers, setOffers] = useState<Offers | null>(null)
  useEffect(() => {
    const count = () => setOffers(TESTS.map((test) => ({ test, offer: canRun(test.kind, test.section, results) })).filter((x) => x.offer.exists))
    // When the browser has nothing better to do, or after a second anyway. Safari has no idle callback.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(count, { timeout: 1000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(count, 200)
    return () => clearTimeout(id)
  }, [results])
  return offers
}

/** "54 questions in two modules, 64 min." */
function sizeText({ test, offer }: Offers[number]): string {
  return test.kind === 'full'
    ? `Both sections, as on test day: ${offer.questions} questions, ${limitText(offer.limitSecs)} plus a ${minutesText(BREAK_SECS).replace(' minutes', '-minute')} break.`
    : `${offer.questions} questions in two modules, ${limitText(offer.limitSecs)}.`
}

export function TestCard({ results, start }: { results: readonly SatResult[]; start: (kind: TestKind, opts?: AssembleOptions) => Promise<void> }) {
  const titleId = useId()
  const offers = useOffers(results)
  const [asked, setAsked] = useState<Offers[number] | null>(null)
  const [starting, setStarting] = useState(false)
  const close = useCallback(() => setAsked(null), [])

  async function go(test: Test) {
    // Closed first: `start` may have a question of its own, and two dialogs must not stand on each other.
    setAsked(null)
    setStarting(true)
    await start(test.kind, test.section ? { section: test.section } : {})
    setStarting(false)
  }

  return (
    <section aria-labelledby={titleId} className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4" data-sat-tests="">
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        Practice test
      </h2>
      <p className="text-sm text-navy/80">
        Timed like the real one. You can skip, mark and come back inside a module, and you find out what was right at the end.
      </p>
      <p role="status" className={offers === null || starting ? 'text-sm text-navy/80' : 'sr-only'}>
        {starting ? 'Getting your test ready…' : offers === null ? 'Seeing which tests are ready…' : ''}
      </p>
      {offers && (
        <ul className="divide-y divide-navy-100">
          {offers.map((x) => (
            <li key={x.test.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2" data-sat-test={x.test.id}>
              <span className="min-w-0 flex-1 basis-40">
                <span className="block font-semibold text-navy">{x.test.title}</span>
                <span className="block text-sm text-navy/80">{x.offer.ok ? sizeText(x) : x.offer.reason}</span>
              </span>
              {x.offer.ok && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => setAsked(x)}
                  aria-haspopup="dialog"
                  aria-label={x.test.kind === 'full' ? 'Take the full test' : `Take the ${x.test.title} test`}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50 disabled:opacity-60"
                >
                  Take it
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <BottomSheet open={asked !== null} onClose={close} title={asked?.test.kind === 'full' ? 'Full practice test' : `Practice test, ${asked?.test.title ?? ''}`}>
        {asked && <BeforeYouStart asked={asked} onStart={() => void go(asked.test)} onClose={close} />}
      </BottomSheet>
    </section>
  )
}

function BeforeYouStart({ asked: { test, offer }, onStart, onClose }: { asked: Offers[number]; onStart: () => void; onClose: () => void }) {
  const times = (s: SatSection) => minutesText(modulePlan(s).limitSecs)
  const button = 'min-h-12 w-full rounded-xl px-4 font-semibold'
  return (
    <div className="space-y-3" data-sat-before="">
      <p className="text-navy">
        {test.kind === 'full'
          ? `${offer.questions} questions: two modules of Reading and Writing (${times('rw')} each), a break of ${minutesText(BREAK_SECS)}, then two of Math (${times('math')} each).`
          : `${offer.questions} questions in two modules of ${times(test.section ?? 'math')} each.`}
      </p>
      {offer.seenText !== null && (
        <p className="rounded-xl bg-gold-100 p-3 text-navy" data-sat-seen="">
          {offer.seenText}
        </p>
      )}
      <ul className="list-disc space-y-1 pl-5 text-ink">
        <li>You see what was right, and why, after the whole test. You get counts and what to work on, not a score.</li>
        <li>Once you hand in a module, you cannot go back into it.</li>
        <li>If you have to leave, your place is saved and the module’s clock waits. Your result says how long you were away.{test.kind === 'full' ? ' Only the break keeps running.' : ''}</li>
        <li>Finish it on this device: an open test is not in a backup.</li>
      </ul>
      <button type="button" onClick={onStart} className={`${button} bg-navy text-white hover:bg-navy-600`}>
        Start the test
      </button>
      <button type="button" onClick={onClose} className={`${button} border border-navy-100 bg-white text-navy hover:bg-navy-50`}>
        Not now
      </button>
      <SatNotice />
    </div>
  )
}
