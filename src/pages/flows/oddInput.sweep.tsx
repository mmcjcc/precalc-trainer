// @vitest-environment jsdom
/**
 * Odd input into every box of every problem type, on the real screen: nothing a student can type may break the page,
 * freeze it or leave the Check button without a reaction. Opt-in, because it takes long: see vitest.odd.config.mjs.
 */
import { cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MODULES } from '@/content'
import { problemPath } from '@/problem/url'
import { returningStudent } from '@/session/firstRunTesting'
import { resetStoreForTests } from '@/store'
import ProblemPage from '../Problem'

vi.mock('@/components/Graph', () => ({ Graph: () => <div data-testid="graph-stub" /> }))

const ODD = [
  ' ', '!', '3!', '?', '...', '.', '-', '−', '--5', '+', '*', '/', '1/0', '0/0', '()', ')(', '((1)', '1)', 'sqrt', 'sqrt(', 'sqrt(-4)', '√', '√()', '√(',
  '|', '|x', '||', '{', '{}', '{{1}}', '[', '(1,', '(1,2', '(,)', '1,,2', ',', ';', 'x', 'yy', 'abc', 'null', 'undefined', 'NaN', 'Infinity', 'inf', '-inf',
  '(inf, -inf)', 'e', 'pi', 'ππ', '1e999', '1e-999', '99999999999999999999999999', '0.000000000000000000001', '9^9^9^9', '2^^3', 'x^', '^2', 'x^x^x', '10^400',
  'log', 'log()', 'log(0)', 'ln(-1)', 'log_', 'log_2', 'log_1(5)', 'sin', 'sin(', 'sin x', 'tan(pi/2)', 'f(x)', 'f^-1(x)', "f'", '°', '30°', '30 deg', '$5', '5%',
  '#', '@', '&', '"', "'", '`', '\\', '\\frac{1}{2}', '<', '<=', '=', '==', 'x=', '=5', 'x==5', 'x<1<2', '😀', '٣', '１２', 'H2O', 'H₂O', 'Na+', 'NaCl(aq)', '->', '→',
  // What calculators show.
  '2.61799387799', '-7.500000000000007', '0.3333333333333333', '1.7320508075688772', '123456789.123456789', '6.123233995736766e-17', '1.0E-5', '2.5ᴇ-4', '1234567890123/9876543210987',
  '2.617993877991494π', '1.0471975512°', '99.99999999999999%',
  'none', 'no solution', 'all real numbers', 'yes', 'false', '1 2 3', '1/2/3', '5:3', 'A', 'ABC', 'constructor', '__proto__', 'toString', '1½', '²', 'x²³', '±', '∞', '∪', '∅',
  'x+'.repeat(200), `${'('.repeat(150)}1${')'.repeat(150)}`, '1,'.repeat(200), 'a b '.repeat(100), '9'.repeat(400), '-'.repeat(200),
]

/** Typed key by key: the line under a box reads along, so every beginning of an answer has to be readable. */
const TYPED = [
  '(-2.5, .3] U [1/2, inf)', '{x | -2 <= x < .5 or x > 3}', '-3.5x^2 + 1/2(x - .25)^(1/3) - √2/3', 'x = -.5 or x = 2/3 ± i√3', 'log_2(8) + ln(e^.5)/3', 'sin²(2x) = 5π/6 + 2kπ',
  'Ca(NO₃)₂ + 2 e⁻', '1s² 2s² 2p⁶', '3.0 x 10^-5 mol/L', 'iron(III) oxide', '(.5, -3), (0, 1)', '|x - 3| > -.5', '30° 15′', '-(-(.',
].flatMap((full) => [...full].map((_, i) => full.slice(0, i + 1)))

/** A check that takes longer than this on the test machine would be felt on a phone. */
const SLOW_MS = 1500

const only = process.env.ODD ?? ''
const [part = 1, parts = 1] = (process.env.ODD_PART ?? '1/1').split('/').map(Number)
const TYPES = MODULES.flatMap((m) => m.templates.map((t) => [m.id, t.id] as const))
  .filter(([m, t]) => only === '' || only.split(',').some((o) => o === m || o === t))
  .filter((_, i) => i % parts === part - 1)

const errors: string[] = []
const heard = (e: ErrorEvent) => errors.push(String(e.error?.stack ?? e.message))

beforeEach(() => {
  localStorage.clear()
  resetStoreForTests()
  returningStudent()
  errors.length = 0
  window.addEventListener('error', heard)
  vi.spyOn(console, 'error').mockImplementation((...args) => {
    const thrown = args.find((a) => a instanceof Error) as Error | undefined
    const text = thrown?.stack ?? args.map(String).join(' ')
    if (!/not wrapped in act|Not implemented/.test(text)) errors.push(text)
  })
})

afterEach(() => {
  window.removeEventListener('error', heard)
  vi.restoreAllMocks()
  cleanup()
})

const boxes = () =>
  [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].filter(
    (el) => !el.disabled && !el.readOnly && !/^(checkbox|radio|range|file|button|hidden)$/.test(el.type),
  )

const checkButton = () =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => !b.disabled && /^(check|keep|enter)\b/i.test((b.textContent ?? '').trim()))

const page = () => document.body.textContent ?? ''

const short = (text: string) => (text.length > 40 ? `${text.slice(0, 12)}… (${text.length})` : text)

it.each(TYPES)('%s %s', (moduleId, templateId) => {
  const got: string[] = []
  let seed = 1
  const open = () => {
    cleanup()
    resetStoreForTests() // no unfinished problem in the way
    returningStudent()
    render(
      <MemoryRouter initialEntries={[problemPath(moduleId, templateId, seed++)]}>
        <Routes>
          <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      </MemoryRouter>,
    )
  }
  open()
  if (boxes().length === 0) return // Cards, choices and numbers from a list only.
  const type = (text: string) => {
    for (const el of boxes()) if (el.isConnected) fireEvent.change(el, { target: { value: text } })
  }
  /** True when something broke: it is noted, and the next problem is open. */
  const broke = (text: string) => {
    if (errors.length === 0 && !/hit a snag|Something went wrong/.test(page())) return false
    got.push(`«${short(text)}» ${(errors[0] ?? 'shows the error screen').split('\n').slice(0, 4).join(' | ').slice(0, 420)}`)
    errors.length = 0
    open()
    return true
  }
  for (const text of TYPED) {
    type(text)
    broke(text)
  }
  for (const text of ODD) {
    // She got it right, or the page is gone: the next problem of the type.
    if (boxes().length === 0 || !checkButton()) open()
    if (boxes().length === 0) continue
    const before = page()
    const started = performance.now()
    type(text)
    const button = checkButton()
    if (button) fireEvent.click(button)
    const took = performance.now() - started
    if (took > SLOW_MS) got.push(`«${short(text)}» took ${Math.round(took)} ms`)
    if (broke(text)) continue
    if (button && text.trim() && page() === before && !document.querySelector('[role=alert]')) got.push(`«${short(text)}» gives no reaction`)
  }
  expect(got).toEqual([])
}, 600_000)
