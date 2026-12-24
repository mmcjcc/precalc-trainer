// @vitest-environment jsdom
/** public/start-check.js: the app that cannot start says so (docs/progress/app-safety.md). */
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { resetStoreForTests, useStore } from '@/store'
import { parseBackup } from '@/store/backup'
import { rescueText } from '@/store/rescue'

const code = readFileSync('public/start-check.js', 'utf8')
const root = () => document.getElementById('root')!
const button = (name: string) => [...root().querySelectorAll('button')].find((b) => b.textContent === name)!

beforeEach(() => {
  vi.useFakeTimers()
  resetStoreForTests()
  localStorage.clear()
  document.body.innerHTML = '<div id="root"></div>'
  new Function(code)()
})
afterEach(() => vi.useRealTimers())

/** A script of the page that did not load. */
function scriptFails(src: string) {
  const script = document.createElement('script')
  script.type = 'text/plain'
  script.setAttribute('src', src)
  document.body.appendChild(script)
  script.dispatchEvent(new Event('error'))
}

it('is in the page before the app', () => {
  const html = readFileSync('index.html', 'utf8')
  // The build moves the app's script into the head, so this one is there too, and first.
  const at = html.indexOf('<script src="/start-check.js">')
  expect(at).toBeGreaterThan(0)
  expect(at).toBe(html.indexOf('<script'))
  expect(at).toBeLessThan(html.indexOf('</head>'))
})

it('the app does not load: plain words, and her progress as text that Import takes', () => {
  useStore.getState().recordDrillAnswer('d', true, 'legal')
  vi.advanceTimersByTime(0)
  localStorage.setItem('pct.streak', '{broken')
  scriptFails('/assets/index-old.js')
  vi.advanceTimersByTime(1000)
  expect(root().querySelector('h1')!.textContent).toBe('The app could not start')
  expect(root().textContent).toContain('Your work is saved on this device.')
  expect(button('Reload')).toBeTruthy()
  button('Show my progress as text').click()
  const text = root().querySelector('textarea')!.value
  expect(JSON.parse(text)).toEqual(JSON.parse(rescueText()))
  const parsed = parseBackup(text)
  expect(parsed.ok && parsed.backup.events).toHaveLength(1)
})

it('an error while the app starts, and nothing on the page', () => {
  window.dispatchEvent(new ErrorEvent('error', { message: 'Unexpected token' }))
  vi.advanceTimersByTime(1000)
  expect(root().querySelector('h1')).not.toBeNull()
})

it('nothing happens for a long time', () => {
  vi.advanceTimersByTime(19_000)
  expect(root().childNodes).toHaveLength(0)
  vi.advanceTimersByTime(1_000)
  expect(root().querySelector('h1')!.textContent).toBe('The app is taking long to start')
})

it('stays quiet once the app is there, and for a font or the config that did not load', () => {
  const font = document.head.appendChild(document.createElement('link'))
  font.dispatchEvent(new Event('error'))
  scriptFails('/config.js')
  vi.advanceTimersByTime(5000)
  expect(root().childNodes).toHaveLength(0)
  root().innerHTML = '<p>the app</p>'
  scriptFails('/assets/late.js')
  vi.advanceTimersByTime(60_000)
  expect(root().innerHTML).toBe('<p>the app</p>')
})
