/** The "reads as" line above a math box: what she has typed so far, drawn. Nothing when it cannot be read yet. */
import { tex } from '@/content/parts/format'
import type { Part } from '@/content/parts/types'
import { parseInterval, setToLatex } from '@/notation'

export function hasPreview(part: Part): boolean {
  switch (part.kind) {
    case 'exact':
    case 'point':
    case 'expression':
    case 'equation':
    case 'interval':
    case 'values':
    case 'complex':
      return true
    case 'decimal':
      return part.figs !== undefined
    case 'custom':
      return part.input === 'math'
    default:
      return false
  }
}

export function previewTex(part: Part, text: string): string {
  if (!hasPreview(part) || !text.trim()) return ''
  try {
    if (part.kind === 'interval') {
      const read = parseInterval(text)
      return read.ok ? setToLatex(read.set, 'interval') : ''
    }
    return tex(text)
  } catch {
    return ''
  }
}
