import { useEffect, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { normalizeInput, parseExpression, parseStatement } from '@/engine'
import type { ProblemInstance } from '@/content/types'
import { statementTex, statementWords } from '@/problem/parts'
import { safeLatex } from '@/problem/stepEngine'
import { firstSentence } from '@/components/ComposerVerdict'
import { Katex } from '@/components/Katex'
import { useKeypadStore } from '@/components/keypadStore'
import { mathWords } from '@/shared/mathText'
import type { AttemptStep } from '@/store'

/** The problem in one line: its math as KaTeX when the statement is math, else its first sentence. */
export interface PinnedSummary {
  tex: string | null
  /** Plain text (the strip's accessible name; the line itself when there is no math). */
  text: string
}

/** Pieces of a statement split at a top-level ", " or "; " (never inside brackets: a point, an interval). */
function splitTopLevel(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if ('([{'.includes(c)) depth++
    else if (')]}'.includes(c)) depth = Math.max(0, depth - 1)
    else if ((c === ',' || c === ';') && depth === 0 && /\s/.test(text[i + 1] ?? '')) {
      out.push(text.slice(start, i))
      start = i + 1
    }
  }
  out.push(text.slice(start))
  return out.map((s) => s.trim()).filter(Boolean)
}

/** g(x) = …, h(x) = …: a function's definition whose name the parser does not know. */
const DEFINITION = /^([A-Za-z])\(([a-z])\)\s*=\s*(.+)$/

function pieceTex(piece: string, vars: readonly string[]): string | null {
  const n = normalizeInput(piece)
  if (parseStatement(n, vars).ok || parseExpression(n, vars).ok) return safeLatex(piece) || null
  const def = DEFINITION.exec(piece)
  if (def && parseExpression(normalizeInput(def[3]!), vars).ok) {
    const rhs = safeLatex(def[3]!)
    return rhs ? `${def[1]}(${def[2]}) = ${rhs}` : null
  }
  return null
}

/**
 * What the pinned strip shows for a problem: its statement as math when every piece of it parses (an inequality,
 * f(x) = …, two definitions), else the first sentence of its words (a word problem, a figure's question).
 */
export function pinnedSummary(statementText: string, vars: readonly string[]): PinnedSummary {
  const text = statementText.trim()
  const all = [...new Set([...vars, 'x', 'y'])]
  const pieces = splitTopLevel(text)
  const texs = pieces.map((p) => pieceTex(p, all))
  if (pieces.length > 0 && texs.every((t) => t)) return { tex: texs.join(',\\;\\; '), text }
  return { tex: null, text: firstSentence(text) ?? text }
}

/** The strip's line for a problem of any kind. */
export function problemSummary(instance: ProblemInstance): PinnedSummary {
  if (instance.answer.type !== 'parts') return pinnedSummary(instance.statementText, instance.vars)
  const words = statementWords(instance)
  const tex = statementTex(instance)
  return tex !== null ? { tex, text: words } : { tex: null, text: firstSentence(words) ?? words }
}

/** The strip's line for a line of her work. */
export function lineSummary(step: Pick<AttemptStep, 'latex' | 'text'>): PinnedSummary {
  const tex = step.latex || safeLatex(step.text) || null
  return { tex, text: tex ? mathWords('$' + tex + '$') : step.text }
}

/** The page's top safe-area inset in px (the root's padding: env(safe-area-inset-top)); 0 in a browser tab. */
function safeAreaTop(): number {
  if (typeof document === 'undefined') return 0
  const root = document.getElementById('root')
  if (!root || typeof getComputedStyle !== 'function') return 0
  const v = parseFloat(getComputedStyle(root).paddingTop)
  return Number.isFinite(v) ? v : 0
}

/** Room the strip takes at the top of the screen; the card counts as gone once it is under it. */
const STRIP_ROOM = 48

/**
 * True once the element has scrolled up out of view (its bottom above the strip's room under the safe area).
 * IntersectionObserver only: without it (an old browser, jsdom) the answer is always false.
 */
export function useScrolledPast(ref: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!enabled || !el || typeof IntersectionObserver !== 'function') {
      setPast(false)
      return
    }
    const top = Math.round(safeAreaTop() + STRIP_ROOM)
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (!entry) return
        setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= top + 1)
      },
      { rootMargin: `-${top}px 0px 0px 0px`, threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, enabled])
  return past
}

/** What a row of her work takes at least, and a box with its rim (px). */
const LINE_ROOM = 60
const BOX_ROOM = 56
/** The strip may lie this far over the composer: its padding and the edge of its first row (px). */
const OVERLAP = 8

/**
 * What the strip has to do while keys are up, by the room between it and them:
 *  - 'problem': there is room for her work, so it shows the problem;
 *  - 'line': her newest line has no room between the strip and the composer (a phone held sideways). The strip shows her that
 *    line, for the next one follows from it and not from the problem;
 *  - 'away': not even the strip has room. It would cover the message about her line, or the box she writes in (a phone held
 *    sideways with its own keyboard open), so it goes.
 */
export type StripRole = 'problem' | 'line' | 'away'

export function useStripRole(enabled: boolean): StripRole {
  const up = useKeypadStore((s) => s.target !== null)
  const keys = useKeypadStore((s) => s.height)
  const [role, setRole] = useState<StripRole>('problem')
  useEffect(() => {
    if (!enabled || !up) {
      setRole('problem')
      return
    }
    const composer = document.querySelector('[data-keypad-scroll="end"][data-keypad-dock]')
    const measure = () => {
      const shown = window.visualViewport?.height ?? window.innerHeight
      // The strip itself is as high as index.css makes it, and lower in a low window.
      const room = shown - safeAreaTop() - (window.innerHeight < 480 ? 37 : 45) - keys
      if (!composer) {
        setRole(room < BOX_ROOM ? 'away' : 'problem')
        return
      }
      const left = room - composer.getBoundingClientRect().height
      setRole(left < -OVERLAP ? 'away' : left < LINE_ROOM ? 'line' : 'problem')
    }
    measure()
    const view = window.visualViewport ?? window
    view.addEventListener('resize', measure)
    // The composer folds, and its lines come and go.
    const resized = composer && typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    if (composer) resized?.observe(composer)
    return () => {
      view.removeEventListener('resize', measure)
      resized?.disconnect()
    }
  }, [enabled, up, keys])
  return role
}

/** A tap on the strip leaves focus in her box (the keypad stays up, so the problem opens in a sheet). */
const keepFocus = {
  onPointerDown: (e: PointerEvent) => e.preventDefault(),
  onMouseDown: (e: MouseEvent) => e.preventDefault(),
}

/**
 * The pinned problem: a slim strip at the top of the screen (under the status bar) while the gold problem card is
 * scrolled out of view. A tap brings the card back. With `line` it shows her newest line instead (useStripRole).
 */
export function PinnedProblemStrip({
  summary,
  line = null,
  figure,
  onShow,
  stripRef,
}: {
  summary: PinnedSummary
  line?: PinnedSummary | null
  /** The card holds a figure or a graph: say so, since one line cannot show it. */
  figure: boolean
  onShow: () => void
  stripRef?: RefObject<HTMLDivElement | null>
}) {
  const shown = line ?? summary
  const more = line ? 'Show the problem' : figure ? 'Show the figure' : null
  return (
    <div ref={stripRef} className="pinned-problem fixed inset-x-0 z-30 border-b border-gold bg-gold-100 shadow-sm" data-pinned-problem="">
      <button
        type="button"
        {...keepFocus}
        onClick={onShow}
        aria-label={line ? `Your last line: ${line.text}. Show the problem` : figure ? `${summary.text} Show the figure` : `Show the problem: ${summary.text}`}
        className="mx-auto flex min-h-11 w-full max-w-2xl items-center gap-3 px-4 py-1 text-left text-navy"
      >
        {line && <span className="shrink-0 text-sm font-semibold">Your last line</span>}
        <span className="min-w-0 flex-1 truncate text-sm">{shown.tex ? <Katex tex={shown.tex} /> : shown.text}</span>
        {more && <span className="shrink-0 text-sm font-semibold underline">{more}</span>}
      </button>
    </div>
  )
}
