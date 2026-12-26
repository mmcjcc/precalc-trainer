import { useMemo } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { CountUp } from '@/components/juice/CountUp'
import { cueLength } from '@/components/juice/sounds'
import { SquashMoment } from '@/components/monsters/SquashMoment'
import { QuestNewsBlock } from '@/components/quests/Quests'
import { useQuestNews, type QuestNews } from '@/components/quests/useQuests'
import { DoneLink } from '@/components/set/Leave'
import { finishInfo, skillRing, useEvents, useRewards, useStore, type FinishInfo, type SkillRingInfo, type TodayView } from '@/store'
import { GoalRing, SkillRing } from './Rings'
import { RING_WORD, awardLines } from './words'

export interface FinishData {
  /** The finished attempt. */
  attemptId: string
  info: FinishInfo
  /** The problem type's ring before this problem and after it. */
  before: SkillRingInfo
  after: SkillRingInfo
  today: TodayView
  /** What it did to today's quests (components/quests), and the chests she can open now. */
  quests: QuestNews | null
}

/** What a finished attempt earned, today's goal, and its type's ring before and after (null without an attempt). */
export function useFinish(attemptId: string | undefined, skill: string): FinishData | null {
  const view = useRewards()
  const events = useEvents()
  const rewards = useStore((s) => s.rewards)
  const quests = useQuestNews(attemptId ? [attemptId] : null)
  return useMemo(() => {
    if (!attemptId) return null
    const info = finishInfo(view, events, rewards, attemptId)
    const after = skillRing(events, skill)
    const before = skillRing(
      events.filter((e) => !(e.t === 'problem_done' && e.attemptId === attemptId)),
      skill,
    )
    return { attemptId, info, before, after, today: view.today, quests }
  }, [attemptId, skill, view, events, rewards, quests])
}

/** The moments worth a cheer, besides the XP lines that already say a mistake was squashed or a type mastered. */
function cheers(info: FinishInfo): string[] {
  const out: string[] = []
  if (info.comeback) out.push('Welcome back!')
  if (info.repaired) out.push('Double goal: your streak keeps going')
  else if (info.goalMet) out.push('Today’s goal is met!')
  return out
}

/** Today's XP before this problem: where the goal ring sweeps from. */
export function xpBefore(data: FinishData): number {
  const today = data.info.awards.filter((a) => a.day === data.today.day).reduce((s, a) => s + a.xp, 0)
  return Math.max(0, data.today.xp - today)
}

/** The line under the goal ring: what is left to the goal (or the double goal), or that it is met. */
export function goalCaption(today: TodayView): string {
  const left = Math.max(0, today.target - today.xp)
  if (today.target > today.goal && left > 0) return `${left} XP to a double goal`
  return today.xp >= today.target ? 'Today’s goal: met' : `${left} XP to today’s goal`
}

/** The quest cue waits for the finish's arpeggio and the pop or sparkle after it (components/juice/cues.ts). */
const QUEST_CUE_DELAY = cueLength('finish') + 0.35

/**
 * A finished problem's rewards: the XP and the lines that earned it, the monsters it squashed (components/monsters:
 * a splat, the card turning gold), the cheers (goal met, a comeback; a squashed mistake and a new mastery are lines of
 * their own), the daily quests it moved and the chest (components/quests; inside a set the chest waits for the set's
 * results), today's goal ring, and the ring of the problem type that moved. The phone's finish sheet shows it under a
 * big check; a wide screen shows it in the completion card.
 */
export function FinishRewards({
  data,
  templateTitle,
  size = 'card',
  inSet = false,
}: {
  data: FinishData
  templateTitle: string
  size?: 'sheet' | 'card'
  /** A problem of a running set: its chest waits for the set's results. */
  inSet?: boolean
}) {
  const lines = awardLines(data.info.awards, templateTitle)
  const cheer = cheers(data.info)
  const ringSize = size === 'sheet' ? 88 : 72
  const moved = data.before.level !== data.after.level
  return (
    <div className="space-y-3" data-finish-rewards="">
      {size === 'card' && (
        <p className="text-2xl font-bold text-navy">
          <CountUp value={data.info.total} prefix="+" suffix=" XP" />
        </p>
      )}
      {lines.length > 0 && (
        <ul aria-label="XP earned" className="divide-y divide-navy-100 rounded-xl border border-navy-100 bg-white px-3">
          {lines.map((line) => {
            const big = line.key.startsWith('squash') || line.key === 'mastered'
            return (
              <li key={line.key} className={`flex items-baseline justify-between gap-3 py-2 text-sm ${big ? 'font-semibold text-navy' : 'text-navy'}`}>
                <span>
                  {big && <span aria-hidden className="text-gold-text">★ </span>}
                  {line.label}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  +{line.xp}
                  {line.half && <span className="sr-only"> (half)</span>}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {data.info.half && (
        <p className="text-xs text-navy/80">
          Half XP: you have mastered this type. It pays in full again when it is due for review, two weeks after your last
          problem of it.
        </p>
      )}
      {data.info.picked && (
        <p className="text-xs text-navy/80" data-picked-note="">
          Picked lines count less, and a problem with a picked line does not move the ring. Type every line to move it.
        </p>
      )}
      {data.info.own && (
        <p className="text-xs text-navy/80" data-own-note="">
          Your own problem counts for XP and today’s goal. It does not move the ring or squash a monster: I can’t tell how
          hard it is.
        </p>
      )}
      <SquashMoment patterns={data.info.squashed} />
      {cheer.length > 0 && (
        <ul aria-label="Cheers" className="space-y-2">
          {cheer.map((c) => (
            <li key={c} className="rounded-xl bg-gold-100 px-3 py-2 font-semibold text-navy">
              <span aria-hidden className="text-gold-text">★ </span>
              {c}
            </li>
          ))}
        </ul>
      )}
      {data.quests && (
        <QuestNewsBlock
          moves={data.quests.moves}
          today={data.quests.today}
          chests={data.quests.chests}
          momentKey={`attempt:${data.attemptId}`}
          cueDelay={QUEST_CUE_DELAY}
          chestHere={!inSet}
        />
      )}
      <div className="flex flex-wrap items-start justify-center gap-6">
        <div className="flex max-w-36 flex-col items-center gap-1 text-center">
          <GoalRing xp={data.today.xp} target={data.today.target} size={ringSize} from={xpBefore(data)} />
          <p className="text-xs text-navy/80">{goalCaption(data.today)}</p>
        </div>
        <div className="flex max-w-36 flex-col items-center gap-1 text-center">
          <SkillRing ring={data.after} from={data.before} title={templateTitle} size={ringSize} />
          <p className="text-xs text-navy/80">
            <span className="font-semibold text-navy">{templateTitle}</span>
            <br />
            {moved ? `${RING_WORD[data.before.level]} → ${RING_WORD[data.after.level]}` : RING_WORD[data.after.level]}
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * The finish sheet that takes the completion card's place on a phone: a big check, the XP and its lines, the goal
 * ring and the type's ring, one big Next button and "Done for today" under it. Closing it leaves a small card behind.
 */
export function FinishSheet({
  open,
  onClose,
  title,
  data,
  templateTitle,
  nextLabel,
  onNext,
  inSet = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  data: FinishData
  templateTitle: string
  nextLabel: string
  onNext: () => void
  /** A problem of a running set: its chest waits for the set's results. */
  inSet?: boolean
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div data-completion-card="" data-finish-sheet="" className="space-y-4">
        <div className="flex flex-col items-center text-center">
          <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-ok text-4xl font-bold text-white">
            ✓
          </span>
          <p className="mt-2 text-4xl font-bold text-navy">
            <CountUp value={data.info.total} prefix="+" suffix=" XP" />
          </p>
        </div>
        <FinishRewards data={data} templateTitle={templateTitle} size="sheet" inSet={inSet} />
        {/* The ways on stay in view while the rewards scroll: on many phones the sheet holds more than fits. (Not on a phone
            on its side: there they would take half of the sheet.) Their own padding replaces the sheet's at its bottom, and they
            stick to its edge: `bottom` counts from inside that padding. */}
        <div
          data-finish-actions=""
          className="relative z-10 -mx-4 -mb-[max(1rem,env(safe-area-inset-bottom))] space-y-2 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] [@media(min-height:560px)]:sticky [@media(min-height:560px)]:-bottom-[max(1rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:-top-4 before:h-4 before:bg-linear-to-t before:from-white before:to-transparent"
        >
          <button
            type="button"
            onClick={onNext}
            className="btn-chunky min-h-14 w-full rounded-2xl bg-navy px-4 text-lg font-semibold text-white hover:bg-navy-600"
          >
            {nextLabel}
          </button>
          <DoneLink to="/" offered={!inSet} className="flex min-h-11 items-center justify-center font-semibold text-navy underline">
            Done for today
          </DoneLink>
        </div>
      </div>
    </BottomSheet>
  )
}
