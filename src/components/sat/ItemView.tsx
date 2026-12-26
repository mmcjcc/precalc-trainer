import { Fragment, useId, type ReactNode } from 'react'
import { useLayout } from '@/components/useBreakpoint'
import type { SatItem } from '@/content/sat/types'
import { RichText, ScrollLine } from './RichText'
import { Stimulus } from './Stimulus'

/**
 * One question: what it is about, what it asks, and her answer (`children`). One column on a phone, the passage first; on
 * a wide window the passage is on the left and the rest on the right, each scrolling on its own. A question with nothing
 * beside it stands in one centred column.
 */
export function ItemView({
  item,
  id,
  beside,
  children,
}: {
  item: SatItem
  /** Another one is another question: it starts at its top, with nothing kept of the last (`beside` stays as it is). */
  id?: string
  /** Wide window only: this stands in the left column in place of the passage (the calculator). It scrolls by itself. */
  beside?: ReactNode
  children: (questionId: string) => ReactNode
}) {
  const wide = useLayout() === 'tablet'
  const questionId = useId()
  const ask = (
    <div key={id} className="space-y-4">
      <p id={questionId} className="text-lg leading-relaxed text-ink" data-sat-question="">
        <ScrollLine>
          <RichText rich={item.question} />
        </ScrollLine>
      </p>
      {children(questionId)}
    </div>
  )
  const left = wide && beside !== undefined
  if (item.stimulus.length === 0 && !left) return <div className="mx-auto max-w-[42rem]">{ask}</div>
  if (!wide) {
    return (
      <div className="space-y-4">
        <Stimulus key={`${id} stimulus`} stimulus={item.stimulus} />
        {ask}
      </div>
    )
  }
  const pane = 'relative max-h-[calc(100dvh-11rem)] min-w-0 overflow-y-auto'
  return (
    <div className="grid grid-cols-2 items-start gap-8" data-sat-panes="">
      {left ? (
        <Fragment key="beside">{beside}</Fragment>
      ) : (
        // Focusable, so the arrow keys can scroll a long passage.
        <div key={`${id} stimulus`} className={`${pane} rounded-2xl border border-navy-100 bg-white p-5`} tabIndex={0} role="region" aria-label="What the question is about">
          <Stimulus stimulus={item.stimulus} />
        </div>
      )}
      {/* The pane cuts off what stands over its edge: room on the left for a choice's focus ring, taken from the gap. */}
      <div key={`${id} ask`} className={`${pane} -ml-1.5 pb-2 pl-1.5 pr-1`}>
        {ask}
      </div>
    </div>
  )
}

/** What stands beside a question, in one word for the tab back to it. Undefined when there is nothing. */
export function stimulusWord(item: SatItem): string | undefined {
  const first = item.stimulus.find((s) => s.kind === 'figure') ?? item.stimulus[0]
  if (!first) return undefined
  if (first.kind === 'figure') return first.figure.kind === 'table' ? 'Table' : first.figure.kind === 'geo' || first.figure.kind === 'drawing' ? 'Figure' : 'Graph'
  return first.kind === 'equation' ? 'Equations' : first.kind === 'notes' ? 'Notes' : 'Text'
}
