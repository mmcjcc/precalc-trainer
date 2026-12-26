import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Two quick taps on neighbouring buttons, such as two keys of the keypad. React listens at its root for every kind of event, a
 * double click too, and for an iPhone or an iPad that is enough to make one double click of the two taps, on the first button:
 * it is pressed twice, the second one not at all (https://bugs.webkit.org/show_bug.cgi?id=216681, open since 2020; seen in the
 * app on 2026-12-26). With `touch-action: manipulation` on <html> there are no double taps, for any button on any page. The
 * check in Safari types that way, with a finger: scripts/safari-check.
 */
describe('two quick taps on neighbouring buttons', () => {
  it('the page takes no double taps', () => {
    const css = readFileSync(join(__dirname, 'index.css'), 'utf8')
    expect(css).toMatch(/^html \{[^}]*\btouch-action: manipulation;/m)
  })

  it('so nothing in the app may wait for one', () => {
    const files = readdirSync(__dirname, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.(test|sweep)\.tsx?$/.test(f))
    expect(files.length).toBeGreaterThan(500)
    expect(files.filter((f) => /onDoubleClick|dblclick/.test(readFileSync(join(__dirname, f), 'utf8')))).toEqual([])
  })
})
