# Phone math keypad

Branch `phone-keypad`. Uncommitted, for review.

## Why

On a phone, typing math on the system keyboard was the worst problem the design review found: a number answer
opened the letter keyboard, the symbol strip sat on top of a full keyboard, and the first line of
7^(x+2) = 2^x, `(x+2)ln(7) = x ln(2)`, took about 30 taps across three keyboards. With the keypad it is 12 taps
on one: `( x + 2 ) ln 7 → = x ln 2` (the ln key brings its own parentheses), then Check. A test counts them.

## What she gets (touch screens only)

- A math box gets `inputmode="none"`: tapping it opens the app's keypad, not the phone's keyboard. The caret,
  the preview, the parser and the grading are unchanged; the keypad types into the box through the input's own
  change event (native value setter + `input` event), with the strip's `insertToken`.
- One fixed panel at the bottom (safe-area aware, keys 44-52 px tall, 5 px gaps, about 40% of a phone):

  ```
  context row (scrolls): the box's other letters, then its strip keys (√ π ln log ≤ ∞ ∪ ° …)
  x   ^   7  8  9  ÷
  (   )   4  5  6  ×
  ,   x²  1  2  3  −
  abc ⌄   0  .  =  +
  ←   →   ⌫  [  ✓ Check  ]
  ```

  `×` and `÷` insert `*` and `/`; `^` is the power key; `x²` inserts `^2` (the TI-84 key); `=` is the strip's
  spaced `=`. The first cell is the box's first letter (x; i for complex numbers). Backspace undoes one key
  (an empty `sqrt()`, a spaced ` = `, `pi`), else one character; held, it repeats. ← → move the caret.
  A phone on its side gets three wide rows (CSS only).
- Check does exactly what Enter does in that box: the keydown goes to the box first, then the browser's
  implicit submission (the form's default button, or a form whose only text field it is).
- abc puts this box on the phone's keyboard (words: "no solution", "deg"); a slim bar above that keyboard has a
  123 key that brings the keypad back. ⌄ hides the keypad; tapping the box opens it again.
- Autofocus on page load leaves the caret in the box but does not open the keypad (as the phone keyboard does
  not); a tap does. Focus that follows a key press (Check, then the next part's box) keeps it open.
- While it is open, `--keypad-h` on `<html>` is its height: body padding keeps that room at the bottom, scroll
  padding keeps boxes above it, the phone composer is sticky on top of it, toasts sit above it. The focused box
  (with its card and the message about her answer) scrolls into the band above the keypad; after a Check in the
  composer the page scrolls to its end, where her newest line is.
- The symbol strip is not shown on a touch screen; on a fine pointer (mouse) nothing at all changes.
- Settings, Practice: "Math keypad" switch, shown on touch screens, on by default (`settings.mathKeypad`
  absent = on). A replace-import keeps this device's value.
- Accessibility: `role="group"` named "Math keypad"; every key is a button with a spoken name (times, divide,
  power, square root, delete, left, right, check, …), out of the tab order. A screen reader's tap that moves
  focus onto a key is handed back to the box.

## How a box opts in

- `MathInput`: automatic. Its `stripKeys` (default: the full strip) become the context row.
- `PolyTextBox`: pass `keypad={{ keys: LOG_KEYS }}` (and `vars` when the letters differ from the strip's).
- Any other `<input>`: use `<MathTextInput keypad={{ keys, vars }} …same props… />` (drop-in).
- Your own component: `const kp = useMathKeypad({ keys, vars, inputMode, disabled })`, then spread `ref`,
  `inputMode`, `onFocus`, `onBlur`, `onClick` on the input.
- A flow that renders `SymbolStrip` itself hides it when `useMathKeypadOn()` is true.
- Boxes that never had a strip use `KEYPAD_SETS` (`components/keypadKeys.ts`): `number`, `radical`,
  `plusMinus`, `interval`, `set`, `condition`, `xy`.

## Boxes opted in

MathInput everywhere (inequalities, even/odd, inverses + bonus, difference quotient, composition, function ops,
quadratics, log lines, polynomial formula, transformation formula, sandbox); ComplexNums, Geometry (number, point,
line parts; a line gets x and y), ExpLogParts (interval/formula/exact/point with their strips, line with x y,
decimal with none; a range gets y), LogForms, the LogLine answer box, fnUi `SetAnswerField` (domain/range,
composition, piecewise sets), PolyZeros (zeros, multiplicities, candidates, rational zeros), PolyDivision (rows,
cells, quotient, remainder, value), SignCharts, RationalFns, GraphFeatures, Transformations (amounts, factors,
point), PiecewiseRate value, PiecewiseMore (k, value, piece formulas and conditions), FinalAnswerCard (interval and
set-builder; its token buttons hide), VerdictCards (check-it and twin numbers), Sandbox's current line.

## Not done / left alone

- Chemistry boxes (sig figs, atoms, electron configurations, nomenclature, periodic table) keep the phone's
  keyboard: they already open the number pad (`inputMode="decimal"`/`"numeric"`, built for phones) or take words
  and formulas, and the phone app is the math-only fork. Opting one in is one prop if wanted later.
- AskAnything and the tutor chat stay on the phone keyboard (chat boxes), with their strip.
- No device testing here (no browser was opened, by instruction): the scroll and visual-viewport behaviour is
  covered by jsdom tests with mocked geometry only.

## Verification (2026-10-20)

- `npm run typecheck`: clean.
- Whole suite, `vitest run --maxWorkers=4`: 219 files, 4117 tests, all pass. New: `keypadKeys.test.ts` (24),
  `MathKeypad.test.tsx` (22), `MathKeypadFlows.test.tsx` (4 problems finished with keypad taps only: a number
  answer −1/5, 7^(x+2) = 2^x line by line, an exponential's domain/range/asymptote/intercept, a geometry angle
  with °), one more case in `store/backup.test.ts`.
- `vite build --outDir C:/work/tmp/keypad-dist`: passes (the existing chunk-size warning only).

## Files

New: `src/components/keypadKeys.ts` (+ test), `keypadStore.ts`, `keypadDom.ts`, `useMathKeypad.ts`,
`MathKeypad.tsx` (+ test), `MathTextInput.tsx`, `keypadTesting.ts` (test helpers),
`src/pages/flows/MathKeypadFlows.test.tsx`.
Changed: `App.tsx`, `index.css`, `components/{MathInput,Composer,Toast,FinalAnswerCard,VerdictCards}.tsx`,
`pages/Settings.tsx`, `pages/Sandbox.tsx`, `store/types.ts`, `store/backup.ts` (+ test), and the flows listed
above.

## Review (Claude, 2026-10-20)

Built by one Claude agent (about 0.62M tokens, 80 minutes). Checked on the Android 16 emulator in a store-app build:
- a math box no longer opens the phone keyboard and the extra-key strip is gone; a tap opens the keypad; the
  problem stays on screen above the composer, and the line box and its message sit just above the keypad;
- the first line of 7^(x+2) = 2^x typed with keypad taps only, previewed as (x + 2) ln(7) = x ln(2) (the parser
  reads `xln(2)` as x·ln(2)), and Check on the keypad kept the line; the keypad stays up for the next line.

Fixed in review: a function key (ln, √, log_) types its own ")", and she taps ")" to close it anyway; that left a
stray bracket ("x ln(2)|))") the parser rejected. A closing bracket typed just before the same bracket now steps
over it, as a code editor does (`insertKey`, tested).

## iPhone and iPad (2026-12-26)

Found by using the store app with a finger in Apple's simulators (iOS 26.5, `scripts/ios-check` in the store fork). Safari is
built on the same WebKit, so the site has the same rules:

- **A tap on a box that has the caret already may bring no click.** iOS keeps it (Paste, AutoFill); the page gets
  `pointerdown`, `pointerup` and `touchend`. So `useMathKeypad` opens the keypad 250 ms after the finger went up, unless the
  click did it before.
- **A tablet that is turned gets the page's other layout**, and its new box takes the caret before React has told the hook
  about it. A layout effect hands the open keypad on to the new box.
- **iOS makes the page no shorter for its own keyboard.** The screen shows a part of the window (`visualViewport`) and
  moves it down the window first. In that state:
  - `getBoundingClientRect` counts from the shown part, not from the window as in other browsers, while `position: fixed`
    keeps to the window. The keypad's scrolling added `offsetTop` twice, and the page slid up and down for seconds.
    `shownSpan()` and `scrollPageBy()` in `keypadDom.ts` hold for both ways; everything that scrolls for the keypad uses them.
  - The band under the clock and the pinned problem follow with `--view-top` (`useViewTop`).
  - Near the end of the page `innerHeight` shrinks although the window does not (`useVisualViewportOffset`).
  - The caret is drawn by iOS and stays behind when the box moves: `redrawCaret`.
- `keypadDom.test.ts` has a small model of such a screen, for both ways of counting.

## Fast fingers (2026-12-26)

- **Two quick taps on neighbouring keys.** An iPhone or iPad makes one double click of them, on the first key, as soon as
  anything around them listens for `dblclick` (WebKit bug 216681, open since 2020), and React's root listens for every kind of
  event. "5252", tapped 0.3 s from touch to touch near the edge between the two keys, came out as "5555" on both devices
  (simulator, iOS 26.5). `touch-action: manipulation` has to stand on the element with the listener or above it, so it is on
  `html` now and holds for every button of the app; on the keys alone it was no help. Pinching still zooms. Nothing in the app
  may wait for a double click: `quickTaps.test.ts`.
- **Two thumbs.** A browser makes no click of touches that overlap, and both keys were lost: on Android and on an iPhone and an
  iPad. So a key types as the finger lifts (`touchend`) and asks for no click. What sends no touches, such as a mouse, still
  clicks, and abc waits for the click, because a phone opens its own keyboard for nothing less. A finger that scrolls the row
  of keys (`pointercancel`) or lifts more than 8 px past its key types nothing, as before.
- **Chrome doesn't ask the page** about the first finger's lift while the second is still down (`cancelable` is false). The key
  types all the same, and a click within half a second after it doesn't count.
- **Try it:** XCUITest's own taps are too slow to show any of this. `scripts/safari-check/QuickTaps.swift` taps as fast as a
  person types, and with two thumbs. On the Android emulator `adb emu event send` sends real touches, several fingers too
  (`adb shell input` can't).

## The phone's own keyboard (abc), everywhere (2026-12-26)

- **A Check is a Check however she makes it.** The page used to bring her newest line above the composer only after the
  keypad's own Check key. The page's button and Enter on the phone's keyboard send the box's form, so `MathKeypad` listens
  for that `submit` and does the same.
- **123 waits** until the phone's keyboard is gone (at most 600 ms if none was there) before it scrolls. The bit of screen
  above that keyboard is no measure, and on a phone held sideways her last line went far too high.
- **Android closes no keyboard for `inputmode="none"`**, it only opens none (Chrome 133 in the store app; the same engine as the
  browser's). A blur and a focus in one go it doesn't see: it looks at the box once, at the end of a frame. So Android's
  keyboard stayed open under ours, after 123 and after a step from a box on that keyboard straight to one with the keypad.
  It does close it for a box that can't be written in: `closePhoneKeyboard` makes the box read-only for two frames, and the
  focus stays. `navigator.virtualKeyboard.hide()` does nothing there. iOS closes its keyboard by itself.
- **The page keeps no safe-area band under the composer** with the abc bar either (`data-keypad-open`): at the end of a page
  a strip of the page showed between the composer and the bar.
- **A tablet held sideways:** Android makes the window shorter for the keyboard, under 480 px. The layout stays all the same
  (`useBreakpoint.ts`): the page used to jump to the phone layout, where the box was a new one, back on the keypad, with
  Android's keyboard still open and no 123 key. On an iPad the window stays and the screen shows less of it. The panes end above the keyboard and above the abc
  bar (`useFillHeight` in `PageLayout.tsx`, and in `Grapher.tsx`), however little is left. `tabletKeyboard.test.tsx`.
- **A phone held sideways** (402 px high on an iPhone): the strip at the top, the composer and the keypad fill the screen, and
  her newest line has no room. The next line follows from that one and not from the problem, so the strip shows it then
  ("Your last line"; a tap opens the problem as before). `useStripRole` in `PinnedProblem.tsx` measures it: the same goes
  for a small phone with its own keyboard open. Where not even the box has room under it (Android's own keyboard leaves 113 px
  of the page), the strip goes away.
- **Android phones are lower than that:** 350 px in the app, 332 in Chrome with its bar. There the message about her line
  stands beside the preview and not above it, and the keys are 40 px high (`index.css`, `max-height: 479.98px`). The unfolded
  tools scroll, and fold as she types: they push her box out of sight.
- **A box in the page** (a part, the answer under the work) comes to stand between the strip and the keypad
  (`revealAboveKeypad`), and the composer waits at the end of the page while she writes there (`data-rest`). A message about
  her answer has no room over the keypad, so the keypad goes and the message comes into view (`verdictReveal.ts`): she pressed
  Check and nothing seemed to happen.
- **A turned iPhone or iPad:** while it turns, iOS ignores what the page scrolls and puts the page somewhere itself, often at
  its top (WebKit: no scrolling by the page during a "dynamic viewport update"). Nobody tells the page when that is over. So
  the keypad brings her box into view again 0.5, 1 and 1.8 s after the width changed, until she touches the screen; what is
  right already doesn't move. Android needs none of it.
- **Try it:** Safari on an iPhone and an iPad, with a finger, in Apple's simulators: `git push origin HEAD:safari-check`
  (`scripts/safari-check`). Android: the store app on the emulator (`docs/store` in the store fork).
