/**
 * The passages behind the Transitions questions, for the SAT items and the class lesson (language.ts says how they work).
 *
 * `right` holds the words a reader accepts for the passage, and `never` the words that could also be defended, so they are
 * never offered as wrong. The program draws one right word and one word from each of three other families. Contrast and
 * concession count as one family here: a passage that takes "However" often takes "Even so" as well.
 */
import type { Rng } from '../../../rng'
import type { LanguageFrame } from './language'
import type { SatLevel, SatPool } from '../../types'

export type Relation = 'contrast' | 'cause' | 'example' | 'addition' | 'sequence' | 'similarity' | 'restatement' | 'concession' | 'sametime' | 'emphasis' | 'last'

export interface TransitionFrame extends Pick<LanguageFrame, 'key' | 'v' | 'pool' | 'level' | 'text'> {
  /** 'pick': two or three sentences, class level. 'link': the test's. */
  kind: 'pick' | 'link'
  relation: Relation
  right: readonly string[]
  /** Relations to draw the wrong words from. */
  wrong: readonly Relation[]
  never?: readonly string[]
  /** How the ideas really connect, to stand after "but": "the sentence with the blank ...". */
  link: string
}

/** What each family says, for the reasons. `does` follows a word in quotation marks. `wrong`: the words offered as wrong choices. */
const FAMILY: Record<Relation, { slip: string; does: string; wrong: readonly string[] }> = {
  contrast: { slip: 'rw_transition_contrast', does: 'sets one point against another', wrong: ['However,', 'By contrast,', 'On the other hand,', 'Nevertheless,'] },
  concession: { slip: 'rw_transition_concession', does: 'admits one point and then turns against it', wrong: ['Even so,', 'That said,'] },
  cause: { slip: 'rw_transition_cause', does: 'introduces a result', wrong: ['As a result,', 'Consequently,', 'Therefore,'] },
  example: { slip: 'rw_transition_example', does: 'introduces one case of a wider claim', wrong: ['For example,', 'For instance,'] },
  addition: { slip: 'rw_transition_addition', does: 'adds one more point on the same side', wrong: ['Furthermore,', 'Moreover,', 'In addition,'] },
  sequence: { slip: 'rw_transition_sequence', does: 'introduces the next thing in time', wrong: ['Next,', 'Afterward,'] },
  similarity: { slip: 'rw_transition_similar', does: 'says that two things are alike', wrong: ['Similarly,', 'Likewise,'] },
  restatement: { slip: 'rw_transition_restate', does: 'says the same thing again in other words', wrong: ['In other words,', 'That is,'] },
  sametime: { slip: 'rw_transition_sequence', does: 'introduces something that happens at the same time', wrong: ['Meanwhile,'] },
  emphasis: { slip: 'rw_transition_addition', does: 'backs up the point before it with a stronger one', wrong: ['In fact,', 'Indeed,'] },
  last: { slip: 'rw_transition_sequence', does: 'introduces the last of several steps', wrong: ['Finally,'] },
}

/** "Instead" says more than its family does. */
const doing = (word: string, relation: Relation) => (word === 'Instead,' ? 'puts one thing in the place of another' : FAMILY[relation].does)
const bare = (word: string) => word.replace(/,$/, '')

/** The words that may stand as wrong choices beside this passage, by relation. */
export function wrongWords(f: TransitionFrame): { relation: Relation; words: string[] }[] {
  return f.wrong
    .map((relation) => ({ relation, words: FAMILY[relation].wrong.filter((w) => !f.never?.includes(w) && !f.right.includes(w)) }))
    .filter((g) => g.words.length > 0)
}

/**
 * How often a family is taken as a wrong one, beside the others that a passage allows. Without weights, a similarity or a
 * restatement was hardly ever right when it was offered and a step or a further point was right half of the time, and
 * someone who knew that got half of the test without reading. Fitted to the list (language.test.ts measures it).
 */
const WEIGHT: Record<Relation, number> = {
  contrast: 0.75, concession: 1, cause: 1.5, example: 0.75, addition: 2, sequence: 1, similarity: 1, restatement: 0.5, sametime: 1.5, emphasis: 0.75, last: 0.75,
}
/** How often a word that turns against the sentence before is a concession: seldom, because few passages need one as the right word. */
const CONCESSION = 1 / 6

type Family = ReturnType<typeof wrongWords>[number]

/** Three families, each by its weight. Three different mistakes when there are enough: "Next", "Meanwhile" and "Finally" name the same one. */
function drawFamilies(groups: readonly Family[], rng: Rng): Family[] {
  const drawn: Family[] = []
  while (drawn.length < 3 && drawn.length < groups.length) {
    const left = groups.filter((g) => !drawn.includes(g))
    const fresh = left.filter((g) => drawn.every((d) => FAMILY[d.relation].slip !== FAMILY[g.relation].slip))
    const from = fresh.length > 0 ? fresh : left
    let at = rng.next() * from.reduce((sum, g) => sum + WEIGHT[g.relation], 0)
    drawn.push(from.find((g) => (at -= WEIGHT[g.relation]) < 0) ?? from[from.length - 1]!)
  }
  return drawn
}

/** One question from a passage: the right word, and three wrong ones from three families. */
export function transitionQuestion(f: TransitionFrame, rng: Rng): LanguageFrame {
  const right = rng.pick(f.right)
  const wrong = drawFamilies(wrongWords(f), rng).map((group) => {
    const relation: Relation = group.relation === 'contrast' && rng.chance(CONCESSION) ? 'concession' : group.relation
    const text = rng.pick(relation === group.relation ? group.words : FAMILY.concession.wrong)
    return { relation, text, slip: FAMILY[relation].slip, why: `"${bare(text)}" ${FAMILY[relation].does}, but ${f.link}.` }
  })
  if (wrong.length < 3) throw new Error(`${f.key}: fewer than three families of wrong words`)
  return {
    key: f.key, v: f.v, pool: f.pool, kind: f.kind, level: f.level, text: f.text, right,
    wrong: [wrong[0]!, wrong[1]!, wrong[2]!],
    solution: [
      'Leave the blank out, and say in your own words what that sentence does after the ones before it.',
      `Here ${f.link}.`,
      `"${bare(right)}" ${doing(right, f.relation)}, and that is the link between these ideas.`,
    ],
    shape: { right: f.relation, all: [f.relation, ...wrong.map((w) => w.relation)] },
  }
}

const CAUSE = ['As a result,', 'Consequently,', 'Therefore,'] as const
const MORE = ['Furthermore,', 'Moreover,', 'In addition,', 'Additionally,'] as const
const CASE = ['For example,', 'For instance,'] as const
const STEP = ['Next,', 'Afterward,'] as const

type Tail = [link: string, text: string, more?: { v?: number; right?: readonly string[]; wrong?: readonly Relation[]; never?: readonly string[] }]
const family = (relation: Relation, right: readonly string[], wrong: readonly Relation[]) =>
  (key: string, kind: 'pick' | 'link', pool: SatPool, level: SatLevel, ...[link, text, more]: Tail): TransitionFrame =>
    ({ key, v: 1, pool, kind, level, relation, right, wrong, link, text, ...more })

const contrast = family('contrast', ['However,'], ['addition', 'cause', 'example', 'similarity'])
const cause = family('cause', CAUSE, ['contrast', 'example', 'restatement', 'similarity'])
const example = family('example', CASE, ['contrast', 'sequence', 'cause', 'last'])
const addition = family('addition', MORE, ['contrast', 'example', 'restatement', 'cause'])
/** Two kinds of things side by side: a word of time is plainly wrong there. */
const SIDE_BY_SIDE = { wrong: ['addition', 'cause', 'example', 'sequence'] } as const
// "In addition" could be defended between two steps, and "Moreover" could not.
const step = family('sequence', STEP, ['contrast', 'addition', 'example', 'emphasis'])
const sequence: typeof step = (key, kind, pool, level, link, text, more) => step(key, kind, pool, level, link, text, { never: ['In addition,'], ...more })

// "In addition" can nearly always be defended between two things that are alike, so it is never offered there.
const similarity = family('similarity', ['Similarly,', 'Likewise,'], ['contrast', 'cause', 'example', 'restatement', 'sequence'])
// What is said again often follows from the sentence before, and "In fact" often fits: no word of result or emphasis.
const restatement = family('restatement', ['In other words,', 'That is,'], ['contrast', 'example', 'similarity', 'sequence'])

const CONTRAST: readonly TransitionFrame[] = [
  contrast('trn-dry-plateau', 'link', 'test', 1, 'the sentence with the blank finds water where the maps showed none',
    'Old maps can shape what people think of a place for a very long time. The first printed maps of the high plateau show it as dry and empty, without a single spring or stream. ______ archaeologists have since uncovered long stone canals there that were once fed by springs.'),
  contrast('trn-beech-leaves', 'pick', 'practice', 1, 'the sentence with the blank tells of trees that do the opposite of most others',
    'In January it is easy to pick out certain trees from far away. Most broad-leaved trees in cool forests drop their leaves in autumn and stand bare until spring. ______ young beech trees often keep theirs, dry and pale brown, until the new buds open.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'However,'] }),
  contrast('trn-wooden-ceiling', 'pick', 'practice', 1, 'the sentence with the blank names what the architects chose in place of the stone vault',
    'What pleases the eye does not always please the ear. The architects of the new concert hall decided against a stone vault like the one in the old hall, because its echo had blurred quick passages of music. ______ they hung a ceiling of curved wooden panels.',
    { right: ['Instead,'], wrong: ['similarity', 'restatement', 'example'] }),
  contrast('trn-fresco-tempera', 'link', 'test', 2, 'the sentence with the blank describes a way of painting that works differently',
    'Two old ways of painting look alike from a distance. A fresco painter brushes color onto wet plaster, and as the plaster dries, the color becomes part of the wall. ______ a painter who works in egg tempera starts with a dry surface and relies on egg yolk to hold the color in place.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'On the other hand,', 'However,'] }),
  contrast('trn-decorator-crabs', 'pick', 'practice', 2, 'the sentence with the blank tells of an animal that protects itself in a different way',
    'Many small sea animals that live among hungry fish depend on speed to stay alive. ______ decorator crabs depend on a costume. They fasten bits of sponge and seaweed to the hooked hairs on their shells and keep still. A fish may swim right past one.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'However,'] }),
  contrast('trn-curved-wingtip', 'pick', 'practice', 1, 'the real flights showed the reverse of what the first tests had suggested',
    'A small change in the shape of a wing can matter a great deal. Tests on a small model suggested that the new curved wingtip would slow the plane down at takeoff. ______ when pilots flew the full-size plane, it left the ground sooner than before and used less fuel.'),
  contrast('trn-glass-recipes', 'pick', 'practice', 2, 'the sentence with the blank tells of a man who published what others kept secret',
    'For centuries the glassmakers of Murano, near Venice, guarded their recipes closely. ______ in 1612 a priest named Antonio Neri published a whole book on the making of glass, which anyone who could read it was free to use. An English translation came out in 1662.',
    { right: ['However,', 'Nevertheless,'] }),
  contrast('trn-ocean-gyres', 'link', 'test', 2, 'the sentence with the blank describes a place where conditions are the opposite',
    'Far from land, in the middle of the great ocean currents, the surface water holds few nutrients, and little can grow there. ______ along some coasts, cold water rises from below and brings up enough nutrients to feed thick forests of kelp.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'On the other hand,', 'However,'] }),
  contrast('trn-bridge-piers', 'link', 'test', 1, 'the account books go against what historians had believed',
    'Who paid for a bridge can say a lot about who needed it most. For a long time historians believed that the king alone had paid for the old stone bridge. ______ the account books of the parish show that wool merchants paid for four of its six piers.'),
  contrast('trn-copper-bronze', 'pick', 'practice', 1, 'the sentence with the blank describes a metal that behaves differently',
    'Two metals that look much alike may be good for very different jobs. Pure copper carries heat and electricity very well, but a thin bar of it bends easily in the hand. ______ bronze, which is copper mixed with a little tin, is harder and keeps its shape under a heavier load.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'However,', 'On the other hand,'] }),
  contrast('trn-night-flight', 'link', 'test', 1, 'the sentence with the blank tells of birds that travel at the opposite time of day',
    'The best hours for a long flight depend on how a bird flies. Most songbirds travel on clear nights, when the air is cooler and calmer than it is by day. ______ broad-winged hawks travel by day, because they glide on warm air that rises from the sunlit ground.',
    { ...SIDE_BY_SIDE, right: ['By contrast,', 'On the other hand,', 'However,'] }),
  contrast('trn-iron-tower', 'link', 'test', 2, 'the sentence with the blank reports a success that the artists had not expected',
    'In 1887 a group of well-known French artists published a protest against the iron tower that was about to rise in Paris. They called it useless and ugly. ______ the Eiffel Tower drew huge crowds from the start, and it is now one of the best-known buildings in the world.',
    { right: ['However,', 'Nevertheless,'] }),
]

const RESULT: readonly TransitionFrame[] = [
  cause('trn-tambora', 'pick', 'practice', 2, 'the sentence with the blank tells what the haze led to',
    'When the volcano Tambora erupted in 1815, it threw huge amounts of sulfur gas high into the air. There the gas formed a thin haze that weakened the sunlight for many months. ______ the summer of 1816 was unusually cold in New England and western Europe.'),
  // sat-rw.md 3.6: "Later" and "Subsequently" could be defended here, so no word of time or addition is offered.
  cause('trn-late-fees', 'link', 'test', 1, 'the sentence with the blank tells what happened because the fees were gone',
    'A small fee can keep people away. Many families had stayed away from the city library for fear of its late fees. Last fall the library stopped charging them on children\'s books. ______ children borrowed a third more books over the next six months.',
    { v: 2, right: ['As a result,', 'Consequently,'] }),
  cause('trn-cordgrass', 'link', 'test', 2, 'the sentence with the blank tells what the glands make possible',
    'Few plants can live at the edge of the sea. Salt water kills most grasses, because it draws the water out of them. Cordgrass, however, has tiny glands in its leaves that push the extra salt out. ______ it can grow in marshes that the sea floods twice a day.',
    { right: ['As a result,', 'Consequently,', 'Therefore,', 'Thus,'] }),
  cause('trn-yellow-newspapers', 'link', 'practice', 1, 'the sentence with the blank tells what the acid has done to the paper',
    'A book from 1700 is often in better shape than a paper from 1900. In the second half of the 1800s, most newspapers changed to cheap paper made from wood pulp, which slowly turns acid as it ages. ______ many old newspapers have become yellow and break at a touch.',
    { never: ['For example,', 'For instance,'], wrong: ['contrast', 'restatement', 'similarity'] }),
  cause('trn-leaking-pipes', 'pick', 'practice', 1, 'the sentence with the blank tells what the new pipes achieved',
    'Water that is lost under a street is easy to forget, because nobody sees it. The pipes under the old part of town had leaked for years. Last spring the water company replaced nearly all of them. ______ less water was lost this year than in any of the past forty.',
    { right: ['As a result,', 'Consequently,'] }),
  cause('trn-dry-mountains', 'link', 'test', 2, 'the sentence with the blank tells what astronomers do because of the vapor',
    'Not every kind of light reaches the ground. Water vapor in the air blocks much of the infrared light that comes from space, and most of that vapor lies in the lowest few miles of the air. ______ astronomers build their large infrared telescopes on high, dry mountains.',
    { right: ['Therefore,', 'Consequently,', 'As a result,', 'Accordingly,'] }),
  cause('trn-beaver-streams', 'pick', 'practice', 2, 'the sentence with the blank tells what the stored water does later in the year',
    'Beaver dams hold back the rush of melted snow in spring, and much of that water sinks into the ground beside the stream. ______ streams with beaver ponds often keep flowing late in the summer, when others have shrunk to a few puddles.'),
  cause('trn-iron-ink', 'pick', 'practice', 2, 'the sentence with the blank tells what the acid has done to the paper',
    'For many centuries the dark ink of Europe was made with iron salts, and it is slightly acid. Over time it can eat into the paper on which it was used. ______ some old letters now have thin cracks and holes in the shape of their own words.',
    { wrong: ['contrast', 'restatement', 'similarity'] }),
  cause('trn-cool-lamps', 'pick', 'practice', 1, 'the sentence with the blank tells what the cooler lamps made possible',
    'In a small theater the audience hears everything. The theater\'s old lamps made the stage so hot that its fans had to run loudly through every quiet scene. The new lamps give off much less heat. ______ the fans now run at half speed, and nobody hears them.'),
  cause('trn-sea-otters', 'link', 'test', 2, 'the sentence with the blank tells what follows when otters eat the urchins',
    'What happens to one animal in a bay can change the whole look of the seafloor there. Sea urchins can graze a kelp forest down to bare rock, and sea otters eat sea urchins in great numbers. ______ kelp has a better chance of lasting in the bays where otters live.',
    { right: ['As a result,', 'Consequently,', 'Therefore,', 'Thus,'], wrong: ['contrast', 'example', 'sequence', 'similarity'] }),
  cause('trn-hillside-kiln', 'pick', 'practice', 2, 'the sentence with the blank tells what the steep slope made possible',
    'A slope is not always a bad place to build. The potters built their long kiln on a steep slope, and hot air rushed up through it as it does through a chimney. ______ the fire grew hot enough for hard stoneware, and nobody had to work a pair of bellows.'),
  cause('trn-cork-walls', 'link', 'test', 1, 'the sentence with the blank tells what builders do because cork stops heat and sound',
    'The bark of the cork oak does not look like much. Cork is full of tiny closed cells that hold air, and both heat and sound have trouble getting through them. ______ builders put sheets of cork into walls that have to keep a room warm or quiet.',
    { v: 2, wrong: ['contrast', 'restatement', 'similarity'], never: CASE }),
]

const CASES: readonly TransitionFrame[] = [
  example('trn-moss-campion', 'pick', 'practice', 1, 'the sentence with the blank shows one of these plants',
    'Wind is the great enemy of warmth. Many plants of the high mountains stay low and grow close together, and in this way they hold on to the warmth of the sun. ______ moss campion forms a tight green cushion that can be much warmer than the air around it.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-holbein', 'link', 'test', 2, 'the sentence with the blank describes one such portrait',
    'Portrait painters often filled the space around their sitters with things that told of their learning. ______ between the two men in Hans Holbein\'s *The Ambassadors*, painted in 1533, stands a set of shelves with globes, sundials, and other instruments.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-oyster', 'link', 'practice', 1, 'the sentence with the blank shows one of these shellfish at work',
    'Clean water in a harbor is not only the work of machines and laws, for animals do a part of it. Shellfish that feed by straining tiny plants out of the water can help to clean a whole bay as they eat. ______ a single adult oyster can filter up to fifty gallons of water in a day.'),
  example('trn-rail-trail', 'pick', 'practice', 1, 'the sentence with the blank describes one of these old lines',
    'An old track does not have to go to waste. Many railroad lines that no longer carry trains have found a second life as paths for walkers and cyclists. ______ the old freight line between the mill and the harbor is now a shady trail that links four villages.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-fog-beetle', 'pick', 'practice', 2, 'the sentence with the blank describes one of these animals',
    'Water can be hard to find in a place where it hardly ever rains. Some desert animals drink without ever finding a pool or a stream. ______ a beetle of the Namib Desert stands head down in the morning fog until enough water has gathered on its back to run down to its mouth.'),
  example('trn-machine-music', 'link', 'test', 2, 'the sentence with the blank describes one such piece',
    'Trains, factories, and airplanes filled the new century with noise. In the 1920s some composers wrote music that sounded like the age of machines. ______ George Antheil\'s *Ballet mécanique* calls for electric bells, airplane propellers, and a set of player pianos.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-root-partners', 'pick', 'practice', 2, 'the sentence with the blank shows one such partnership',
    'What we see of a tree above the ground is only a part of how it lives. Many forest trees live in partnership with fungi in the soil. ______ the fungi that cover the fine roots of a Douglas fir bring the tree water and minerals and receive some of its sugar in return.',
    { never: ['As a result,', 'Consequently,'] }),
  example('trn-wind-towers', 'pick', 'practice', 2, 'the sentence with the blank shows how builders in one city did it',
    'Air that moves feels cooler than air that stands still. Builders in hot, dry places found ways to cool a house long before there was electricity. ______ many old houses in the Iranian city of Yazd have tall towers that catch the wind and lead it down into the rooms.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-ant-seeds', 'link', 'test', 1, 'the sentence with the blank describes one of these flowers',
    'Plants cannot walk, so their seeds need some other way to travel. Some wildflowers of the forest floor depend on ants to spread their seeds. ______ each seed of the bloodroot carries a small fatty part that ants like to eat, so they drag the seed home to their nest.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-street-names', 'link', 'test', 1, 'the sentence with the blank explains one of these street names',
    'The signs on the corners of an old town are worth reading slowly. Street names often remember trades that moved away long ago. ______ a narrow street in York, England, is called the Shambles after the shelves on which its butchers once laid out their meat.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-shale-slate', 'pick', 'practice', 1, 'the sentence with the blank describes one rock that changes in this way',
    'Rocks look as if they would stay the same forever, but they do not. Heat and pressure deep in the ground can turn one kind of rock into another. ______ shale, a soft rock that splits and crumbles, can become slate, which is hard enough to cover a roof.',
    { wrong: ['contrast', 'restatement', 'sequence', 'last'] }),
  example('trn-hornet-moth', 'link', 'test', 2, 'the sentence with the blank describes one of these insects',
    'Looking fierce can be as useful as being fierce. Some harmless insects are left alone because they look like dangerous ones. ______ the hornet moth has no sting, but with its yellow and black bands and its clear wings it could easily be taken for a hornet.'),
]

const POINTS: readonly TransitionFrame[] = [
  // "Later" and "Afterward" could be defended for the first of these, so no word of time is offered in this family.
  addition('trn-willow-bank', 'link', 'practice', 1, 'the sentence with the blank names a second good thing that the willows do',
    'A stream that has lost its trees soon begins to eat away at its own sides. Willow branches pushed into a bare stream bank soon grow a net of roots that holds the soil in place. ______ the young trees shade the water, which keeps it cool enough for trout in summer.'),
  addition('trn-glass-negatives', 'pick', 'practice', 1, 'the sentence with the blank names a second good thing about the photographs',
    'Old photographs do not last forever. The historical society has photographed all of its old glass negatives, and now people anywhere can study the pictures online. ______ the new files are safe from the drops and scratches that have ruined so many of the plates.',
    { wrong: ['contrast', 'example', 'restatement'] }),
  addition('trn-seagrass', 'link', 'test', 2, 'the sentence with the blank names a second good thing that seagrass does',
    'Few swimmers pay attention to the grass under them. Meadows of seagrass slow the water that flows over them, so mud settles to the bottom and the water above stays clear. ______ these meadows lock away carbon in the seabed, where it can stay for centuries.',
    { wrong: ['contrast', 'example', 'restatement'] }),
  addition('trn-quiet-ferries', 'link', 'test', 1, 'the sentence with the blank names a second good thing about the new ferries',
    'Some improvements are easy to see and hear. The city\'s new electric ferries give off no smoke, and people who live along the harbor can open their windows again. ______ the motors are so quiet that passengers can talk on deck without raising their voices.'),
  addition('trn-beans-corn', 'pick', 'practice', 2, 'the sentence with the blank names a second good reason for the practice',
    'Some plants make good neighbors. Farmers in the Americas have long grown beans and corn side by side. One reason is that the cornstalks give the beans something to climb. ______ bacteria on the roots of the beans add nitrogen to the soil, which later crops can use.',
    { never: ['On the other hand,', 'By contrast,'] }),
  addition('trn-lime-mortar', 'pick', 'practice', 2, 'the sentence with the blank names a second good reason for lime mortar',
    'People who repair old brick walls often prefer lime mortar to modern cement. It is softer than the bricks, so when a wall shifts, the joints give way and the bricks do not crack. ______ it lets damp pass through, so the wall can dry out after rain.'),
  addition('trn-pale-blocks', 'pick', 'practice', 1, 'the sentence with the blank names a second good thing about the blocks',
    'The school replaced the asphalt of its parking lot with pale blocks that let rain sink into the ground, and the lot no longer floods in a storm. ______ the blocks throw back more sunlight than asphalt does, so the lot stays cooler in summer.'),
  addition('trn-sketchbooks', 'link', 'test', 2, 'the sentence with the blank names a second use of the sketchbooks',
    'Finished music rarely shows how much work went into it. A composer\'s sketchbooks show how a theme changed from one try to the next. ______ the paper itself can help scholars, because its watermarks and ruled lines often show roughly when a page was written.'),
  addition('trn-hedgerows', 'pick', 'practice', 2, 'the sentence with the blank names a second good thing that the hedge does',
    'A strip of bushes may look like wasted ground, but many farmers are planting them again after years of pulling them out. A hedge along the edge of a field gives shelter to insects that eat the pests in the crop. ______ it breaks the force of the wind, so less of the dry soil blows away.'),
  addition('trn-timber-panels', 'link', 'test', 2, 'the sentence with the blank names a second strength of the panels',
    'Builders can have thick wooden panels cut to size in a factory, with an opening for every door and window, so walls go up quickly. ______ the panels stand up to fire better than many people expect, because their surface turns to charcoal and protects the wood inside.'),
  addition('trn-shaded-lamps', 'link', 'test', 1, 'the sentence with the blank names a second good thing about the covers',
    'Most streetlights waste light. The town put covers on its streetlights so that they shine only on the ground, and it now needs weaker bulbs and less electricity. ______ the darker sky is safer for birds that travel at night and can be drawn off course by lights.',
    // The covers also make the sky dark, so a word of result could be defended.
    { v: 2, wrong: ['contrast', 'example', 'restatement'], never: CAUSE }),
  addition('trn-mustard-field', 'pick', 'practice', 2, 'the sentence with the blank names a second good reason to sow mustard',
    'Not every crop is grown to be sold. Some potato farmers sow mustard between two crops, because it can hold down certain worms that attack the roots of potatoes. ______ when the green plants are plowed under, they feed the soil with fresh plant matter.'),
]

const STEPS: readonly TransitionFrame[] = [
  sequence('trn-etching', 'link', 'test', 2, 'the sentence with the blank gives the step that follows the drawing',
    'Many famous prints were not cut with a blade at all. To make an etching, an artist covers a copper plate with a thin coat of wax and draws through the wax with a needle. ______ she lays the plate in acid, which bites into the metal wherever the needle has bared it.'),
  sequence('trn-paper-screen', 'pick', 'practice', 1, 'the sentence with the blank gives the step that follows the beating',
    'A sheet of paper begins as a kind of thin soup of plants. To make paper by hand, workers soak plant fibers and beat them until they float apart in a tub of water. ______ they dip a flat screen into the tub and lift it out with a thin, even layer of wet fibers on top.'),
  sequence('trn-lighthouse-move', 'pick', 'practice', 1, 'the sentence with the blank gives the step that follows the digging',
    'Even a tower can travel. The old lighthouse stood too close to the edge of the cliff to be saved where it was. Engineers dug under its base and slid steel beams into place. ______ they raised the whole tower on jacks and rolled it a quarter of a mile inland.'),
  sequence('trn-tree-core', 'pick', 'practice', 2, 'the sentence with the blank gives the step that follows the drilling',
    'Nobody has to cut a tree down to count its rings. To learn the age of a living tree, a scientist drills into the trunk with a hollow tool and pulls out a core of wood as thin as a pencil. ______ she glues the core to a wooden strip and sands it until every ring can be counted.'),
  sequence('trn-lost-wax', 'link', 'test', 1, 'the sentence with the blank gives the step that follows the heating',
    'Many bronze statues are hollow copies of something that no longer exists. To cast a bronze statue, a sculptor packs a wax model in a mold that can stand great heat and warms it until the wax runs out. ______ melted bronze is poured into the space that the wax has left.'),
  sequence('trn-parchment', 'pick', 'practice', 2, 'the sentence with the blank gives the step that follows the scraping',
    'Before paper was common in Europe, books were written on animal skins. To make parchment, workers soaked an animal skin in water and lime and scraped off the hair. ______ they stretched the wet skin on a frame and let it dry there, so that it became smooth and flat.'),
  sequence('trn-seafloor-recorder', 'pick', 'practice', 2, 'the sentence with the blank tells what the crew did when the clock was set',
    'Many earthquakes begin under the sea, far from any station on land. On the way out to the deep water, the crew tested the earthquake recorder on deck and set its clock. ______ a crane lowered the heavy instrument over the side, and it sank to the seafloor two miles below.'),
  sequence('trn-sourdough', 'pick', 'practice', 1, 'the sentence with the blank gives the step that follows the long rest',
    'Good bread takes little work but a lot of time. The baker mixes flour and water with a spoonful of her old sourdough and leaves the dough alone for several hours. ______ she shapes the loaves, cuts a slash across the top of each one, and slides them into the oven.'),
  sequence('trn-burned-seeds', 'link', 'test', 2, 'the sentence with the blank gives the step that follows the washing',
    'What people ate can be learned from their trash. At the dig, soil from the old hearth is tipped into a tank of moving water, where burned seeds float up while the dirt sinks. ______ the seeds are skimmed off with a fine sieve and laid out to dry, so that they can be identified.'),
  sequence('trn-linen-canvas', 'link', 'test', 1, 'the sentence with the blank gives the step that follows the stretching',
    'A good part of a painter\'s work is done before the first stroke of color. The painter cuts a piece of raw linen and stretches it tightly over a wooden frame. ______ she brushes on two thin coats of white ground, which keep the paint from soaking into the cloth.'),
  sequence('trn-pollen-slides', 'link', 'test', 2, 'the sentence with the blank gives the step that follows the chemicals',
    'Old mud can tell what once grew nearby. To find ancient pollen in the mud of a lake, scientists use strong chemicals to dissolve nearly everything else in the sample. ______ they put a drop of what is left on a glass slide and count the grains under a microscope.'),
  sequence('trn-indigo-vat', 'pick', 'practice', 2, 'the sentence with the blank gives the step that follows the bath',
    'People who watch blue cloth being dyed for the first time often think that something has gone wrong. A dyer who works with indigo sinks the yarn in a vat where the liquid is yellow-green. ______ she lifts the yarn into the air, and within minutes it turns blue.',
    // The blue goes against what the watchers fear and against the color of the vat, so a word of contrast could be defended.
    { v: 2, wrong: ['example', 'restatement', 'similarity'] }),
]

const ALIKE: readonly TransitionFrame[] = [
  similarity('trn-numbered-boards', 'link', 'test', 1, 'the sentence with the blank tells of another person who keeps a record of the parts so that they go back in the right place',
    'Mr. Okafor moves old garden sheds from one yard to another. Before he takes a shed down, he writes a number on every board, so that he can put the walls back together in the right order. ______ the mechanic at the bike shop takes a picture at every step when she opens a set of gears, so that each small part goes back where it belongs.',
    { v: 2 }),
  similarity('trn-platform-swallows', 'link', 'test', 2, 'the sentence with the blank finds the same even spacing among birds',
    'As the station platform fills up in the morning, travelers spread out until each one has about the same space on either side, although no sign asks them to. Students who counted them saw it every day for a week. ______ the swallows that gather on the wire above the tracks leave even gaps between them, and a bird that lands in a tight spot soon shuffles along to a wider one.'),
  similarity('trn-waiter-memory', 'link', 'test', 2, 'the sentence with the blank tells of another person who remembers with the help of odd pictures',
    'The oldest waiter at the corner diner never writes an order down. He pictures each customer wearing the food, so that one man gets a hat of pancakes and his wife a scarf of noodles, and he mixes up nothing. ______ the new school librarian is learning four hundred names by picturing every student beside an animal that starts with the same letter.'),
  similarity('trn-proofreader-water', 'link', 'test', 3, 'the engineers, like the proofreader, are noticed only when something goes wrong',
    'A proofreader\'s work is noticed only when it fails. Let one name be misspelled on the first page, and readers ask who could have missed it; let the whole book be clean, and nobody thinks of asking who read it first. ______ the engineers who look after a city\'s water hear from the public on the day the taps run brown, and hardly ever on the thousands of days when they run clear.'),
  similarity('trn-good-last-minutes', 'pick', 'practice', 1, 'the sentence with the blank tells of another teacher who ends with something pleasant',
    'The swim coach knows that a hard practice can leave her team tired and unhappy. She always ends it with something that everyone does well, so that the swimmers go home in a good mood. ______ the piano teacher across the street saves a favorite piece for the last five minutes of each lesson, so that his students leave with a smile.'),
  similarity('trn-tiny-paint-jars', 'pick', 'practice', 2, 'the sentence with the blank tells of another store that lets people test a thing before they buy it',
    'The paint store sells every color in a tiny jar as well as in a big can. A shade that looks perfect on a paper card may look wrong on a wall, and it is better to find that out before you buy a gallon. ______ the shoe store next door lets runners take a new pair once around the block, because shoes that feel fine on carpet may pinch on the sidewalk.'),
  similarity('trn-pretend-emergencies', 'link', 'practice', 2, 'the sentence with the blank tells of another group that learns its work from pretend cases',
    'Twice a year, the county\'s rescue team practices with actors who groan, shout, and pretend to be hurt, so that the first real emergency will not feel like the first. ______ the county\'s new court interpreters train at make-believe trials, where a lawyer mumbles and a witness never finishes a sentence. After that, little in a real courtroom can surprise them.'),
  similarity('trn-subway-map-play', 'link', 'practice', 3, 'the play, like the map, changes the facts on purpose to give people what they need',
    'The city\'s subway map bends the truth on purpose. Tracks that wander are drawn as straight lines, and stations that lie miles apart stand as close as neighbors on one street, because a rider needs the order of the stops and little else. ______ the new play about the great flood squeezes nine weeks into one evening and lets a single baker speak for a hundred families, because its audience has come for the heart of the story and not for the calendar.'),
]

const AGAIN: readonly TransitionFrame[] = [
  restatement('trn-free-saturday', 'link', 'test', 1, 'the sentence with the blank says in a few words what the two sentences before it already tell',
    'Rain had kept most people away from the county fair all week, so the owners tried something new on Saturday. Children never have to pay at the gate. On Saturday, the adults did not have to pay either. ______ everyone got in free that day.'),
  restatement('trn-park-sleds', 'link', 'test', 2, 'the sentence with the blank gives the same count again in another form',
    'Every December, the city puts a hundred orange sleds at the top of the park hill for anyone to use. When the snow melted this March, workers counted the sleds and found that ninety-seven were still there. ______ all but three of the hundred had stayed at the park.',
    { v: 2, wrong: ['contrast', 'example', 'similarity', 'sequence', 'addition'] }),
  restatement('trn-novelist-houses', 'link', 'test', 3, 'the sentence with the blank says plainly what her remark about the houses means',
    'Critics have searched the novelist\'s letters for the real cooks, captains, and aunts behind the ones in her books, and they have found nearly all of them. She had never hidden the matter. She took her people from life, she liked to say, and only moved them into houses that they could not have afforded. ______ she borrowed her characters and made up only their circumstances.'),
  restatement('trn-carry-it-out', 'pick', 'practice', 1, 'the sentence with the blank repeats the rule on the sign from the other side',
    'The new trail through the canyon has no trash cans, and the park does not plan to put any there. A sign at the start of the trail asks hikers to carry out everything that they carry in. ______ nothing that they bring with them may be left behind.'),
  restatement('trn-rink-helpers', 'pick', 'practice', 2, 'the sentence with the blank gives the same numbers in a simpler form',
    'The ice rink by the river has no paid workers. Volunteers sharpen the skates, sell the cocoa, and drive the machine that smooths the ice. Of the twenty-four people who signed up this winter, eighteen are in high school. ______ three out of every four helpers are high school students.',
    { wrong: ['contrast', 'example', 'similarity', 'sequence', 'addition'] }),
  restatement('trn-wild-yard', 'link', 'practice', 3, 'the sentence with the blank puts what the judges said in a shorter form',
    'Some neighbors were puzzled when the wildest yard on the street won the garden prize. The judges admired how natural it looked, and they said that it takes years of careful planning to make a yard look as if nobody had planned it. ______ they were giving the prize to hard work that had learned to hide itself.'),
]

const OTHERS: readonly TransitionFrame[] = [
  // The sample item of sat-rw.md, section 8 (rw-tr-0001).
  {
    key: 'trn-venus-day', v: 1, pool: 'practice', kind: 'link', level: 2, relation: 'restatement', right: ['In other words,'], wrong: ['contrast', 'sametime', 'example', 'last'],
    link: 'the sentence with the blank repeats in plain words what the two numbers already show',
    text: 'Venus turns on its axis more slowly than any other planet in the solar system, taking about 243 Earth days to complete a single rotation. It needs only about 225 Earth days to travel once around the Sun. ______ one rotation of Venus lasts longer than one of its years.',
  },
  {
    key: 'trn-four-hundred-letters', v: 1, pool: 'test', kind: 'link', level: 3, relation: 'restatement', right: ['In other words,', 'That is,'], wrong: ['contrast', 'sametime', 'example', 'similarity', 'sequence'],
    link: 'the sentence with the blank puts the fact about the addresses in plain words',
    text: 'The poet is often described as a recluse who hid from the world. Her four hundred surviving letters suggest something stranger. Nearly three quarters of them are addressed to people who lived within two miles of her door. ______ she did most of her writing to people she could have visited on foot.',
  },
  {
    key: 'trn-melon-grower', v: 1, pool: 'practice', kind: 'link', level: 2, relation: 'similarity', right: ['Similarly,', 'Likewise,'], wrong: ['contrast', 'cause', 'example', 'restatement', 'sequence'],
    link: 'the sentence with the blank describes another person who judges by sound',
    text: 'Sometimes the ear knows more than the eye does. A good baker knows that a loaf is done by the hollow sound it makes when she taps it on the bottom. ______ an experienced melon grower raps on the fruit and listens before he decides which ones to pick.',
  },
  {
    key: 'trn-who-knows-what', v: 1, pool: 'test', kind: 'link', level: 3, relation: 'similarity', right: ['Similarly,', 'Likewise,'], wrong: ['contrast', 'cause', 'example', 'restatement', 'sequence'],
    link: 'the chess notes, like the notebooks, follow what each person knew and not what happened',
    text: 'The mystery writer\'s notebooks say little about her plots. What they track is which character knows what on each day, so that nobody acts on a secret too early. ______ a chess master\'s notes on his old games skip most of the moves and record what each player could have seen at the time.',
  },
  {
    key: 'trn-old-dam', v: 1, pool: 'practice', kind: 'link', level: 3, relation: 'concession', right: ['Even so,', 'That said,', 'Still,'], wrong: ['cause', 'example', 'similarity', 'restatement'],
    link: 'the sentence with the blank, after a long list of faults, says that the dam is not in danger',
    text: 'The report on the dam lists eleven faults, from a rusted gate to cracks in the road along the top, and it asks for repairs before winter. ______ it finds no sign that the wall itself has moved, and it does not call for the lake to be drained.',
  },
  {
    key: 'trn-clerks-diary', v: 1, pool: 'test', kind: 'link', level: 3, relation: 'concession', right: ['Even so,', 'That said,', 'Still,'], wrong: ['addition', 'cause', 'example', 'similarity', 'sequence'],
    link: 'the sentence with the blank defends the diary after its weak points have been admitted',
    text: 'Our picture of the strike rests almost entirely on the diary of one clerk, who disliked the strikers and was away for the whole first week. ______ no other account was written so close to the events, and historians who have checked its dates have found very few mistakes.',
  },
  {
    key: 'trn-barn-crews', v: 1, pool: 'practice', kind: 'link', level: 2, relation: 'sametime', right: ['Meanwhile,'], wrong: ['cause', 'example', 'restatement'],
    link: 'the masons and the other crew were at work during the same weeks',
    text: 'The village had one summer to build its barn before the snow came. One crew stayed in the forest, cutting and shaping the beams. ______ the masons laid the stone walls, and in August the two halves of the work came together. The roof was on before the first frost.',
  },
  {
    key: 'trn-ferryman', v: 1, pool: 'test', kind: 'link', level: 3, relation: 'sametime', right: ['Meanwhile,'], wrong: ['example', 'restatement', 'similarity'],
    link: 'the sentence with the blank tells what someone else was doing during that same spring',
    text: 'All through the spring the town council argued about where the new bridge should stand, and every meeting ended with a call for one more study. ______ the ferryman, who had not come to a single meeting, quietly bought a second boat. He thought that he had time.',
  },
  {
    key: 'trn-tuatara', v: 1, pool: 'practice', kind: 'link', level: 3, relation: 'emphasis', right: ['In fact,', 'Indeed,'], wrong: ['contrast', 'similarity', 'sequence', 'sametime', 'last'],
    link: 'the sentence with the blank makes the same point much more strongly',
    text: 'The tuatara of New Zealand looks like a lizard, but it is not as close to the lizards around it as it seems. ______ it is not a lizard at all. It is the only living member of a group of reptiles that was once spread over much of the world.',
  },
  {
    key: 'trn-second-signature', v: 1, pool: 'test', kind: 'link', level: 3, relation: 'emphasis', right: ['In fact,', 'Indeed,'], wrong: ['contrast', 'similarity', 'sequence', 'sametime'],
    link: 'the sentence with the blank backs up the claim about plain proof with the proof itself',
    text: 'Repairers had long suspected that two people built the tower clock, since its two halves are cut in different styles. When the case was opened last year, the proof turned out to be plainer than anyone had hoped. ______ a second signature is scratched into the brass just below the first.',
  },
  {
    key: 'trn-felt-hat', v: 1, pool: 'practice', kind: 'link', level: 2, relation: 'last', right: ['Finally,'], wrong: ['contrast', 'example', 'restatement', 'similarity'],
    link: 'the sentence with the blank gives the step that completes the hat',
    text: 'A felt hat takes most of a day to make. The hatter steams the felt until it is soft and pulls it down over a wooden block. When it has dried, she cuts the brim and presses it flat. ______ she sews a ribbon around the crown, and the hat is ready to wear.',
  },
  {
    key: 'trn-ballad-editors', v: 1, pool: 'test', kind: 'link', level: 2, relation: 'last', right: ['Finally,'], wrong: ['contrast', 'example', 'restatement', 'similarity'],
    link: 'the sentence with the blank gives the step that ended the nine years of work',
    text: 'Three editors spent nine years on a new edition of the old ballad. They began by gathering every known copy from libraries in five countries, and then they compared the copies line by line. ______ they chose one version to print in full and set the others below it in small type.',
  },
]

export const TRANSITION_FRAMES: readonly TransitionFrame[] = [...CONTRAST, ...RESULT, ...CASES, ...POINTS, ...STEPS, ...ALIKE, ...AGAIN, ...OTHERS]
