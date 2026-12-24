import { PartsFigureView } from '@/components/figures/PartsFigureView'
import { MathText } from '@/components/MathText'
import { pretty } from '@/content/parts/format'
import { entryText } from '@/content/parts/grade'
import type { Part, PartChoice, PartEntries } from '@/content/parts/types'
import { entryWords } from '@/problem/parts'
import { boxKey, fractionView, readIds, type PartOf } from './entries'
import { BoxLead, MatrixFrame, PowerFraction } from './PartInput'

/** One entry on a finished part, small and settled: a choice with its picture, or a plain line. */
function Chosen({ choice, number }: { choice: PartChoice; number?: number }) {
  return (
    <div className="flex items-start gap-2 text-navy">
      {number !== undefined && <span className="font-semibold">{number}.</span>}
      <div className="min-w-0 font-semibold">
        {choice.text && <MathText text={choice.text} />}
        {choice.figure && (
          <div className="mt-1 max-w-56">
            <PartsFigureView figure={choice.figure} small />
          </div>
        )}
      </div>
    </div>
  )
}

function BoxesShown({ part, entries }: { part: PartOf<'boxes'>; entries: PartEntries }) {
  const value = (id: string) => pretty((entries[boxKey(part.id, id)] ?? '').trim())
  if (part.layout === 'matrix') {
    return (
      <MatrixFrame columns={part.matrix?.[1] ?? part.boxes.length}>
        {part.boxes.map((b) => (
          <span key={b.id} className="px-2 py-1 text-center font-mono font-semibold text-navy">
            <span className="sr-only">{b.label}: </span>
            {value(b.id)}
          </span>
        ))}
      </MatrixFrame>
    )
  }
  return (
    <div className={`flex flex-wrap items-center gap-y-2 text-navy ${part.layout === 'inline' ? 'gap-x-1.5' : 'gap-x-5'}`}>
      {part.boxes.map((b, i) => (
        <span key={b.id} className="inline-flex items-center gap-1.5">
          <span className="sr-only">{b.label}: </span>
          <BoxLead part={part} index={i} />
          <span className="font-mono font-semibold">{value(b.id)}</span>
          {b.after && <MathText text={b.after} />}
        </span>
      ))}
    </div>
  )
}

/** Her answer on a part she has finished. Drawn for the kinds that are more than one line of text. */
export function PartShown({ part, entries }: { part: Part; entries: PartEntries }) {
  return <div data-part-entry={part.id}>{shownFor(part, entries)}</div>
}

function shownFor(part: Part, entries: PartEntries) {
  switch (part.kind) {
    case 'choice': {
      const choice = part.choices.find((c) => c.id === entries[part.id])
      return choice ? <Chosen choice={choice} /> : null
    }
    case 'multi':
      return (
        <div className="space-y-1">
          {readIds(entries[part.id]).map((id) => {
            const choice = part.choices.find((c) => c.id === id)
            return choice ? <Chosen key={id} choice={choice} /> : null
          })}
        </div>
      )
    case 'order':
      return (
        <div className="space-y-1">
          {readIds(entries[part.id]).map((id, i) => {
            const item = part.items.find((c) => c.id === id)
            return item ? <Chosen key={id} choice={item} number={i + 1} /> : null
          })}
        </div>
      )
    case 'boxes':
      return <BoxesShown part={part} entries={entries} />
    case 'fraction':
      return <PowerFraction symbol={part.symbol} view={fractionView(part, entries)} fraction={!part.topOnly} />
    default:
      return <p className="overflow-x-auto font-mono text-sm font-semibold text-navy">{entryWords(part, entryText(part, entries))}</p>
  }
}
