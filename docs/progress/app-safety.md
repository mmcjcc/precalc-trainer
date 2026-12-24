# App safety: nothing she did is lost

Built 2026-12-24 on branch `app-safety` from the production-readiness plan (parts A1 to A8, one item of A10, and C1).
Changed the same day after two reviews (22 findings; the sections below describe the result).
Not built, on purpose: A9, a copy of the progress on the home server.

A finished problem, XP, a goal or streak day, a study set and a monster must survive two open tabs, a wrong clock, an
older backup, a full or damaged storage, a new version of the app, and a screen that crashes. When something does go
wrong, the screen says what happened to her work and what to do next.

## Where things are

| Part | Files |
|---|---|
| Error boundaries | `src/components/ErrorBoundary.tsx`, `ErrorScreens.tsx`; `src/main.tsx` (whole app), `src/App.tsx` (one page, and each layer around it), `src/pages/flows/ProblemGuard.tsx` (one problem) |
| Errors in a tap or a promise | `src/components/crashNotice.ts` |
| The app does not start at all | `public/start-check.js`, loaded by `index.html` before the app |
| Files that do not load | `src/lazyRetry.ts` (`lazyRetry` for pages, `importWithRetry` for anything else) |
| Two tabs, full or damaged storage | `src/store/storage.ts` (its header explains the protocol), `syncTabs` / `transacted` / `bootStore` in `src/store/index.ts` |
| One progress out of two | `src/store/merge.ts`, used by the backup import and by the tabs |
| What the counters hold | `src/store/ledger.ts` |
| Changes of the saved shape | `src/store/migrations.ts` (empty; says how to add a step) |
| Progress as text when the app is down | `src/store/rescue.ts` |
| Not saving: the fixed line | `src/components/SaveNotice.tsx` on Home and Progress |
| nginx | `nginx.conf` (cache map), `deploy/smoke.sh` |
| Ranking sets on demand | `src/content/modules/periodic/facts.ts` |

## How two tabs share the storage

Every store action (1) takes in what other tabs saved, (2) changes that, (3) saves it, in one synchronous go. A write
therefore contains all that was stored before it, so the other tab can take the stored slices as they are. New events, a
compaction, a reset, a replace import and a deleted study set all travel this one way, without tombstones.

`pct.sync` is written last and proves it: which tabs' writes the writer had seen, and what each slice looked like. When
the proof fails, the two sides are merged event by event instead:

- a write of this tab failed (full disk);
- two tabs wrote in the same instant, and any mix of the two is stored;
- a tab with an older build wrote (it keeps no record). Its writes are noticed before this tab's next change, 0.4 s later,
  or when the tab is shown.

Each merge first asks what is counted already. An old event moves from the log into the weekly counters, so it must never
be in both, and the two keys can come from two writers. The counters therefore carry a note (`ledger.ts`): "every event
before this time is in here, except these". It is a week with no problem types in `pct.weekly`, so it travels with the
counters into backups, and an older build passes over it. If an older build folds more events in, the note no longer fits
the sum of the counters and is void; then the rewards' `foldedThrough` stands in for it.

A tab that takes the stored slices writes nothing, so two tabs cannot answer each other for ever.

- `meta.epoch` goes up with a reset and a replace import. It only matters in a merge: the side with the higher one stands,
  and work the other side did after that moment (`epochAt`) is added to it. `pct.sync` holds a copy. If both are lost, the
  epoch is unknown and the two sides are merged. A new epoch is saved together with the new log or not at all.
- A start that finds the study sets or the settings unreadable says so in `pct.sync` (`lost`). A tab that was open before
  still has them and puts them back.
- The open problem stays one per device, last writer wins, but each tab keeps its own on screen. The same problem open in
  two tabs is one problem: lines appear in both, and finishing it in one closes it in the other, with a card that says so.
  A different problem in the other tab gets a toast.
- Settings follow the other tab, except test mode: a timed review there must not make this tab's problems timed.
- The log, the counters, the streak and the rewards are written all or none. The open problem is cleared from storage only
  when its finish is in the saved log.

**A new action needs nothing special**: write it as if its tab were the only one. New events go through `logged(...)`.
A direct `useStore.setState` takes in the other tabs' work first as well.

## Where the plan's rules changed

- **A4.** No `pct.rev` counter and no merge on every change. Merging needs a mark for every deletion; reading before writing
  does not. The merge is still there for the cases above. An epoch for a compaction is not needed.
- **A5, folded mark.** The plan sets `foldedThrough` back to `now - 60 days`. The problems kept for mastery are still in the log
  and were already counted into the monsters, so three old clean problems could squash a monster twice. Now the mark moves
  back only to the new event's own time, and what was folded is marked `folded` (`makeRoomAt`). It is checked at every
  event, not only at a start, so it also works in a tab that stays open while the clock is corrected.
- **A5, when not to fold.** The plan looks at the newest event. One problem finished under the wrong date would have defeated
  that. Now a start folds only if she worked on some earlier day in the last 60 days, or if the start before that noted
  the gap was on an earlier day.
- **A5, a clock that is behind.** Work under an old date is named in the counters' note as not counted, so it counts once.
- **A5, day streak.** `pct.streak` had the same fault: one finish under a wrong date replaced a 12-day streak with 1. The run
  that a gap ended is now kept (`streak.before`) and goes on when the date is right again.
  One day off for one problem (a time zone) does not end a run of a week or more either, and does not add to it twice.
- **A6.** The plan folds the file up to this device's mark. The other direction doubled too: a file from a device that has
  folded *more* than this one (the phone's new backup into a computer not opened for a week). Now both sides are folded to
  the later of the two marks, then merged. And an old problem that is among the last five of its type stays in the log, or
  a type practised only on the other device would lose its mastery.
- **A6, streaks.** Two runs of days that touch are one streak (nine days on one device and today on the other are ten).
- **A2, graphs.** The graph library is retried but never reloads the page: she may be looking at a problem she just finished,
  and a reload would start it over. The graph has a button to try it again.
- **A2, the automatic reload.** It is the error screen that reloads, not the loader: the screen is there only while she is
  waiting for that page. Once per page (`sessionStorage`, `pct.reloadedFor`) until that page has loaded, however long the
  failures take. Every reload, by itself or by a button, first asks whether the server answers; without an answer nothing
  is reloaded and the pages that work stay.
- **A2, stylesheets.** Vite's loader asks for a stylesheet once and then goes on without it. `lazyRetry` asks again, and
  shows the page only when it is there.
- **A1, a broken problem is closed at once** when its card appears, so no way out of it leads back in. In a set or a review
  the card's Home also skips it. A problem that cannot be made there can be skipped too.
- **A2, unsaved work.** No automatic reload while this device cannot save. The screen asks her to copy her progress first.
- **A7, read-only.** If the saved progress cannot be brought into the app at all, it is treated as a newer schema's: nothing
  is written. Before, the empty defaults would have been written over it.

## What she sees

| When | Words |
|---|---|
| A problem's screen fails | "This problem hit a snag. It is not your work ...", **Another one like it** (or **Skip it** in a set or review), **Home** |
| A problem in a set or review cannot be made | The same card, "the app could not make this problem", **Skip it**, **Home** |
| A page fails | "This page hit a snag. Your work is saved on this device.", **Reload**, **Home**, **Copy my progress** |
| The whole app fails | "Something went wrong ...", **Reload**, **Go to Home**, **Copy my progress** |
| A file does not load twice | One reload, then "Could not load this page. Check the connection, then try again.", **Try again**, **Home**. Offline it says so |
| Reload without a connection | "There is no connection to the app right now, so this page was not reloaded." |
| A tap fails | Toast, at most one in 8 s: "That did not work. Your work so far is still here. Try again, or skip this problem." |
| A graph does not load | "This graph could not be loaded. Your work is not affected.", **Try the graph again** |
| The app does not start | "The app could not start. Your work is saved on this device.", **Reload**, **Show my progress as text** (after 20 s without an error: "is taking long to start") |
| Confetti, sounds, toasts or the keypad fail | Nothing. With the keypad gone, math boxes use the phone's keyboard until the next page |
| An import does not fit | "The backup is open on this page, but it is not saved on this device yet ..." |
| The problem was finished in another tab | "You finished this problem in another tab. It is saved and counted once." |
| Another problem is open in another tab | Toast: finish this one before you close or reload this tab |
| Storage full or blocked | Toast, and a fixed line on Home and Progress: "Not saving on this device. Export a backup." Then "Saving works again." |
| A slice cannot be read | Toast: a copy is kept, do not clear this site's data, import a backup and choose Merge |
| A newer build saved the progress | "This page is not saving. Your progress on this device is safe ... Reload" |
| A bad problem link | Toast on Home: "That problem link did not work." |

"Copy my progress" is a backup file as text; Import on the Progress page reads it.

## Storage keys added

`pct.sync` (above), `pct.bad.<slice>` (one copy of an unreadable slice, never deleted by the app). In `pct.meta`: `epoch`,
`epochAt`, `epochUnknown`, `foldAfter`, `askedPersist`. In `pct.rewards`: `countedThrough`. In `pct.weekly`: the note, a key
that starts with `counted `. In `pct.streak`: `before`. On an event: `folded`. `SCHEMA_VERSION` stays 1: all are optional and
older builds ignore them. When the disk is full, finished tutor threads go first, then scratch pads of other problems.

## C1: ranking sets on demand

The 31,348 sets of the periodic-trends module were built when the app started. Now one list (property and scope) is built
the first time a problem needs it. Each pair is compared once, so the largest list took under 0.1 s on a busy laptop, and no
idle warm-up is needed. `facts.test.ts` holds hashes taken from the old table and from 200 old problems.

## Tests

- `src/store/tabs.test.ts`: two tabs, one case each. The first is the plan's reproduction (seven problems, two kept).
- `src/store/safety.test.ts`: clock, backup and storage cases, with the plan's reproductions.
- `src/store/oldBuild.test.ts`: a tab with the build from before, lost slices, an import that does not fit, wrong dates: the
  reviewers' cases. 24 of its first 27 failed before the fixes.
- `src/store/tabs.property.test.ts`: random sequences in two tabs against the same actions in one, with late and lost storage
  events, full disks, same-instant writes (a start that folds among them), days passing, resets and imports. 30 sequences by default;
  `TAB_RUNS=2000 TAB_SEED=1` for a longer hunt.
- `src/store/testTabs.ts`: the simulated browser both use.
- `src/lazyRetry.test.tsx` (with Vite's own loader), `src/pages/Safety.test.tsx`, `src/components/crashNotice.test.ts`,
  `src/components/Graph.load.test.tsx`, `src/startCheck.test.ts`: the screens. `src/content/modules/periodic/facts.test.ts`: C1.

Run against the old store, 41 of the first 44 store tests failed (seven done, two kept among them).

700 random sequences passed on the final code (`TAB_SEED=1`; 2500 just before the last small change to the study sets), and so did 60 random sequences beside the real store of the build before this one.

## Limits

- Mastery can be paid twice, in one tab as well: when the first problems of a mastered type are folded before the type's
  mastery is, the next problem completes the window again and pays its 100 XP once more. Older than this change.
- A tab still running the build from before this one can write its old log over. An open new tab puts the work back; if only
  the old tab is open, nothing can. It ends with that tab's next reload.
- Study sets and settings changed in two tabs at the same instant: one change wins per set, and one for the settings.
- Two devices that did *different* old problems of one type in one week keep the larger count, not the sum (as before).
- Not checked: a real browser with two tabs, a phone, and nginx itself (no Docker here; `deploy/smoke.sh` checks it in CI).
