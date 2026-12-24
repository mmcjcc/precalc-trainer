import { Katex } from '@/components/Katex'
import { mathPieces, mathWords, soleTex } from '@/shared/mathText'

/** A math string: words, with every formula between dollar signs drawn by KaTeX. */
export function MathText({ text }: { text: string }) {
  return (
    <>
      {mathPieces(text).map((p, i) => (p.tex ? <Katex key={i} tex={p.text} /> : <span key={i}>{p.text}</span>))}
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

/** Worked lines, one per row. */
export function MathLines({ lines, title }: { lines: readonly string[]; title: string }) {
  if (lines.length === 0) return null
  return (
    <section className="rounded-2xl border border-navy-100 bg-navy-50 p-3 text-navy" aria-label={title}>
      <p className="text-xs font-semibold uppercase tracking-wide text-navy/60">{title}</p>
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
