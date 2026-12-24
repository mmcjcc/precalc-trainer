import { useCallback, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomSheet } from '@/components/BottomSheet'
import { randomSeed } from '@/content/rng'
import { loadSatItems } from '@/content/sat/registry'
import { satPreview } from '@/content/sat/gate'
import { assemble, type AssembleOptions, type PracticeKind } from '@/session/sat/assemble'
import { checkedCount, clearRun, finishRun, loadRun, newRun, resultWaiting, saveNewRun, settleRun, type SatRunState } from '@/session/sat/run'
import { useStore } from '@/store'
import { whereText } from './ContinueCard'
import { questionsText } from './words'

/** Said once when this device cannot keep the run (storage blocked or full). */
export function warnRunNotSaved(): void {
  useStore.getState().toast('This set could not be saved on this device.', {
    tone: 'bad',
    detail: 'It keeps going while the app is open, but closing the app ends it.',
  })
}

interface Ask {
  /** The run still open, or null: the last one is finished, but its result is not on this device. */
  open: SatRunState | null
  kind: PracticeKind
  opts: AssembleOptions
}

/**
 * Starting a practice run, from the hub, a skill's page or a result. With one still open, or a result this device had no
 * room for, it asks first: nothing she did goes without her saying so. Render `dialog` somewhere on the page.
 */
export function useStartRun(): { start: (kind: PracticeKind, opts?: AssembleOptions) => void; dialog: ReactNode } {
  const navigate = useNavigate()
  const [ask, setAsk] = useState<Ask | null>(null)

  /** `letGo`: she knows that the last result is not on this device. */
  const begin = useCallback(
    async (kind: PracticeKind, opts: AssembleOptions, letGo = false) => {
      const { toast } = useStore.getState()
      try {
        await loadSatItems({ drafts: satPreview() })
      } catch {
        toast('The questions did not load.', { tone: 'bad', detail: 'Check that you are online, then try again.' })
        return
      }
      await settleRun()
      const open = loadRun()
      if (open && open.finishedAt === undefined) return setAsk({ open, kind, opts })
      if (!letGo && resultWaiting()) return setAsk({ open: null, kind, opts })
      const seed = opts.seed ?? randomSeed()
      const built = assemble(kind, opts, useStore.getState().satResults, seed)
      if (built.modules.length === 0) {
        toast('There are no questions here yet.')
        return
      }
      if (saveNewRun(newRun(kind, built, { seed, now: Date.now() })).how === 'memory') warnRunNotSaved()
      navigate('/sat/run')
    },
    [navigate],
  )

  const start = useCallback(
    (kind: PracticeKind, opts: AssembleOptions = {}) => {
      const open = loadRun()
      if (open && open.finishedAt === undefined) setAsk({ open, kind, opts })
      else void begin(kind, opts)
    },
    [begin],
  )

  const close = useCallback(() => setAsk(null), [])
  const done = ask?.open ? checkedCount(ask.open) : 0

  async function endIt() {
    if (!ask) return
    const { kind, opts } = ask
    setAsk(null)
    try {
      await loadSatItems({ drafts: satPreview() })
    } catch {
      useStore.getState().toast('The questions did not load.', { tone: 'bad', detail: 'Your open set is still saved. Try again when you are online.' })
      return
    }
    // The run as it is now: another window may have gone on with it while the dialog was open. What was checked is kept.
    const open = loadRun()
    const id = open && checkedCount(open) > 0 ? finishRun(open) : null
    if (id) {
      navigate(`/sat/result/${id}`)
      return
    }
    if (open && open.finishedAt === undefined) clearRun()
    await begin(kind, opts)
  }

  const button = 'min-h-11 w-full rounded-xl px-4 font-semibold'
  const filled = `${button} bg-navy text-white hover:bg-navy-600`
  const plain = `${button} border border-navy-100 bg-white text-navy hover:bg-navy-50`
  const dialog = (
    <BottomSheet open={ask !== null} onClose={close} title={ask && !ask.open ? 'Your last set is not saved yet' : 'You have a set open'}>
      {ask?.open && (
        <div className="space-y-3">
          <p className="text-navy">
            {whereText(ask.open)}.{' '}
            {done > 0 ? `You have checked ${questionsText(done)}, and ending it keeps ${done === 1 ? 'that one' : 'those'}.` : 'You have not checked a question in it yet.'}
          </p>
          <button type="button" onClick={() => navigate('/sat/run')} className={filled}>
            Continue it
          </button>
          <button type="button" onClick={() => void endIt()} className={plain}>
            {done > 0 ? 'End it and see what I did' : 'End it and start the new one'}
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
