import { Fragment, type ReactNode } from 'react'
import { Katex } from '@/components/Katex'
import { Tied } from '@/components/MathText'
import { parseRich, tallFractions, type RichPart } from '@/content/sat/rich'
import type { Rich } from '@/content/sat/types'
import { ties } from '@/shared/tie'

/**
 * One line in a box of its own: math wider than the screen scrolls sideways there, and the page does not. Such a box cuts
 * off above and below as well, where fractions and powers stand out of their line: the padding is room for them, and the
 * margin takes it back, so the lines keep their distance.
 */
export function ScrollLine({ children }: { children: ReactNode }) {
  return <span className="-my-2 block overflow-x-auto overflow-y-hidden py-2">{children}</span>
}

const lookOf = (part: RichPart) => (part.kind === 'blank' ? 'blank' : `${part.u ? 'u' : ''}${part.i ? 'i' : ''}`)

/**
 * A line of a SAT question: text with math, underlining, italics and the gap she fills (content/sat/rich.ts). `tall`: a
 * choice, where a fraction is often all there is.
 */
export function RichText({ rich, tall = false }: { rich: Rich; tall?: boolean }) {
  const { parts } = parseRich(rich)
  const tied = ties(parts.map((p) => ({ tex: p.kind === 'math' ? p.tex : null, text: p.kind === 'text' ? p.text : '', look: lookOf(p) })))
  return (
    <>
      {parts.map((part, i) => {
        if (part.kind === 'blank') {
          return (
            <span key={i} className="whitespace-nowrap">
              <span aria-hidden className="mx-0.5 inline-block w-16 border-b-2 border-current">
                &nbsp;
              </span>
              <span className="sr-only">blank</span>
            </span>
          )
        }
        const t = tied[i]!
        let node =
          part.kind === 'math' ? (
            <Tied lead={t.lead} tail={t.tail}>
              <Katex tex={tall ? tallFractions(part.tex) : part.tex} />
            </Tied>
          ) : (
            <Fragment>{t.text}</Fragment>
          )
        if (part.i) node = <em>{node}</em>
        if (part.u) node = <u className="underline-offset-4">{node}</u>
        return <Fragment key={i}>{node}</Fragment>
      })}
    </>
  )
}
