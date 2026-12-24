import { useId, type ReactNode } from 'react'
import { useLayout } from '@/components/useBreakpoint'
import type { SatItem } from '@/content/sat/types'
import { RichText, ScrollLine } from './RichText'
import { Stimulus } from './Stimulus'

/**
 * One question: what it is about, what it asks, and her answer (`children`). One column on a phone, the passage first; on
 * a wide window the passage is on the left and the rest on the right, each scrolling on its own. A question with nothing
 * beside it stands in one centred column.
 */
export function ItemView({ item, children }: { item: SatItem; children: (questionId: string) => ReactNode }) {
  const wide = useLayout() === 'tablet'
  const questionId = useId()
  const ask = (
    <div className="space-y-4">
      <p id={questionId} className="text-lg leading-relaxed text-ink" data-sat-question="">
        <ScrollLine>
          <RichText rich={item.question} />
        </ScrollLine>
      </p>
      {children(questionId)}
    </div>
  )
  if (item.stimulus.length === 0) return <div className="mx-auto max-w-[42rem]">{ask}</div>
  if (!wide) {
    return (
      <div className="space-y-4">
        <Stimulus stimulus={item.stimulus} />
        {ask}
      </div>
    )
  }
  const pane = 'max-h-[calc(100dvh-11rem)] min-w-0 overflow-y-auto'
  return (
    <div className="grid grid-cols-2 items-start gap-8" data-sat-panes="">
      {/* Focusable, so the arrow keys can scroll a long passage. */}
      <div className={`${pane} rounded-2xl border border-navy-100 bg-white p-5`} tabIndex={0} role="region" aria-label="What the question is about">
        <Stimulus stimulus={item.stimulus} />
      </div>
      <div className={`${pane} pb-2 pr-1`}>{ask}</div>
    </div>
  )
}
