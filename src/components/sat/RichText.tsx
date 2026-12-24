import { Fragment } from 'react'
import { Katex } from '@/components/Katex'
import { parseRich } from '@/content/sat/rich'
import type { Rich } from '@/content/sat/types'

/** A line of a SAT question: text with math, underlining, italics and the gap she fills (content/sat/rich.ts). */
export function RichText({ rich }: { rich: Rich }) {
  return (
    <>
      {parseRich(rich).parts.map((part, i) => {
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
        let node = part.kind === 'math' ? <Katex tex={part.tex} /> : <Fragment>{part.text}</Fragment>
        if (part.i) node = <em>{node}</em>
        if (part.u) node = <u className="underline-offset-4">{node}</u>
        return <Fragment key={i}>{node}</Fragment>
      })}
    </>
  )
}
