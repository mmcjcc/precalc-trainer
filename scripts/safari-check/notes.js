// Put into the page by run.py: says how the page and the screen stand to each other, each time they have come to rest.
// A line: the time; where the top of the screen went meanwhile (more than two numbers: up and down); the numbers now.
const r = (n) => Math.round(n * 10) / 10
const tell = (words) => fetch('/note', { method: 'POST', body: `${new Date().toISOString().slice(11, 21)}  ${words}` }).catch(() => {})
let tops = []
let last = ''
let before = ''
for (const type of ['resize', 'scroll']) visualViewport.addEventListener(type, () => tops.push(visualViewport.pageTop))
addEventListener('scroll', () => tops.push(visualViewport.pageTop))

function state() {
  const view = visualViewport
  const page = document.documentElement
  const top = view.pageTop + page.getBoundingClientRect().top
  const at = (el) => (el ? el.getBoundingClientRect() : null)
  const composer = at(document.querySelector('[data-keypad-region]'))
  const line = at([...document.querySelectorAll('[data-work-line]')].at(-1))
  const keys = at(document.querySelector('.math-keypad'))
  const bar = at(document.querySelector('.kp-abc-bar'))
  const strip = at(document.querySelector('.pinned-problem'))
  const bottom = top + view.height
  return [
    keys ? 'keypad' : bar ? 'abc' : 'no keys',
    `view ${r(view.height)} at ${r(view.offsetTop)} of inner ${innerHeight}, client ${page.clientHeight}`,
    `scrollY ${r(scrollY)}, pageTop ${r(view.pageTop)}`,
    composer && `under the composer ${r(bottom - composer.bottom)}`,
    line && composer && `line to composer ${r(composer.top - line.bottom)}`,
    keys && `under the keypad ${r(bottom - keys.bottom)}`,
    bar && `under the bar ${r(bottom - bar.bottom)}`,
    strip && `over the strip ${r(strip.top - top)}`,
  ]
    .filter(Boolean)
    .join('; ')
}
setInterval(() => {
  const now = state()
  if (now === before && now !== last) {
    last = now
    const turns = tops.filter((t, i) => i === 0 || i === tops.length - 1 || (t - tops[i - 1]) * (tops[i + 1] - t) < 0).map(r)
    tops = []
    tell(`[${turns.join(' ')}]  ${now}`)
  }
  before = now
}, 200)

// What on the page still moves: the test waits a minute, each time it wants to tap, for an app that never comes to rest.
let frames = 0
const ask = requestAnimationFrame.bind(window)
window.requestAnimationFrame = (then) => (frames++, ask(then))
let moved = 'nothing'
setInterval(() => {
  const running = document.getAnimations().filter((a) => a.playState === 'running')
  const moving = running.map((a) => a.animationName ?? a.transitionProperty ?? 'a script')
  if (frames > 60) moving.push(`${frames} frames`)
  frames = 0
  const now = moving.join(', ') || 'nothing'
  if (now !== moved) tell(`moving: ${(moved = now)}`)
}, 2000)

// Fingers on the math keypad's keys, with the time since the first: v down, ^ up, c a click, x taken away (a scroll); t: how many
// fingers the page counts; ! where the page has no say any more; > the key under a finger that lifts over another one.
let fingers = []
let first = 0
let rest
for (const [type, sign] of Object.entries({ pointerdown: 'v', touchstart: 't', pointercancel: 'x', touchcancel: 'X', touchend: '^', click: 'c' })) {
  const hear = (e) => {
    const key = e.target.closest?.('.math-keypad button')
    if (!key) return
    if (!fingers.length) first = performance.now()
    const name = (k) => k.textContent.trim() || k.getAttribute('aria-label')
    const at = type === 'touchend' && [...e.changedTouches].find((t) => key.contains(t.target))
    const under = at && document.elementFromPoint(at.clientX, at.clientY)
    const other = at && !key.contains(under) ? `>${under?.closest('.math-keypad button') ? name(under.closest('button')) : 'none'}` : ''
    const no = type.startsWith('touch') && !e.cancelable ? '!' : ''
    fingers.push(`${sign}${type === 'touchstart' ? e.touches.length : name(key)}${other}@${Math.round(performance.now() - first)}${no}`)
    clearTimeout(rest)
    rest = setTimeout(() => {
      tell(`fingers: ${fingers.join(' ')}`)
      fingers = []
    }, 700)
  }
  addEventListener(type, hear, { capture: true, passive: true })
}
