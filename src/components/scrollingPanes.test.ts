import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A pane that scrolls has to hold what is placed "absolute" inside it, such as the hidden words for a screen reader. In a pane
 * that is not positioned itself they hang on the page, far below its end: the tablet layout, as high as the window, could be
 * scrolled, and on a turned iPad it stood 147 px too high, its title cut off.
 */
describe('every pane that scrolls is positioned', () => {
  const src = join(__dirname, '..')
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx') && !/\.(test|sweep)\.tsx$/.test(f))

  it('has "relative" (or another position) beside overflow-y-auto', () => {
    let panes = 0
    const bare: string[] = []
    for (const file of files) {
      for (const [i, line] of readFileSync(join(src, file), 'utf8').split('\n').entries()) {
        if (!line.includes('overflow-y-auto')) continue
        panes++
        if (!/\b(relative|fixed|sticky|absolute)\b/.test(line)) bare.push(`${file}:${i + 1}`)
      }
    }
    expect(panes).toBeGreaterThan(8)
    expect(bare).toEqual([])
  })
})
