/**
 * The colour themes (store/themes.ts) pass the same contrast rules as navy: text and buttons at least 4.5:1 on white and
 * on the light tints; the light tints at least 3:1 where they carry meaning; and nowhere worse than navy itself, at every
 * opacity the app writes navy text with. Navy's values are the stylesheet's own.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, EARNED_THEMES, THEMES, THEME_IDS, TOKEN_NAMES, isThemeId } from './themes'

type RGB = [number, number, number]

function rgb(hex: string): RGB {
  const n = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as RGB
}

function channel(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

function luminance([r, g, b]: RGB): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG 2 contrast ratio. */
function ratio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** `fg` at `alpha` over `bg` (what `text-navy/80` on white is). */
function over(fg: RGB, alpha: number, bg: RGB): RGB {
  return fg.map((c, i) => Math.round(c * alpha + bg[i]! * (1 - alpha))) as RGB
}

const WHITE: RGB = [255, 255, 255]
/** The stylesheet's other light panels: gold, coral, green and red, each at its lightest step. */
const STYLES = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8')
const CORAL = rgb(/--color-coral:\s*(#[0-9a-fA-F]{6});/.exec(STYLES)![1]!)
const PANELS: RGB[] = [...STYLES.matchAll(/--color-(?:gold|coral|ok|bad)-100:\s*(#[0-9a-fA-F]{6});/g)].map((m) => rgb(m[1]!))
/** The opacities the app writes navy text with: 80% is the first step that passes 4.5:1 on every light panel. Below that only marks. */
const TEXT_ALPHAS = [1, 0.9, 0.8]
const MARK_ALPHAS = [0.7, 0.6, 0.5, 0.4]
/** Not text: the arrow that opens a row (3:1 is enough for a sign), and the dots between two things. */
const MARKS: Record<string, readonly string[]> = {
  'pages/progress/ProblemTypes.tsx': ['text-navy/60'],
  'pages/Welcome.tsx': ['text-navy/40'],
  'study/FlashMode.tsx': ['text-navy/40'],
}
const navy = THEMES.navy.tokens

describe('the themes', () => {
  it('no screen writes navy text paler than 80%', () => {
    const root = join(process.cwd(), 'src')
    const pale = (readdirSync(root, { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
      .flatMap((f) => {
        const file = f.split(sep).join('/')
        const found = [...readFileSync(join(root, f), 'utf8').matchAll(/text-navy\/(\d+)/g)].filter((m) => Number(m[1]) < 80).map((m) => m[0])
        return found.join() === (MARKS[file] ?? []).join() ? [] : [`${file}: ${found.join(', ')}`]
      })
    expect(pale).toEqual([])
  })

  it('navy is the stylesheet’s own family, and every theme sets all five tokens', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8')
    for (const name of TOKEN_NAMES) {
      const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6});`))
      expect(m?.[1]?.toLowerCase()).toBe(navy[name].toLowerCase())
    }
    expect(THEME_IDS).toEqual([DEFAULT_THEME, ...EARNED_THEMES])
    expect(EARNED_THEMES).toHaveLength(3)
    for (const id of THEME_IDS) {
      expect(isThemeId(id)).toBe(true)
      for (const name of TOKEN_NAMES) expect(THEMES[id].tokens[name]).toMatch(/^#[0-9a-fA-F]{6}$/)
    }
    expect(isThemeId('forest')).toBe(false)
  })

  for (const id of THEME_IDS) {
    const t = THEMES[id].tokens
    const P = rgb(t.navy)
    it(`${THEMES[id].name}: text and buttons at least 4.5:1, the tints that carry meaning at least 3:1, never worse than navy`, () => {
      // Text on white, and white text on the filled buttons (the same ratio), at rest and under the pointer.
      expect(ratio(P, WHITE)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(rgb(t['navy-600']), WHITE)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(rgb(t['navy-800']), WHITE)).toBeGreaterThanOrEqual(4.5)
      // "Check answer" is written in the darkest step on coral, at rest and under the pointer.
      expect(ratio(rgb(t['navy-800']), CORAL)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(rgb(t['navy-800']), over(CORAL, 0.8, WHITE))).toBeGreaterThanOrEqual(4.5)
      // Text on the light panels and chips.
      expect(ratio(P, rgb(t['navy-50']))).toBeGreaterThanOrEqual(4.5)
      expect(ratio(P, rgb(t['navy-100']))).toBeGreaterThanOrEqual(4.5)
      // Navy text at 80% and up passes 4.5:1 on white and on every light panel.
      for (const a of TEXT_ALPHAS) {
        for (const panel of [WHITE, rgb(t['navy-50']), rgb(t['navy-100']), ...PANELS]) expect(ratio(over(P, a, panel), panel)).toBeGreaterThanOrEqual(4.5)
      }
      // Marks that carry meaning: a ring's fill against its track, a mended day's dot and a skipped problem's ring
      // (navy at 60%) on white.
      expect(ratio(P, rgb(t['navy-100']))).toBeGreaterThanOrEqual(3)
      expect(ratio(over(P, 0.6, WHITE), WHITE)).toBeGreaterThanOrEqual(3)
      expect(ratio(WHITE, over(P, 0.6, WHITE))).toBeGreaterThanOrEqual(3)
      // Never worse than navy, at every text opacity the app uses (so a theme passes everything navy passes).
      for (const a of [...TEXT_ALPHAS, ...MARK_ALPHAS]) {
        expect(ratio(over(P, a, WHITE), WHITE)).toBeGreaterThanOrEqual(ratio(over(rgb(navy.navy), a, WHITE), WHITE) - 0.005)
      }
      // The light tints are as light as navy's (the same faint borders and panels, no darker).
      expect(ratio(rgb(t['navy-100']), WHITE)).toBeLessThan(1.35)
      expect(ratio(rgb(t['navy-50']), WHITE)).toBeLessThan(1.2)
    })
  }
})
