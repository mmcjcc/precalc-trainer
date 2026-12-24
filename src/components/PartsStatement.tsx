import type { PartsAnswer, PartsFigure } from '@/content/parts/types'
import { PartsFigureView } from './figures/PartsFigureView'
import { DisplayLine, MathText } from './MathText'

/** The problem's figures now: the first one gives way to the latest picture a finished part drew. */
export function figuresNow(answer: PartsAnswer, finished: number): PartsFigure[] {
  const figures = [...(answer.figures ?? [])]
  for (const part of answer.parts.slice(0, finished)) if (part.figureAfter) figures[0] = part.figureAfter
  return figures
}

/** A parts-kit problem as it is posed: the words, the given formulas on their own lines, the constants, the figures. */
export function PartsStatement({ answer, finished = 0 }: { answer: PartsAnswer; finished?: number }) {
  const figures = figuresNow(answer, finished)
  return (
    <div className="space-y-2">
      <p className="whitespace-pre-line text-navy">
        <MathText text={answer.prompt} />
      </p>
      {answer.display?.map((line, i) => <DisplayLine key={i} text={line} />)}
      {answer.givens && answer.givens.length > 0 && (
        <ul className="space-y-0.5 text-xs text-navy/80" aria-label="Given values">
          {answer.givens.map((line, i) => (
            <li key={i}>
              <MathText text={line} />
            </li>
          ))}
        </ul>
      )}
      {figures.length > 0 && <PartsFigureView figure={figures} />}
    </div>
  )
}
