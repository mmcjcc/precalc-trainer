import { useCallback, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { A2HSCard } from '@/components/A2HSCard'
import { BottomSheet } from '@/components/BottomSheet'
import { canPlaySounds, playCue, soundsOn } from '@/components/juice/sounds'
import { canVibrate } from '@/components/rewards/haptics'
import { CardColumns } from '@/components/CardColumns'
import { isIosSafari, isStandalone, useLayout } from '@/components/useBreakpoint'
import { useCoarsePointer } from '@/components/useMathKeypad'
import { STORE } from '@/edition'
import { clearActiveSet } from '@/session/activeSet'
import { clearRun } from '@/session/sat/run'
import { CALC_LABEL, type CalcId } from '@/shared/types'
import {
  DAILY_GOALS,
  DEFAULT_THEME,
  EARNED_THEMES,
  THEMES,
  dailyGoalOf,
  ownedThemes,
  rewardsOn,
  useEvents,
  useSettings,
  useStore,
  vibrateOn,
  type DailyGoal,
} from '@/store'
import { useTutorStatus } from '@/tutor/useTutorStatus'

const CALC_IDS = Object.keys(CALC_LABEL) as CalcId[]

/** About how many problems each daily goal takes. */
// A clean problem pays 40 to 70 XP (a line +10, finishing +20, no hints +10), one with slips less.
const GOAL_WORDS: Record<DailyGoal, string> = { 30: 'about 1 problem', 60: '1 or 2 problems', 100: '2 or 3 problems' }

function Switch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p id={`${id}-label`} className="font-semibold text-navy">
          {label}
        </p>
        <p id={`${id}-desc`} className="mt-0.5 text-sm text-navy/80">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
        onClick={() => onChange(!checked)}
        className={`min-h-11 min-w-20 shrink-0 rounded-full px-3 text-sm font-semibold ${
          checked ? 'bg-navy text-white hover:bg-navy-600' : 'border-2 border-navy-100 bg-white text-navy hover:bg-navy-50'
        }`}
      >
        {checked ? (
          <>
            <span aria-hidden>✓ </span>On
          </>
        ) : (
          'Off'
        )}
      </button>
    </div>
  )
}

/**
 * "Colour theme" (rewards on): navy, always hers, and every theme a daily chest gave her (components/quests). Picking
 * one changes the app's primary colour at once (components/quests/theme.ts). The swatches are decorative: each option
 * is named.
 */
function ThemePicker() {
  const events = useEvents()
  const chosen = useStore((s) => s.settings.theme ?? DEFAULT_THEME)
  const setSettings = useStore((s) => s.setSettings)
  const name = useId()
  const owned = useMemo(() => ownedThemes(events), [events])
  const options = [DEFAULT_THEME, ...owned]
  // A theme she picked and no longer owns (a reset, a replaced backup) shows as navy, which is what applies.
  const current = options.includes(chosen) ? chosen : DEFAULT_THEME
  const left = EARNED_THEMES.length - owned.length
  return (
    <fieldset className="py-3" data-theme-picker="">
      <legend className="font-semibold text-navy">Color theme</legend>
      <p className="mt-0.5 text-sm text-navy/80">
        {left > 0
          ? `Navy is always yours. A daily chest gives a new color now and then (${left} more to find).`
          : 'You have found every color. Navy is always here too.'}
      </p>
      <div className="mt-2 grid max-w-md grid-cols-2 gap-1 sm:max-w-xl sm:grid-cols-4">
        {options.map((id) => {
          const checked = current === id
          const theme = THEMES[id]
          return (
            <label
              key={id}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold text-navy has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold ${
                checked ? 'border-navy bg-navy-50' : 'border-navy-100 bg-white hover:bg-navy-50'
              }`}
              data-theme-option={id}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={checked}
                onChange={() => setSettings({ theme: id })}
                className="sr-only"
              />
              <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-white shadow-[0_0_0_1px_var(--color-navy-100)]" style={{ background: theme.tokens.navy }} />
              {theme.name}
              {checked && <span aria-hidden> ✓</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Set by the container (docker/20-config.sh) when the site runs behind Container Apps sign-in. */
function configuredSignOutUrl(): string {
  const url = typeof window === 'undefined' ? '' : (window.__PRECALC_CONFIG__?.signOutUrl ?? '')
  // Same-site paths only: a browser reads both //host and /\host as another origin.
  return /^\/(?![/\\])[^\\]*$/.test(url) ? url : ''
}

export function SettingsPage() {
  // A comfortable width: one column on a phone, the sections in two in the tablet layout.
  const tablet = useLayout() === 'tablet'
  const signOutUrl = configuredSignOutUrl()
  const settings = useSettings()
  const setSettings = useStore((s) => s.setSettings)
  const resetProgress = useStore((s) => s.resetProgress)
  const toast = useStore((s) => s.toast)
  const storageOk = useStore((s) => s.storageOk)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const closeConfirm = useCallback(() => setConfirmOpen(false), [])
  const calcName = useId()
  const showA2HS = isIosSafari() && !isStandalone()
  const tutor = useTutorStatus()
  // The math keypad only exists where the pointer is a finger, so only a touch screen offers the switch.
  const touch = useCoarsePointer()
  const goalName = useId()
  const rewards = rewardsOn(settings)
  const goal = dailyGoalOf(settings)

  function confirmReset() {
    if (useStore.getState().outdated) {
      setConfirmOpen(false)
      toast('Nothing was reset.', { tone: 'bad', detail: 'A newer version of the app saved your progress. Reload this page first, then reset.' })
      return
    }
    resetProgress()
    // A set in progress names attempts that are gone now: a fresh start has no set to resume.
    clearActiveSet()
    clearRun()
    setConfirmOpen(false)
    toast('Progress reset.', { tone: 'info', detail: 'Fresh start — every mastery bar is back to “not started”.' })
  }

  return (
    <div className={`mx-auto space-y-6 ${tablet ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <header>
        <h1 className="text-3xl font-semibold text-navy">Settings</h1>
      </header>

      {/* One column on a phone; in the tablet layout two, read top to bottom (components/CardColumns.tsx). */}
      <CardColumns flow="columns">
        <section aria-labelledby="settings-calc" className="rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="settings-calc" className="font-semibold text-navy">
            Calculator
          </h2>
          <p className="mt-0.5 text-sm text-navy/80">Where a problem shows calculator steps, they use the keys of this model.</p>
          <fieldset className="mt-3">
            <legend className="sr-only">Calculator model</legend>
            <div className="inline-flex flex-wrap rounded-xl border border-navy-100 bg-white p-0.5">
              {CALC_IDS.map((id) => {
                const checked = settings.calculator === id
                return (
                  <label
                    key={id}
                    className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold ${
                      checked ? 'bg-navy text-white' : 'text-navy hover:bg-navy-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={calcName}
                      value={id}
                      checked={checked}
                      onChange={() => setSettings({ calculator: id })}
                      className="sr-only"
                    />
                    {checked && <span aria-hidden>✓</span>}
                    {CALC_LABEL[id]}
                  </label>
                )
              })}
            </div>
          </fieldset>
        </section>

        <section aria-labelledby="settings-practice" className="rounded-2xl border border-navy-100 bg-white px-4 py-2">
          <h2 id="settings-practice" className="pt-2 font-semibold text-navy">
            Practice
          </h2>
          <div className="divide-y divide-navy-100">
            <Switch
              label="Ask which property after each step"
              description="After a step is accepted, pick the property that justified it. Skipping is always fine and never counts against you."
              checked={settings.askProperty === 'always'}
              onChange={(on) => setSettings({ askProperty: on ? 'always' : 'off' })}
            />
            <Switch
              label="Test mode"
              description="Adds a timer you can pause to problems you start. Timed problems are kept out of your mastery bars, and nothing ever locks or submits on its own."
              checked={settings.testMode}
              onChange={(on) => setSettings({ testMode: on })}
            />
            {touch && (
              <Switch
                label="Math keypad"
                description="Math answers open a keypad with the numbers, x, + − × ÷, powers and the symbols each problem uses, instead of the phone's keyboard. Its abc key brings the keyboard back for words like “no solution”. Off: the keyboard and the symbol strip."
                checked={settings.mathKeypad !== false}
                onChange={(on) => setSettings({ mathKeypad: on })}
              />
            )}
            {/* Only where the browser can make sounds (Web Audio); a switch that did nothing would only confuse. */}
            {canPlaySounds() && (
              <Switch
                label="Sounds"
                description="A chime when a line or a part is right (it climbs while you get them in a row), a soft note for a slip, and a little tune when you finish."
                checked={soundsOn(settings)}
                onChange={(on) => {
                  setSettings({ sounds: on })
                  // A taste of it, and the tap lets the browser start the sound.
                  if (on) playCue('right', { step: 2 })
                }}
              />
            )}
          </div>
        </section>

        <section aria-labelledby="settings-rewards" className="rounded-2xl border border-navy-100 bg-white px-4 py-2">
          <h2 id="settings-rewards" className="pt-2 font-semibold text-navy">
            Rewards
          </h2>
          <div className="divide-y divide-navy-100">
            <Switch
              label="Rewards (XP, daily goal, streak)"
              description="XP for every line and problem, a daily goal, a streak that a day off now and then does not break, and a collection of the mistakes you catch and squash. Off: none of it shows anywhere."
              checked={rewards}
              onChange={(on) => setSettings({ rewards: on })}
            />
            {rewards && (
              <fieldset className="py-3">
                <legend className="font-semibold text-navy">Daily goal</legend>
                <p className="mt-0.5 text-sm text-navy/80">A new goal counts from today; the days before keep the goal they had.</p>
                <div className="mt-2 grid max-w-md grid-cols-3 gap-0.5 rounded-xl border border-navy-100 bg-white p-0.5">
                  {DAILY_GOALS.map((g) => {
                    const checked = goal === g
                    return (
                      <label
                        key={g}
                        className={`flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1 text-center text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold ${
                          checked ? 'bg-navy text-white' : 'text-navy hover:bg-navy-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={goalName}
                          value={g}
                          checked={checked}
                          onChange={() => setSettings({ dailyGoal: g })}
                          className="sr-only"
                        />
                        <span className="font-semibold">
                          {checked && <span aria-hidden>✓ </span>}
                          {g} XP
                        </span>
                        <span className={`text-xs ${checked ? 'text-white/85' : 'text-navy/80'}`}>{GOAL_WORDS[g]}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}
            {rewards && <ThemePicker />}
            {rewards && touch && canVibrate() && (
              <Switch
                label="Vibrate"
                description="A light tick when a line or a part is right, and when you meet your goal."
                checked={vibrateOn(settings)}
                onChange={(on) => setSettings({ vibrate: on })}
              />
            )}
          </div>
        </section>

        <section aria-labelledby="settings-device" className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="settings-device" className="font-semibold text-navy">
            Your progress lives on this device
          </h2>
          <p className="text-sm text-navy/80">
            Mastery, error patterns and your streak are saved on this device only: the app does not send them anywhere. Using
            a phone and a computer? Export a backup on one and import it on the other from the{' '}
            <Link to="/progress" className="font-semibold text-navy underline">
              Progress page
            </Link>
            .
          </p>
          {!STORE && (
            <p className="text-sm text-navy/80">
              What you ask the tutor is different: it is sent and saved, and a parent can read it. The page about this app
              says exactly what.
            </p>
          )}
          <p>
            <Link to="/about" className="inline-flex min-h-11 items-center font-semibold text-navy underline">
              About this app
            </Link>
          </p>
          {!storageOk && (
            <p role="alert" className="text-sm font-semibold text-bad">
              <span aria-hidden>✗ </span>
              This browser is blocking saves right now, so progress disappears when you close it. Export a backup before you
              go.
            </p>
          )}
          {showA2HS && <A2HSCard force />}
        </section>

        {signOutUrl && (
          <section aria-labelledby="settings-account" className="rounded-2xl border border-navy-100 bg-white p-4">
            <h2 id="settings-account" className="font-semibold text-navy">
              Signed in
            </h2>
            <p className="mt-0.5 text-sm text-navy/80">
              Signing out keeps your progress on this device. On a shared computer, sign out of Google too, or the next
              person to open the site gets in as you.
            </p>
            <a
              href={signOutUrl}
              className="mt-3 inline-flex min-h-11 items-center rounded-xl border-2 border-navy-100 bg-white px-4 text-sm font-semibold text-navy hover:bg-navy-50"
            >
              Sign out
            </a>
          </section>
        )}

        {tutor.status?.isParent && (
          <section aria-labelledby="settings-tutor" className="rounded-2xl border border-navy-100 bg-white p-4">
            <h2 id="settings-tutor" className="font-semibold text-navy">
              Tutor
            </h2>
            <p className="mt-0.5 text-sm text-navy/80">The questions students asked, and any answers they flagged for you to look over.</p>
            <Link to="/tutor-log" className="mt-3 inline-flex min-h-11 items-center font-semibold text-navy underline">
              Tutor log
            </Link>
          </section>
        )}

        <section aria-labelledby="settings-reset" className="rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id="settings-reset" className="font-semibold text-navy">
            Reset progress
          </h2>
          <p className="mt-0.5 text-sm text-navy/80">
            Clears mastery, error patterns, streak, drill scores{rewards ? ', XP and the mistake collection' : ''} and any
            unfinished problem on this device. Your settings stay.
          </p>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            aria-haspopup="dialog"
            className="mt-3 min-h-11 rounded-xl border-2 border-bad bg-white px-4 text-sm font-semibold text-bad hover:bg-navy-50"
          >
            Reset progress…
          </button>
        </section>
      </CardColumns>

      <BottomSheet open={confirmOpen} onClose={closeConfirm} title="Reset all progress?">
        <p className="text-navy">
          This wipes every mastery bar, error pattern, streak and drill score on this device. It can&apos;t be undone — if
          you might want them back, export a backup from Progress first.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={confirmReset}
            className="min-h-11 rounded-xl bg-bad px-4 font-semibold text-white hover:opacity-90"
          >
            Yes, reset everything
          </button>
          <button
            type="button"
            onClick={closeConfirm}
            className="min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50"
          >
            Keep my progress
          </button>
        </div>
      </BottomSheet>
    </div>
  )
}

export default SettingsPage
