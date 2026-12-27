/**
 * The earn-to-play mini-game (GAME_NAME). A monster she has caught runs and jumps over
 * subject-flavored obstacles (components/dash/DashGame.tsx); finishing a practice set with nothing
 * skipped earns one play that day (store/dash.ts), and the best score sticks for good. Rewards off
 * hides the game everywhere; this page then just says how to turn it on.
 *
 * `#/dash?test=1` is the parent's practice entrance: no rewards, catches or plays needed, and
 * nothing is spent or recorded — for trying the game out, not for playing around the economy.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { monsterCollection, type MonsterEntry } from '@/components/monsters/collection'
import { MonsterArt } from '@/components/monsters/MonsterArt'
import { SPECIES } from '@/components/monsters/species'
import { useFullScreenPage } from '@/components/appChrome'
import { DashGame } from '@/components/dash/DashGame'
import { useSideways } from '@/components/useBreakpoint'
import { GAME_NAME } from '@/names'
import { DASH_DAY_CAP, dashBestOf, dashTokens, dayKey, useEvents, useRewards, useRewardsOn, useStore } from '@/store'

type Screen = { kind: 'menu' } | { kind: 'running'; seed: number } | { kind: 'over'; score: number; recorded: boolean }

function tokenWord(n: number): string {
  return `${n} ${n === 1 ? 'play' : 'plays'}`
}

export default function DashPage() {
  const rewardsOn = useRewardsOn()
  const events = useEvents()
  const view = useRewards()
  const rewards = useStore((s) => s.rewards)
  const noteDashRun = useStore((s) => s.noteDashRun)
  const [search] = useSearchParams()
  const testMode = search.get('test') === '1'
  const [screen, setScreen] = useState<Screen>({ kind: 'menu' })
  const [runner, setRunner] = useState<string | null>(null)
  // While she runs a phone has no tabs that a thumb could hit, and on its side it has room for the picture alone.
  const running = screen.kind === 'running'
  useFullScreenPage(running)
  const bare = useSideways() && running
  // Her thumb is still tapping when a run ends: for a moment the page takes no tap.
  const [resting, setResting] = useState(false)
  useEffect(() => {
    if (!resting) return
    const id = setTimeout(() => setResting(false), 700)
    return () => clearTimeout(id)
  }, [resting])

  const caught = useMemo(() => {
    const collection = monsterCollection(view.cards, SPECIES)
    const out: { entry: MonsterEntry; speciesName: string }[] = []
    for (const s of collection.species) {
      for (const m of s.monsters) if (m.status !== 'unseen') out.push({ entry: m, speciesName: s.species.name })
    }
    out.sort((a, b) => (b.entry.lastAt ?? 0) - (a.entry.lastAt ?? 0))
    return out
  }, [view.cards])

  // Who can run: her catches, or in test mode with none caught, the species themselves as stand-ins.
  const demo = testMode && caught.length === 0
  const runners = useMemo(() => {
    if (!demo) return caught.map(({ entry, speciesName }) => ({ id: entry.id, label: `${speciesName}: ${entry.title}`, species: false }))
    return SPECIES.map((s) => ({ id: s.id, label: s.name, species: true }))
  }, [caught, demo])

  const today = dayKey(Date.now())
  const tokens = dashTokens(events, today)
  const best = dashBestOf(rewards, events)
  const picked = runner ?? runners[0]?.id ?? null

  if (!rewardsOn && !testMode) {
    return (
      <div className="mx-auto max-w-xl px-4 py-6">
        <h1 className="text-xl font-bold text-navy">{GAME_NAME}</h1>
        <p className="mt-2 text-navy-600">The game lives with the rewards. Turn rewards on in Settings to play.</p>
        <Link to="/settings" className="mt-3 inline-block font-semibold text-navy underline">
          Open Settings
        </Link>
      </div>
    )
  }

  const finish = (score: number | null) => {
    // Stopped before her first tap: that was no run, and it costs nothing.
    if (score === null) return setScreen({ kind: 'menu' })
    const recorded = testMode ? false : noteDashRun({ runner: picked ?? 'monster', score })
    setScreen({ kind: 'over', score, recorded })
    setResting(true)
  }

  const play = (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={!testMode && tokens === 0}
        onClick={() => setScreen({ kind: 'running', seed: Date.now() >>> 0 })}
        className="rounded-xl bg-navy px-5 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {screen.kind === 'over' ? 'Play again' : 'Play'}
        {testMode ? '' : ' · 1 play'}
      </button>
      {!testMode && tokens === 0 && (
        <p className="text-sm text-navy-600">
          Finish a practice set (nothing skipped) to earn a play — up to {DASH_DAY_CAP} a day.{' '}
          <Link to="/set" className="font-semibold text-navy underline">
            Start a set
          </Link>
        </p>
      )}
    </div>
  )

  return (
    <div className={`mx-auto max-w-2xl px-4 ${bare ? '' : 'py-6'}`}>
      <div className={bare ? 'sr-only' : 'flex items-baseline justify-between gap-3'}>
        <h1 className="text-xl font-bold text-navy">{GAME_NAME}</h1>
        <p className="text-sm text-navy-600" data-dash-tokens>
          {testMode ? 'practice mode — nothing saved' : `${tokenWord(tokens)} left today${best > 0 ? ` · best ${best}` : ''}`}
        </p>
      </div>

      {runners.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-navy-100 bg-white px-4 py-4">
          <p className="text-navy-600">
            Your runner is a monster you have caught. Practice, catch one red-handed, then come back and take it for a run.
          </p>
          <Link to="/monsters" className="mt-3 inline-block font-semibold text-navy underline">
            See the monsters
          </Link>
        </div>
      ) : screen.kind === 'running' ? (
        <div
          className={
            bare
              ? 'fixed inset-0 z-[31] m-0 grid touch-none place-items-center bg-white pb-[env(safe-area-inset-bottom,0px)] pt-[env(safe-area-inset-top,0px)]'
              : 'mt-4'
          }
        >
          <DashGame runner={picked!} seed={screen.seed} bare={bare} onDone={finish} />
        </div>
      ) : (
        <>
          {resting && <div className="fixed inset-0 z-50 m-0" data-dash-rest />}
          {screen.kind === 'over' && (
            <div className="mt-4 rounded-2xl border border-navy-100 bg-white px-4 py-3" role="status">
              <p className="font-semibold text-navy">
                Run over — score {screen.score}
                {!testMode && screen.score >= best && screen.score > 0 ? ' · new best!' : ''}
              </p>
              {testMode ? (
                <p className="mt-1 text-sm text-navy-600">Practice run — nothing saved.</p>
              ) : (
                !screen.recorded && <p className="mt-1 text-sm text-navy-600">That run was on the house (no plays left today).</p>
              )}
            </div>
          )}
          {screen.kind === 'over' && play}

          <section aria-label="Pick your runner" className="mt-4 rounded-2xl border border-navy-100 bg-white px-4 py-3">
            <h2 className="text-sm font-semibold text-navy">Your runner</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {runners.slice(0, 12).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setRunner(r.id)}
                    aria-pressed={r.id === picked}
                    aria-label={`Run as ${r.label}`}
                    className={`rounded-xl border px-1.5 py-1.5 hover:bg-navy-50 ${r.id === picked ? 'border-2 border-gold bg-gold-100' : 'border-navy-100 bg-white'}`}
                  >
                    {r.species ? <MonsterArt species={r.id} size={44} /> : <MonsterArt id={r.id} size={44} />}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {screen.kind === 'menu' && play}
        </>
      )}
    </div>
  )
}
