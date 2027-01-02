# The look of the two layouts: the phone's, then the tablet's and the web's (January 2027)

The owner, after the first test version on his own phone: "the app looks too plain on the phone version and too busy on the
home screen. rethink the design for the phone version specifically."

What was wrong, measured on a 375 x 812 screen with three weeks of practice in it:

- Home was 4,249 px long, more than five screens: today's goal, Start a set, the quests, three mistake cards, the class
  buttons, weak spots, eleven unit buttons in a row that scrolls sideways, the unit review, the unit's header, the whole
  path, the list of topics, a link. Nothing on it was more important than anything else.
- Every page was the same white card with a thin outline on white. The one filled thing on Home was the button.
- Six tabs, so "Monsters" needed a fitting rule of its own on a 360 px phone.

## What the phone layout has now

The phone layout (below 840 px, `components/useBreakpoint.ts`) was made first. The tablet layout got the same look the
next day, in its own arrangement: the section after this one.

- **Five tabs** (`components/navItems.tsx`): Home, Practice, Monsters, Progress, More. The grapher, the study sets,
  Settings and About are rows of the More page (`pages/More.tsx`).
- **Home is today** (`/`): the app's mark and name; one card in the primary colour with the class she practises (a tap
  opens the list of classes), today's goal ring, the streak, the week, and the one main action, "Start a set", in gold;
  what she can pick up again; her unit in a few lines with the way to Practice; the day's quests; her open mistakes as a
  row of three monsters. About a screen and a half.
- **Practice is the class** (`/c`, `/c/:class/:unit`): the class and the unit on one card, each a row that opens its
  list as a sheet (the units with how much of each is solid); weak spots and the unit review as two tiles; then the path
  and the topics as before.
- **The welcome pages** start with the same card in the primary colour and the app's mark; each class has its picture.
- **Colour comes from the palette the app had** (`index.css`): the primary colour as a block, gold for the main action
  on it, soft tints (navy-50, gold-100, coral-100) in place of outlines, and a picture in a coloured square for each
  class and each row (`components/today/icons.tsx`). A chest's colour theme still changes the primary colour everywhere,
  the card included.

## The tablet and web layout: the same look, its own arrangement

The owner, asked whether one design should serve both: "maintaining a phone optimized version is going to give a better
experience and optimizing for the two experiences web/tablet and phone should be the way forward". So: two layouts, one
look. A window of 840 px and more keeps what a wide screen is good at, the rail and Home with today beside the class,
and is built from the same parts as the phone's two pages.

What was wrong there, on a 1180 x 820 window: three filled buttons in one view ("Start a set", "Practice weak spots",
"Start the review"), white cards with thin outlines, a paragraph about the app above the day's goal, and eleven unit
buttons in a row that scrolled sideways behind a scroll bar.

- **The rail** (`components/NavRail.tsx`): the app's own mark on top (it goes Home); the current page's pill is filled
  with the primary colour, like the phone's tab.
- **Left column, today** (`pages/Home.tsx`, `todayPart`): the app's name, then the same card in the primary colour as
  the phone's (the class's name, the goal ring, the streak, the week, "Start a set" in gold; here also the line about
  rest days saved), the link to one problem step by step, what she can pick up again, the quests on their gold tint and
  her open mistakes as a row of three monsters on their coral tint.
- **Right column, the class** (`classPart`): the classes as tiles with their pictures, one click each (all in one row
  where the column is wide, two by two where it is not); the unit as one row that opens the list of units, each with
  how much of it is solid (a dialog in this layout, a sheet on a phone; it opens at her unit, and the list scrolls
  under its title); weak spots and the unit review as two tiles; then the path under its progress bar, and the topics.
- **One main action** here too: the gold button. "Resume", "Continue" and the rest are outlined.
- **Progress** has its four numbers on the card in the primary colour, four in a row; **Monsters** has the coral band
  for the tally. The welcome pages had the look already.

Not changed in either layout: the pages of a problem and of a set, the grapher, the study sets, Settings.

## Rules kept

- One main action on Home. Everything else there is outlined or a quiet row.
- Navy text on gold and on coral, white on the primary colour: the contrast rules at the top of `index.css`.
- The card's light discs are its own background: no layer of its own, so a sheet opened from inside it lies over the
  tab bar.
- A list of choices (classes, units) is a sheet with `aria-pressed` buttons, as the rows of buttons were.

## Left out on purpose

- The line about rest days saved is not on the phone's Today card (it is on the tablet's).
- The paragraph that says what the app is stands on the welcome page and on About, no longer on Home.
- The ground stays white. A tinted ground would need every sticky strip and both safe-area bands changed with it.
