import { proseMath } from './proseMath'

/**
 * A rule card's example. A card with several examples has a run of spaces between them, which a page shows as one space:
 * here each example stays in one piece, beside the one before it while there is room, else on a line of its own.
 */
export function CardExample({ text, className }: { text: string; className: string }) {
  const examples = text.trim().split(/\s{3,}/)
  if (examples.length === 1) return <p className={className}>{proseMath(text)}</p>
  return (
    <p className={`flex flex-wrap gap-x-6 gap-y-1 ${className}`}>
      {examples.map((example, i) => (
        <span key={i}>
          {i > 0 && ' '}
          {proseMath(example)}
        </span>
      ))}
    </p>
  )
}
