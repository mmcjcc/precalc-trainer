# The app shell: first run, About, titles, focus, tap targets

Branch `site-shell` (from main at e4bbd49). Uncommitted, for review. Source of the list: the usability punch list, items
3, 5, 11, 12, 14, 17, the Settings sentence of 16, and part of its "Could" list. Item 10 (contrast) is left for the one
mechanical change at the end; new text here uses the existing colours.

## What changed

**A new student's first visit (3).** Both editions now open on Welcome for someone new: which calculator, which class,
then which unit, with "Not sure? Start at the beginning" as the main button. SAT classes ask for no unit. A class with no
unit chosen opens on its first unit. Who is new and where a class opens is `src/session/firstRun.ts`:

- New: no class or unit chosen and no events, attempt, weekly counters, streak, goal days or study sets. The weekly
  counters matter: after a 60-day break the event log can be empty. The record's age does not count here: a device from
  before the change that was only looked at, or only had a setting changed (a parent who only reads the tutor's log), gets
  the picker once too. It has no place or progress to lose, and it is the same stranger the picker is for.
- A record begun before 2026-12-24 (its `meta.createdAt`, or any older event, so an imported backup counts) keeps the old
  rule, "the last unit that has modules", for every class without a saved unit. So a student who was here before and has
  chosen or done anything sees no difference, including in a class she opens for the first time.
- The daily quests use the same rule (`defaultUnit` in `firstRun.ts`, shared with Home; `fromTheFirst` in `QuestInput`),
  so "Practice the next stop on your path" is in the unit Home shows.
- A stored record without a start date counts as old: `mergePersisted` in `src/store/index.ts` fills in 1970, and today
  only on an empty device. That is a few lines in the storage team's file: keep them when the branches meet.

**About (5).** `/about` (`src/pages/About.tsx`), linked from Settings and the foot of Home, and Settings' tab is marked on it.
It covers what the app is and is not, what stays on the device, the tutor and the photo reader, what else uses the
internet, the SAT sentence, the licences, the version, and "Report a problem". The tutor part follows what the server says
about itself (`TutorStatus`: which company, log in a file or in memory, on or off). What each sentence rests on:

| Sentence | Checked in |
|---|---|
| The question, the problem, her work, the verdict and the solution are sent; up to four earlier questions with answers | `problem/tutorContext.ts`, `pages/AskAnything.tsx`, `server/src/prompt.ts`, `TUTOR_LIMITS.historyTurns` |
| The account is not passed on to the AI company | `server/src/prompt.ts` and `providers/*`: only the system text and the turns |
| "Ask about any problem" also saves the class and the whole typed problem (what she tried is sent, not saved) | `server/src/app.ts` (`ask`: `className`, `problemText`), `pages/TutorLog.tsx` |
| Signing in is a separate service; with a Google account Google can tell | `nginx.conf` (Azure: Sign in with Google), README "Deploy" (at home: Google or the home directory, so the page says "if") |
| Every question and answer is saved with time, account and problem; nothing deletes them | `server/src/log.ts`, `app.ts` (`record`), no delete anywhere in `server/src` |
| A parent can read them, other students cannot | `GET /api/tutor/log` answers 403 unless the account is in `PARENT_USERS` |
| The photo is redrawn smaller without its location data, passed on, not kept; terms from the cards are saved | `study/photo.ts`, `server/src/app.ts` (`cards`), `cardsSummary` |
| Progress is sent nowhere | the only requests the app makes are to `/api/tutor/*` (`tutor/api.ts`), and none carries it |

The tutor's question box now says "Your questions and the answers are saved, and a parent can read them." The Problem box
on the Ask page says the same of the problem and the class.

The SAT sentence says nothing about where the questions come from: `ld.worksheet` was four problems from a class handout.
(Since 2026-12-26 its four are our own.)

The report shows the text before it is copied: the last page she had open other than Home, Settings and About
(`src/about/lastPage.ts`, memory only), a "Last problem" link when that page is not the problem itself (on a phone the way
to About passes the module page), the version, the browser and the window size. In a set or a review the link comes from
the unfinished attempt, so a set's problem that is already finished has none. Nothing is sent.

The licence notices are `src/about/licences.txt`, written by `node scripts/licences.mjs` from node_modules (49 packages and
the fonts) and loaded only when opened. Run it again after adding or removing a browser dependency; a test fails if a
package from `package.json` is missing. KaTeX's fonts are under the SIL Open Font License, not MIT as the punch list
says (read from the font files' own name table), so that text ships now.

The version is the commit's first seven characters: `deploy.yml` passes `VITE_COMMIT` to the Docker build and
`src/appInfo.ts` reads it. A build without it says "local build". For the Android build set `VITE_COMMIT` in the shell.

**Store edition.** The same page says it has no account and no tutor. This branch has no `src/ads`, so the page says nothing
about ads. **Before the store app is published:** add what the ads send to `About.tsx` ("What stays on this device" and
"What else uses the internet"), and set `STORE_CONTACT` in `src/appInfo.ts`. It is empty, so "Report a problem" is hidden
there: it would lead nowhere.

**Titles and focus (14).** `src/components/PageAnnouncer.tsx` sets the tab's title from the page's own heading and, after a
move to another page, puts focus on that heading. Not on the first load, not in a problem, set or review problem, not when
the page focused something itself or a dialog is open, and not once she has pressed a key while a page was loading. Home
and its class and unit links count as one page. Welcome's two steps and its hand-over to Home move focus too.

**Dialogs (11).** `BottomSheet` holds Tab and Shift+Tab and brings focus back from the page behind, except from another
dialog on top.

**Set sizes (12).** The two hidden-radio groups (`Home.tsx`, `Review.tsx`) show keyboard focus.

**Smaller things.**
- Tap targets: everything found by a search for `min-h-8/9/10` and small icon buttons is 44 px. The phone composer's status
  row stays 36 px tall so the problem keeps its room over the keypad; its three buttons take taps 4 px above and below
  themselves (`TALL_TAP` in `Stuck.tsx`). Links inside a sentence are left as they are.
- The Sandbox is out of Home and the navigation in both editions. Its route stays.
- The class row is a group of toggle buttons (`aria-pressed`) instead of tabs without panels. All are in the Tab order;
  the arrow keys no longer move between them.
- "Family PIN" is "PIN", the refused-account page has the app's name, chemistry blurbs no longer end in "Chapter 7."
- The backup is `math-science-trainer-backup-<day>.json` (store: `high-school-helper-backup-...`) and the page says what it holds
  and what it does not.
- Settings: "Where a problem shows calculator steps, they use the keys of this model." and progress "is not sent anywhere",
  with the tutor named as the exception.

## Inter: not bundled yet

No variable Inter woff2 is on this machine (searched every node_modules under C:\work, Program Files, the Python, R and
editor installs; Android Studio has only static Regular and SemiBold OTF files, and the app uses 400 to 700). index.html
and the CSP still name Google, and the About page says so. To switch:

1. Put the variable latin file (weights 100 to 900) at `src/fonts/inter-latin-wght-normal.woff2`. It is
   `files/inter-latin-wght-normal.woff2` in the npm package `@fontsource-variable/inter`.
2. `src/index.css`: `@import "./fonts/inter.css";` under the tailwind import (the `@font-face` is ready, with swap).
3. `index.html`: replace the two preconnects and the stylesheet link with
   `<link rel="preload" href="/src/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />`
   (Vite rewrites it to the hashed file).
4. `nginx.conf`: drop `https://fonts.googleapis.com` from `style-src` and `https://fonts.gstatic.com` from `font-src`, and
   the two comment lines that explain them.
5. `src/appInfo.ts`: `FONT_FROM_GOOGLE = false`.

`src/fonts/inter.test.ts` fails while these disagree. The font's licence is already in the notices.

## Found on the way

- **Fixed after the review: personal details the tutor server had removed could still go out.** `redactPersonal` cleaned the
  question being asked, but on a problem page the earlier questions were replayed from the log uncleaned (`server/src/app.ts`).
  Both branches now clean them. The new test also showed that a phone number followed by a full stop was never removed
  (`server/src/validate.ts`); it is now, and digits that belong to a decimal are still left alone. The parent's log keeps what
  she typed. The About page makes no promise about the removal, because it catches only emails and formatted phone numbers.
- **Fixed after the review: fractions in the preview of an interval or a set** came out as "rac" and digits: `ratToLatex` in
  `src/notation/rational.ts` had one backslash where a string needs two. `rational.test.ts` reads the previews with KaTeX.
- `Settings.tsx`, the parent's Tutor card, still says "Questions she asked" (item 4, not on this list).

## Tests

With `node node_modules/vitest/vitest.mjs run <paths> --maxWorkers=2`. After the review's fixes (the quests' unit, the About and
Ask wording, the last problem in a report, a missing start date), each fix with a test that failed first:

- WelcomeFamily, quests.test, store.test, src/about, About, AskAnything: 6 files, 73 tests, all passed.
- components/quests, rewards, path, juice, monsters, StepGuide, NavRail, TabBar; src/store, src/tutor; the other session tests
  but breaks, combo and own; Home, HomeToday, Welcome, StoreAbout, SetPage, MenuLayout, Monsters, StoreMonsters, Progress,
  Review, TutorLog, App: 56 files, 483 tests, all passed.
- `npm run typecheck`: passed.

Before those fixes, for the rest of the branch:

- Everything that mounts Home or the shell (App, About, StoreAbout, HomeToday, MenuLayout, Monsters, StoreMonsters, SetPage,
  AskAnything, Progress, attemptResolves, TutorPanel, NavRail, TabBar, StepGuide, components/juice, quests, rewards, path):
  29 files, 237 tests, all passed.
- Everything around the changed components (flows: DesktopProblem, GuidedMode, PhoneComposer, PhoneScreen, ProblemFrame,
  TabletLayout, ptableGating, MathKeypadFlows; Review, Grapher, OwnProblem, Problem, ProblemResume, Module, Study, Welcome,
  WelcomeFamily, Home, StoreAbout, BottomSheet, ComposerVerdict, WorkedExample.figures, components/scratch, monsters, grapher,
  src/about, src/fonts): 36 files, 272 tests, all passed.
- `npm run typecheck`: passed (two runs in all).
- One production build into a temporary folder with `VITE_COMMIT` set: built, the version is in the bundle, the notices are a
  chunk of their own (50 kB, 8 kB compressed).

Not run: the whole suite, the Docker build, a browser or a screen reader. Worth a look by hand: Welcome and About on a phone,
the phone composer's three buttons, and focus after navigation with TalkBack or VoiceOver.
