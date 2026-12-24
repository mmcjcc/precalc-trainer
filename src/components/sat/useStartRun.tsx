import { useCallback, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomSheet } from '@/components/BottomSheet'
import { randomSeed } from '@/content/rng'
import { assemble, type AssembleOptions, type PracticeKind } from '@/session/sat/assemble'
import { fetchSatItems } from '@/session/sat/loadItems'
import { canRun } from '@/session/sat/drawTest'
import type { TestKind } from '@/session/sat/plan'
import { checkedCount, finishRun, leavesResult, loadRun, newRun, resultWaiting, saveNewRun, seenOnly, settleRun, type SatRunState } from '@/session/sat/run'
import { startTest } from '@/session/sat/testRun'
import { useStore } from '@/store'
import { whereText } from './ContinueCard'
import { handedInText, questionsText } from './words'

/** Said once when this device cannot keep the run (storage blocked or full). */
export function warnRunNotSaved(mode: SatRunState['mode']): void {
  useStore.getState().toast(`This ${mode === 'test' ? 'test' : 'set'} could not be saved on this device.`, {
    tone: 'bad',
    detail: 'It keeps going while the app is open, but closing the app ends it.',
  })
}

type StartKind = PracticeKind | TestKind
const isTest = (kind: StartKind): kind is TestKind => kind === 'full' || kind === 'section'

interface Ask {
  /** The run still open, or null: the last one is finished, but its result is not on this device. */
  open: SatRunState | null
  kind: StartKind
  opts: AssembleOptions
  /** A new test starts right after the open one is put away: what she saw in that one may come again in it. */
  again?: string
}

/** Said before she ends a test without an answer for another one: how many of the new one's questions she knows by then. */
function againText(open: SatRunState, kind: StartKind, opts: AssembleOptions): string | null {
  if (!isTest(kind) || leavesResult(open)) return null
  const seen = seenOnly(open, Date.now())
  if (!seen) return null
  const offer = canRun(kind, opts.section === 'rw' ? 'rw' : 'math', [...useStore.getState().satResults, seen])
  return offer.seen > 0 ? `You have read some of its questions, so you would know ${offer.seen} of the ${offer.questions} in the new test.` : null
}

const askAbout = (open: SatRunState, kind: StartKind, opts: AssembleOptions): Ask => {
  const again = againText(open, kind, opts)
  return { open, kind, opts, ...(again ? { again } : {}) }
}

/**
 * Starting a practice run or a test, from the hub, a skill's page or a result. With one still open, or a result this
 * device had no room for, it asks first: nothing she did goes without her saying so. Render `dialog` somewhere on the page.
 * `start` resolves when the run is on the screen, or when it could not start and she knows why.
 */
export function useStartRun(): { start: (kind: StartKind, opts?: AssembleOptions) => Promise<void>; dialog: ReactNode } {
  const navigate = useNavigate()
  const [ask, setAsk] = useState<Ask | null>(null)

  /** `letGo`: she knows that the last result is not on this device. */
  const begin = useCallback(
    async (kind: StartKind, opts: AssembleOptions, letGo = false) => {
      const { toast } = useStore.getState()
      try {
        await fetchSatItems()
      } catch {
        toast('The questions did not load.', { tone: 'bad', detail: 'Check that you are online, then try again.' })
        return
      }
      await settleRun()
      const open = loadRun()
      if (open && open.finishedAt === undefined) return setAsk(askAbout(open, kind, opts))
      if (!letGo && resultWaiting()) return setAsk({ open: null, kind, opts })
      const seed = opts.seed ?? randomSeed()
      if (isTest(kind)) {
        // Drawing it takes a moment on a slow phone: the page says so first.
        await new Promise((paint) => setTimeout(paint, 30))
        const results = useStore.getState().satResults
        const section = opts.section === 'rw' ? 'rw' : 'math'
        const test = startTest(kind, section, results, { seed, now: Date.now() })
        if (!test) {
          toast('This test cannot start right now.', { tone: 'bad', detail: canRun(kind, section, results).reason ?? 'Try it once more.' })
          return
        }
        if (saveNewRun(test).how === 'memory') warnRunNotSaved('test')
        navigate('/sat/run')
        return
      }
      const built = assemble(kind, opts, useStore.getState().satResults, seed)
      if (built.modules.length === 0) {
        toast('There are no questions here yet.')
        return
      }
      if (saveNewRun(newRun(kind, built, { seed, now: Date.now() })).how === 'memory') warnRunNotSaved('practice')
      navigate('/sat/run')
    },
    [navigate],
  )

  const start = useCallback(
    async (kind: StartKind, opts: AssembleOptions = {}) => {
      const open = loadRun()
      if (open && open.finishedAt === undefined) setAsk(askAbout(open, kind, opts))
      else await begin(kind, opts)
    },
    [begin],
  )

  const close = useCallback(() => setAsk(null), [])
  const done = ask?.open ? checkedCount(ask.open) : 0
  const openTest = ask?.open?.mode === 'test'
  const keeps = ask?.open ? leavesResult(ask.open) : false

  async function endIt() {
    if (!ask) return
    const { kind, opts } = ask
    setAsk(null)
    try {
      await fetchSatItems()
    } catch {
      useStore.getState().toast('The questions did not load.', { tone: 'bad', detail: `Your open ${openTest ? 'test' : 'set'} is still saved. Try again when you are online.` })
      return
    }
    // The run as it is now: another window may have gone on with it while the dialog was open. `finishRun` keeps what there
    // is to keep, as it does when she ends the run from inside, and puts the run away.
    const open = loadRun()
    const id = open && finishRun(open)
    if (id) {
      navigate(`/sat/result/${id}`)
      return
    }
    await begin(kind, opts)
  }

  const button = 'min-h-11 w-full rounded-xl px-4 font-semibold'
  const filled = `${button} bg-navy text-white hover:bg-navy-600`
  const plain = `${button} border border-navy-100 bg-white text-navy hover:bg-navy-50`
  const dialog = (
    <BottomSheet open={ask !== null} onClose={close} title={ask && !ask.open ? 'Your last set is not saved yet' : openTest ? 'You have a test open' : 'You have a set open'}>
      {ask?.open && (
        <div className="space-y-3">
          <p className="text-navy">
            {whereText(ask.open)}.{' '}
            {openTest
              ? done > 0
                ? `You have answered ${questionsText(done)}. Ending the test keeps ${done === 1 ? 'that one' : 'those'}, but you cannot go on with it later.`
                : keeps
                  ? `${handedInText(ask.open)}. Ending the test keeps that as a result, but you cannot go on with it later.`
                  : `You have not answered a question in it yet.${ask.again ? ` ${ask.again}` : ''}`
              : done > 0
                ? `You have checked ${questionsText(done)}, and ending it keeps ${done === 1 ? 'that one' : 'those'}.`
                : 'You have not checked a question in it yet.'}
          </p>
          <button type="button" onClick={() => navigate('/sat/run')} className={filled}>
            Continue it
          </button>
          <button type="button" onClick={() => void endIt()} className={plain}>
            {keeps ? 'End it and see what I did' : 'End it and start the new one'}
          </button>
          <button type="button" onClick={close} className={`${button} text-navy underline`}>
            Cancel
          </button>
        </div>
      )}
      {ask && !ask.open && (
        <div className="space-y-3">
          <p className="text-navy">
            This device has no room for its result. If you start a new set now, that result is gone once the app closes. To keep it, export a backup from Progress first, or free
            some space and try again.
          </p>
          <button type="button" onClick={close} className={filled}>
            Not now
          </button>
          <button
            type="button"
            onClick={() => {
              setAsk(null)
              void begin(ask.kind, ask.opts, true)
            }}
            className={plain}
          >
            Start the new one anyway
          </button>
        </div>
      )}
    </BottomSheet>
  )
  return { start, dialog }
}
