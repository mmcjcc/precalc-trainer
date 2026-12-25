import type { ReactNode } from 'react'
import { readMath, showsTyping } from './powers'

/** What readMath leaves because no character can show it: b^C, (1/2)^(t/h), e^0.5, log_b, m_A. */
const LEFT =
  /\^\(((?:[^()]|\([^()]*\))*)\)|\^([−-]?\d+(?:\.\d+)?|[A-Z])(?![\w(])|(?<=\blog)_(?:\(([^()]*)\)|(\d+|[a-z]))|(?<=\b[A-Za-z])_([A-Za-z]+|\d+)/g

/** The typed signs around a raised or lowered part stay for screen readers and for copying. */
function Shifted({ up, open, close, children }: { up: boolean; open: string; close: string; children: string }) {
  const Box = up ? 'sup' : 'sub'
  return (
    <Box>
      <span className="sr-only">{open}</span>
      {children}
      {close && <span className="sr-only">{close}</span>}
    </Box>
  )
}

/**
 * A plain-text sentence with its typed math written properly (readMath), and what has no character of its own raised or
 * lowered in place. A sentence without such a part stays one string.
 */
export function proseMath(text: string): ReactNode {
  const read = readMath(text)
  if (showsTyping(text) || /[$\\]/.test(read)) return read
  const out: ReactNode[] = []
  let from = 0
  for (const m of read.matchAll(LEFT)) {
    if (m.index > from) out.push(read.slice(from, m.index))
    const [inPower, power, inBase, base, index] = m.slice(1)
    const up = (inPower ?? power) !== undefined
    const bracketed = (inPower ?? inBase) !== undefined
    out.push(
      <Shifted key={m.index} up={up} open={(up ? '^' : '_') + (bracketed ? '(' : '')} close={bracketed ? ')' : ''}>
        {(inPower ?? power ?? inBase ?? base ?? index)!}
      </Shifted>,
    )
    from = m.index + m[0].length
  }
  if (from === 0) return read
  if (from < read.length) out.push(read.slice(from))
  return out
}
