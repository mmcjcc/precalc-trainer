import type { ReactNode } from 'react'
import { Katex } from '@/components/Katex'
import { mathPieces, mathWords, soleTex } from '@/shared/mathText'
import { keepUnits, ties } from '@/shared/tie'

/** A formula with the marks that stay on its line (shared/tie.ts). */
export function Tied({ lead, tail, children }: { lead: string; tail: string; children: ReactNode }) {
  if (!lead && !tail) return <>{children}</>
  return (
    <span className="whitespace-nowrap">
      {lead}
      {children}
      {tail}
    </span>
  )
}

/** A math string: words, with every formula between dollar signs drawn by KaTeX. */
export function MathText({ text }: { text: string }) {
  const pieces = mathPieces(text)
  const tied = ties(pieces.map((p) => (p.tex ? { tex: p.text, text: '' } : { tex: null, text: p.text })))
  return (
    <>
      {pieces.map((p, i) => {
        const t = tied[i]!
        if (!p.tex) return t.text ? <span key={i}>{keepUnits(t.text)}</span> : null
        return (
          <Tied key={i} lead={t.lead} tail={t.tail}>
            <Katex tex={p.text} />
          </Tied>
        )
      })}
    </>
  )
}

/** A given equation, expression or reaction on a line of its own; a long one scrolls sideways on a phone. */
export function DisplayLine({ text }: { text: string }) {
  const tex = soleTex(text)
  return (
    <div className="overflow-x-auto py-1 text-center text-navy" data-parts-display="">
      {tex !== null ? <Katex tex={tex} display ariaLabel={mathWords(text)} /> : <MathText text={text} />}
    </div>
  )
}

/** Worked lines, one per row. `asWritten`: the title is a label of the problem (f(−1), cos θ), which capitals would change. */
export function MathLines({ lines, title, asWritten = false }: { lines: readonly string[]; title: string; asWritten?: boolean }) {
  if (lines.length === 0) return null
  return (
    <section className="rounded-2xl border border-navy-100 bg-navy-50 p-3 text-navy" aria-label={title}>
      <p className={`font-semibold text-navy/80 ${asWritten ? 'text-sm' : 'text-xs uppercase tracking-wide'}`}>{title}</p>
      <ol className="mt-1 list-decimal space-y-1 overflow-x-auto pl-5 text-sm">
        {lines.map((line, i) => (
          <li key={i} data-worked-line="">
            <MathText text={line} />
          </li>
        ))}
      </ol>
    </section>
  )
}
