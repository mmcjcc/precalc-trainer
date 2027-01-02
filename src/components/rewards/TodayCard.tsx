import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { StreakFlame } from '@/components/juice/Flame'
import { TodayQuests } from '@/components/quests/Quests'
import { useTodayQuests } from '@/components/quests/useQuests'
import { openCards, useRewards, type RewardsView, type StreakView, type WeekDayState } from '@/store'
import { Chevron } from '@/components/today/icons'
import { MonsterStrip } from './MistakeCards'
import { GoalRing } from './Rings'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const DAY_WORDS: Record<WeekDayState, string> = {
  met: 'goal met',
  rest: 'rest day',
  repaired: 'mended by a double goal',
  off: 'not met',
  today: 'today',
  future: 'to come',
}

/** The week's days on the Today card (the primary colour): gold for a day she met her goal. */
const DOT: Record<WeekDayState, string> = {
  met: 'bg-gold text-navy',
  repaired: 'bg-gold/60 text-navy',
  rest: 'border-2 border-white/45 text-white',
  off: 'bg-white/15',
  today: 'border-2 border-gold',
  future: 'border border-dashed border-white/40',
}

/** Monday to Sunday across the Today card: a filled dot for each day she met her goal, a "z" for a rest day. */
export function WeekDots({ week }: { week: StreakView['week'] }) {
  return (
    <ol aria-label="This week" className="flex w-full justify-between">
      {week.map((d, i) => (
        <li key={d.day} className="flex flex-col items-center gap-0.5" data-day-state={d.state}>
          <span aria-hidden className="text-[10px] font-semibold text-white/85">
            {WEEKDAYS[i]!.slice(0, 1)}
          </span>
          <span aria-hidden className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${DOT[d.state]}`}>
            {d.state === 'met' || d.state === 'repaired' ? '✓' : d.state === 'rest' ? 'z' : ''}
          </span>
          <span className="sr-only">
            {WEEKDAYS[i]}: {DAY_WORDS[d.state]}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** "5-day streak · 5 of 7 this week", or how to start one. Never a warning. */
export function streakLine(streak: StreakView): string {
  const run = streak.days > 0 ? `${streak.days}-day streak` : 'Meet today’s goal to start a streak'
  // The count stays on one line on a phone.
  return `${run} · ${streak.weekMet}\u00a0of\u00a07 this week`
}

/** Today's XP the last time the Today card was on screen (this session): the ring sweeps on from there. */
let lastSeen: { day: string; xp: number } | null = null

/** Where the goal ring starts its sweep: today's XP when a Today card was last on screen, if there is more now. */
function useRingFrom(today: RewardsView['today']): number | undefined {
  const [from] = useState(() => (lastSeen && lastSeen.day === today.day && lastSeen.xp < today.xp ? lastSeen.xp : undefined))
  useEffect(() => {
    lastSeen = { day: today.day, xp: today.xp }
  }, [today.day, today.xp])
  return from
}

function goalWords({ today, streak }: RewardsView): string {
  const left = Math.max(0, today.target - today.xp)
  return streak.repairToday
    ? `${left} XP more for a double goal today: it keeps your streak going.`
    : today.met
      ? 'Today’s goal is met. Anything more is a bonus.'
      : `${left} XP to today’s goal.`
}

/**
 * Home with rewards on: today's goal, the streak and the week on one card in the primary colour, around what the page
 * puts on it (`top`: the class she practises; `children`: "Start a set"). One card, one main action: it is what she
 * sees when the app opens, on a phone and at the top of the tablet layout's left column. `restDays`: the line about
 * rest days saved, where there is room for it (not on a phone).
 */
export function TodayHero({ top, children, restDays = false }: { top?: ReactNode; children?: ReactNode; restDays?: boolean }) {
  const view = useRewards()
  const titleId = useId()
  const { today, streak } = view
  const from = useRingFrom(today)
  return (
    <section aria-labelledby={titleId} data-rewards-today="" data-home-hero="" className="home-hero space-y-4">
      {top}
      <div className="flex items-center gap-4">
        <GoalRing xp={today.xp} target={today.target} from={from} onDark />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 id={titleId} className="text-xl font-bold text-white">
            Today
          </h2>
          <p className="text-sm text-white/90">{goalWords(view)}</p>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-white" data-streak-line="">
            <StreakFlame days={streak.days} lit={today.met} day={today.day} />
            {streakLine(streak)}
          </p>
          {restDays && streak.days > 0 && streak.restDays > 0 && (
            <p className="text-xs text-white/85" data-rest-days="">
              {streak.restDays} rest {streak.restDays === 1 ? 'day' : 'days'} saved: a day off uses one by itself.
            </p>
          )}
        </div>
      </div>
      <WeekDots week={streak.week} />
      {children}
    </section>
  )
}

/**
 * Under the Today card, in both layouts: the day's quests on a card of their own, then her open mistakes as a row of
 * monsters (each opens a problem of its type) with the way to the Monsters page. Short on purpose.
 */
export function TodayTasks() {
  const view = useRewards()
  const open = openCards(view.cards)
  const quests = useTodayQuests()
  const titleId = useId()
  return (
    <section aria-label="Quests and mistakes" data-rewards-tasks="" className="space-y-4">
      {quests.today.quests.length > 0 && (
        <div className="rounded-3xl bg-gold-100 p-4">
          <TodayQuests today={quests.today} chests={quests.chests} />
        </div>
      )}
      <section aria-labelledby={titleId} className="space-y-2 rounded-3xl bg-coral-100 p-4" data-home-mistakes="">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-semibold text-navy">
            Mistakes to squash
          </h2>
          <Link to="/monsters" className="-my-2 inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-navy">
            All monsters <Chevron />
          </Link>
        </div>
        {open.length > 0 ? (
          <MonsterStrip cards={open} label="Mistakes to squash" />
        ) : (
          <p className="text-sm text-navy/80">
            {view.cards.length > 0
              ? 'Every mistake you caught is squashed. A new one lands here the moment the checker names it.'
              : 'When the checker names a mistake, you catch its monster and it lands here. Three clean problems of that type squash it.'}
          </p>
        )}
      </section>
    </section>
  )
}
