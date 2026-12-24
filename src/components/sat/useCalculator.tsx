import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLayout } from '@/components/useBreakpoint'
import type { SatItem } from '@/content/sat/types'
import { CalculatorPanel, loadCalculator } from './CalculatorPanel'
import { stimulusWord } from './ItemView'
import { CalculatorIcon, type BarTool } from './RunBar'

/** Fetch the calculator when a run with math in it opens, so that it also comes up without a connection later. */
export function useCalculatorReady(math: boolean): void {
  useEffect(() => {
    // Not here now: the panel tries again when she opens it, and says so if it still does not come.
    if (math) loadCalculator().catch(() => {})
  }, [math])
}

/**
 * The calculator of a run, and where it stands: over the whole screen on a phone (`cover`), in the left column beside the
 * question on a wide window (`beside`, for ItemView). It stays open from one question to the next. `on`: this question
 * may use it (reading may not).
 */
export function useCalculator({ on, item, number, clock }: { on: boolean; item: SatItem | null; number: number; clock: ReactNode }): {
  tool: BarTool
  open: boolean
  cover: ReactNode
  beside: ReactNode | undefined
} {
  const [wanted, setWanted] = useState(false)
  const wide = useLayout() === 'tablet'
  const close = useCallback(() => setWanted(false), [])
  const open = wanted && on && item !== null
  const under = item ? stimulusWord(item) : undefined
  const panel = open ? <CalculatorPanel number={number} clock={clock} onClose={close} {...(wide && under !== undefined ? { under } : {})} /> : null
  return {
    tool: { label: 'Calculator', icon: <CalculatorIcon />, onClick: () => setWanted((w) => !w), ...(wide ? { pressed: open } : { dialog: true }) },
    open,
    cover: wide ? null : panel,
    beside: wide && panel ? panel : undefined,
  }
}
