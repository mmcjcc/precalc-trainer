# The phone layout's look (January 2027)

The owner, after the first test version on his own phone: "the app looks too plain on the phone version and too busy on the
home screen. rethink the design for the phone version specifically."

What was wrong, measured on a 375 x 812 screen with three weeks of practice in it:

- Home was 4,249 px long, more than five screens: today's goal, Start a set, the quests, three mistake cards, the class
  buttons, weak spots, eleven unit buttons in a row that scrolls sideways, the unit review, the unit's header, the whole
  path, the list of topics, a link. Nothing on it was more important than anything else.
- Every page was the same white card with a thin outline on white. The one filled thing on Home was the button.
- Six tabs, so "Monsters" needed a fitting rule of its own on a 360 px phone.

## What the phone layout has now

Only the phone layout (below 840 px, `components/useBreakpoint.ts`) changed. The tablet layout keeps its rail, and Home
with today and the class side by side.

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

## Rules kept

- One main action on Home. Everything else there is outlined or a quiet row.
- Navy text on gold and on coral, white on the primary colour: the contrast rules at the top of `index.css`.
- The card's light discs are its own background: no layer of its own, so a sheet opened from inside it lies over the
  tab bar.
- A list of choices (classes, units) is a sheet with `aria-pressed` buttons, as the rows of buttons were.

## Left out on purpose

- The line about rest days saved is not on the phone's Today card (it is on the tablet's).
- The ground stays white. A tinted ground would need every sticky strip and both safe-area bands changed with it.
