/**
 * The sentences behind the Form, structure and sense questions, for the SAT items and the class lesson (language.ts says
 * how they work). In a set of choices more than one always has the right number or the right time, so the sentence has to
 * be read. Usage that style guides disagree on is not tested (sat-rw.md 5.7).
 */
import { capital, type FrameMiss, type LanguageFrame } from './language'
import type { SatLevel, SatPool } from '../../types'

type Count = 'one' | 'many'

/** A frame whose visible words have changed since the version before it: the review has to be done again. */
const version = (v: number, f: LanguageFrame): LanguageFrame => ({ ...f, v })

// ---------------------------------------------------------------------------------------------------------------
// The verb and its subject
// ---------------------------------------------------------------------------------------------------------------

interface AgreeWords {
  /** The noun the verb belongs to, and a noun nearby with the other number. */
  head: string
  near: string
  count: Count
  /** A later part of the sentence has a main verb of its own ("and the music seems ..."). */
  another?: true
}

const numberMiss = (text: string, { head, near, count }: AgreeWords): FrameMiss => ({
  text,
  slip: 'rw_nearest_noun',
  why: `"${capital(text)}" would go with "${near}", but the subject is "${head}", which is ${count === 'one' ? 'singular' : 'plural'}.`,
})
const notMain = (text: string, words?: AgreeWords): FrameMiss => ({
  text,
  slip: 'rw_nonfinite',
  why: words?.another
    ? `"${capital(text)}" cannot be the main verb, and "${words.head}" has no other.`
    : `"${capital(text)}" cannot be the main verb of a sentence, and this sentence has no other.`,
})
const wrongTime = (text: string, clue: string): FrameMiss => ({
  text,
  slip: 'rw_tense',
  why: `The number fits, but ${clue}.`,
})
const agreeSolution = (right: string, { head, near, count }: AgreeWords): readonly string[] => [
  `Ask who or what does this: the subject is "${head}", not "${near}".`,
  `"${capital(head)}" is ${count === 'one' ? 'singular' : 'plural'}, and "${right}" is the only choice that fits it and can carry the sentence.`,
]

/** show, shows, showing, to show */
function agree(key: string, pool: SatPool, level: SatLevel, words: AgreeWords, text: string, [one, many, ing, to]: readonly [string, string, string, string]): LanguageFrame {
  const [right, other] = words.count === 'one' ? [one, many] : [many, one]
  return {
    key, v: 1, pool, kind: 'agree', level, text, right,
    wrong: [numberMiss(other, words), notMain(ing, words), notMain(to, words)],
    solution: agreeSolution(right, words),
    shape: { right: words.count, all: ['one', 'many', 'ing', 'to'] },
  }
}

/** is, are, was, were: the text fixes the time as well as the number. */
function agreeInTime(key: string, pool: SatPool, level: SatLevel, words: AgreeWords, time: { past: boolean; clue: string }, text: string): LanguageFrame {
  const forms = time.past ? { one: 'was', many: 'were' } : { one: 'is', many: 'are' }
  const others = time.past ? { one: 'is', many: 'are' } : { one: 'was', many: 'were' }
  const not = words.count === 'one' ? 'many' : 'one'
  return {
    key, v: 1, pool, kind: 'agree', level, text, right: forms[words.count],
    wrong: [numberMiss(forms[not], words), wrongTime(others[words.count], time.clue), numberMiss(others[not], words)],
    solution: [`Ask who or what this is about: the subject is "${words.head}", not "${words.near}", and it is ${words.count === 'one' ? 'singular' : 'plural'}.`, `Then check the time: ${time.clue}, and "${forms[words.count]}" is right.`],
    shape: { right: forms[words.count], all: ['is', 'are', 'was', 'were'] },
  }
}

const AGREE: readonly LanguageFrame[] = [
  agree('frm-flower-catalog', 'practice', 1, { head: 'a catalog', near: 'pictures', count: 'one' },
    'The botanical library keeps its oldest treasures in a cold, dark room. A catalog of hand-painted flower pictures ______ how people sorted mountain plants two hundred years ago. Plants that we would now place in different families often share a page because their petals have the same color.',
    ['shows', 'show', 'showing', 'to show']),
  agree('frm-antikythera', 'test', 2, { head: 'recent studies', near: 'instrument', count: 'many' },
    'In 1901 sponge divers brought up the pieces of the Antikythera mechanism from an ancient shipwreck off Greece. Recent studies of the bronze instrument ______ that its gears followed both the Sun and the Moon. Nothing else as complex is known from the next thousand years or so.',
    ['suggests', 'suggest', 'suggesting', 'to suggest']),
  agree('frm-marsh-grass', 'practice', 2, { head: 'the presence', near: 'mudflats', count: 'one' },
    'A shoreline with no plants takes the full force of every storm. Along this bay, the presence of dense grasses and shallow mudflats ______ the land behind them, because the waves lose strength on the way in. The town has decided to leave this part of the shore as it is.',
    ['protects', 'protect', 'protecting', 'to protect']),
  agree('frm-tapestry-photos', 'practice', 1, { head: 'close-up photographs', near: 'border', count: 'many' },
    'The great tapestry was too fragile to be moved to a brighter room. Close-up photographs of the silver thread in its border ______ where the red dye has faded over four centuries. The weaver of the new border will use them as a guide when she chooses her threads this spring.',
    ['reveals', 'reveal', 'revealing', 'to reveal']),
  version(2, agree('frm-hall-niches', 'test', 2, { head: 'the arrangement', near: 'statues', count: 'one', another: true },
    'A bare rectangular room throws sound straight back at the listener. In some old concert halls, the arrangement of balconies, niches, and statues ______ the sound in many directions, and the music seems to fill the room. Builders of modern halls try to copy this effect.',
    ['sends', 'send', 'sending', 'to send'])),
  agree('frm-snow-route', 'practice', 1, { head: 'measurements', near: 'route', count: 'many' },
    'Every winter two rangers ski the same ten miles and stop at each marker to weigh the snow. Measurements from that single route ______ the city how much water to expect in spring. The two have never missed a year, although one of them once had to finish the trip with a broken ski.',
    ['tells', 'tell', 'telling', 'to tell']),
  {
    key: 'frm-songbook-color', v: 1, pool: 'test', kind: 'agree', level: 1,
    text: 'The songbook was copied by hand about five hundred years ago. The mixture of plant dyes and ground minerals in its large capital letters ______ its color ever since. The plain brown ink of the words beside them is much paler, and on some pages it can hardly be read by daylight at all.',
    right: 'has kept',
    wrong: [numberMiss('have kept', { head: 'the mixture', near: 'minerals', count: 'one' }), notMain('having kept'), notMain('to have kept')],
    solution: agreeSolution('has kept', { head: 'the mixture', near: 'minerals', count: 'one' }),
    shape: { right: 'one', all: ['one', 'many', 'ing', 'to'] },
  },
  agree('frm-vault-sketches', 'practice', 1, { head: 'sketches', near: 'ceiling', count: 'many' },
    'The builder\'s notebook lies open in its glass case at the most famous page. Sketches of a single arched ceiling ______ how lines that run away from the viewer seem to meet at one point. He drew them for his son, who was learning the trade and found the idea hard to believe.',
    ['shows', 'show', 'showing', 'to show']),
  version(2, agreeInTime('frm-clay-pipes', 'test', 2, { head: 'the network', near: 'pipes', count: 'one' }, { past: true, clue: 'the square was paved in 1870, so the sentence is about the past' },
    'Workers repairing a water main last fall dug straight into a forgotten drain. Records show that the network of clay pipes ______ already a century old when the square above it was paved in 1870. After a good cleaning, it carried rainwater away as well as any new drain would.')),
  agree('frm-bog-cores', 'practice', 1, { head: 'core samples', near: 'bog', count: 'many' },
    'Peat is wet, sour, and nearly without air, so very little rots in it. Core samples from the bottom of the bog ______ pollen from trees that grew there thousands of years ago. Each layer is a little older than the one above it, so a long core can be read like a diary.',
    ['contains', 'contain', 'containing', 'to contain']),
  version(2, agreeInTime('frm-sea-clock', 'test', 2, { head: 'one answer', near: 'changes', count: 'one' }, { past: true, clue: '"built" puts the sentence in the past' },
    'A ship\'s clock has to keep time through cold nights and hot noons. When John Harrison built his third sea clock in the 1700s, one answer to the changes of temperature ______ a strip made of brass and steel. The two metals grow by different amounts when they are warmed, and so the strip bends.')),
  agree('frm-delta-maps', 'practice', 2, { head: 'old maps', near: 'delta', count: 'many' },
    'The river has never stayed in one bed for long. Old maps of its wide and muddy delta ______ that the main channel has moved nearly six miles to the west since 1750. Two fishing villages that once stood on its banks are now an hour\'s walk from the water, and a third has disappeared.',
    ['reveals', 'reveal', 'revealing', 'to reveal']),
  agree('frm-bristlecone', 'practice', 2, { head: 'the sequence', near: 'rings', count: 'one' },
    'Bristlecone pines grow slowly, and some of them live for thousands of years. High on a mountain, the sequence of wide and narrow rings in these trees ______ a history of good years and bad ones. A dry summer leaves only a thin line, so scientists can read it like a diary.',
    ['holds', 'hold', 'holding', 'to hold']),
  agreeInTime('frm-ribbon-notes', 'practice', 1, { head: 'the notes', near: 'performance', count: 'many' }, { past: true, clue: 'the carpenter opened the box and lifted the lid, so the sentence is about the past' },
    'When the old opera house was repaired, a carpenter opened a box that had been sealed behind the stage. The notes for the very first performance ______ still tied with ribbon when he lifted the lid. Nobody has yet found out who put them there, or what happened to the singers.'),
  agree('frm-clear-glass', 'practice', 2, { head: 'the addition', near: 'amounts', count: 'one' },
    'Sand often contains a little iron, which turns glass pale green. The addition of manganese in small amounts ______ the tint, a trick that Roman glassmakers already knew. Too much of it can turn the glass purple instead, so the glassmaker had to measure it with care.',
    ['cancels', 'cancel', 'canceling', 'to cancel']),
  agree('frm-moth-cameras', 'test', 1, { head: 'cameras', near: 'tree', count: 'many' },
    'Some flowers of the rain forest open only after dark, when nobody is there to watch. Cameras fixed to the trunk of one tall tree ______ every moth that stops to drink. In one month they counted more than forty kinds, and three of those had never been seen in that part of the forest before.',
    ['records', 'record', 'recording', 'to record']),
  agree('frm-ash-glaze', 'test', 1, { head: 'a mixture', near: 'ashes', count: 'one' },
    'The potter buys very little for her workshop and makes even her glazes herself. A mixture of river clay and wood ashes ______ on each bowl before it enters the kiln. No two firings give quite the same green, and her customers like to compare the bowls that they bought in different years.',
    ['goes', 'go', 'going', 'to go']),
  agree('frm-chauvet', 'test', 1, { head: 'drawings', near: 'cave', count: 'many' },
    'The artists of Chauvet Cave, in France, did not draw only the animals that people hunted for food. Drawings deep inside the cave ______ lions, rhinoceroses, and mammoths. Some of the animals overlap, and the shape of the rock makes a few of them seem to step out of the wall.',
    ['shows', 'show', 'showing', 'to show']),
  version(2, agree('frm-finger-feathers', 'practice', 2, { head: 'the space', near: 'feathers', count: 'one', another: true },
    'Hawks and other soaring birds can spread the long feathers at the ends of their wings like fingers. The space between those feathers ______ drag, so the bird loses less height as it glides. The small upright tips on the wings of some aircraft do much the same work.',
    ['reduces', 'reduce', 'reducing', 'to reduce'])),
  version(2, agree('frm-papyrus-receipts', 'test', 2, { head: 'receipts', near: 'town', count: 'many' },
    'The dry trash heaps of Oxyrhynchus, in Egypt, kept scraps of papyrus safe for many centuries. Receipts from the everyday business of this one town ______ the loans, sales, and taxes of ordinary people. Lost poems and plays have come out of the same heaps.',
    ['records', 'record', 'recording', 'to record'])),
  // Subjects after the verb, "each of", "one of", and whole phrases as subjects.
  {
    key: 'frm-trunk-letter', v: 1, pool: 'practice', kind: 'agree', level: 2,
    text: 'The family had always said that its founder arrived with nothing. Among the papers in the trunk ______ a letter that changed the family\'s account of the journey. It shows that he had owned a small printing shop and had sold it to pay for the ship. His descendants still own one of its wooden letters.',
    right: 'was',
    wrong: [
      { text: 'were', slip: 'rw_nearest_noun', why: 'The papers are only the place; what was there is "a letter", which is singular.' },
      { text: 'have been', slip: 'rw_nearest_noun', why: '"Have been" needs a plural subject, and the subject after the verb is "a letter".' },
      { text: 'being', slip: 'rw_nonfinite', why: '"Being" cannot be the main verb of a sentence, and this sentence has no other.' },
    ],
    solution: ['The sentence opens with a place, so the subject comes after the verb.', 'Turn it around: "A letter was among the papers." The subject is "a letter", so the verb is "was".'],
    shape: { right: 'was', all: ['was', 'were', 'have been', 'being'] },
  },
  {
    key: 'frm-tower-bells', v: 1, pool: 'practice', kind: 'agree', level: 2,
    text: 'The church tower holds four bells, and no two of them came from the same foundry. Each of the bells that hang there ______ the name of its maker cast into the rim. The oldest name can no longer be read from the stairs, so visitors have to take the guide\'s word for it, or climb a ladder.',
    right: 'has',
    wrong: [
      { text: 'have', slip: 'rw_nearest_noun', why: '"Have" would go with "bells", but the subject is "each", which is singular.' },
      { text: 'having', slip: 'rw_nonfinite', why: '"Having" cannot be the main verb, and "hang" belongs only to the part that says which bells are meant.' },
      { text: 'to have', slip: 'rw_nonfinite', why: '"To have" cannot be the main verb, and "hang" belongs only to the part that says which bells are meant.' },
    ],
    solution: ['Take out "of the bells that hang there": what is left is "Each ______ the name of its maker".', '"Each" means one at a time, so it takes a singular verb: "has".'],
    shape: { right: 'one', all: ['one', 'many', 'ing', 'to'] },
  },
  {
    key: 'frm-last-maps', v: 1, pool: 'practice', kind: 'agree', level: 3,
    text: 'Most of the survey\'s maps were lost when its office closed. One of the few drawings that show the marsh before the canals were dug ______ signed by two people, neither of whom appears on the payroll. One of them may have been the surveyor\'s wife, who often drew for him.',
    right: 'is',
    wrong: [
      { text: 'are', slip: 'rw_nearest_noun', why: '"Are" would go with "drawings" or "canals", but the subject is "one", which is singular.' },
      { text: 'being', slip: 'rw_nonfinite', why: '"Being" cannot be the main verb, and "show" belongs only to the part that says which drawings are meant.' },
      { text: 'have been', slip: 'rw_nearest_noun', why: '"Have been" needs a plural subject, but the sentence says something about "one" of the drawings.' },
    ],
    solution: ['Find the main subject: one drawing is signed, and the words from "of the few drawings" to "dug" only say which one.', '"One" is singular, so the verb is "is".'],
    shape: { right: 'is', all: ['is', 'are', 'have been', 'being'] },
  },
  {
    key: 'frm-bakery-ovens', v: 1, pool: 'test', kind: 'agree', level: 2,
    text: 'The owner of the bakery had planned to lay new tiles and nothing more. Beneath the old floor ______ the remains of two brick ovens that nobody had ever mentioned to her. She now plans to put a sheet of glass over them, so that customers can look down while they wait for their bread.',
    right: 'were',
    wrong: [
      { text: 'was', slip: 'rw_nearest_noun', why: 'The floor is only the place; what lay there is "the remains", which is plural.' },
      { text: 'has been', slip: 'rw_nearest_noun', why: '"Has been" needs a singular subject, and the subject after the verb is "the remains".' },
      { text: 'being', slip: 'rw_nonfinite', why: '"Being" cannot be the main verb of a sentence, and the only other verb belongs to "that nobody had ever mentioned".' },
    ],
    solution: ['The sentence opens with a place, so the subject comes after the verb.', 'Turn it around: "The remains were beneath the old floor." The subject is plural, so the verb is "were".'],
    shape: { right: 'were', all: ['was', 'were', 'has been', 'being'] },
  },
  {
    key: 'frm-choosing-letters', v: 1, pool: 'test', kind: 'agree', level: 3,
    text: 'The writer left more than four thousand letters, many of them about money. Deciding which of them to print and which to leave in their boxes ______ the editors nearly ten years. The first volume is due next year, and it will hold fewer than two hundred of them.',
    right: 'has taken',
    wrong: [
      { text: 'have taken', slip: 'rw_nearest_noun', why: '"Have taken" would go with "boxes", but what took ten years is "deciding", one activity.' },
      { text: 'having taken', slip: 'rw_nonfinite', why: '"Having taken" cannot be the main verb, and "deciding" is the subject and not a verb here.' },
      { text: 'to have taken', slip: 'rw_nonfinite', why: '"To have taken" cannot be the main verb, and "deciding" is the subject and not a verb here.' },
    ],
    solution: ['Ask what took nearly ten years: "deciding which of them to print and which to leave in their boxes".', 'An activity named by an -ing word counts as one thing, so the verb is "has taken".'],
    shape: { right: 'one', all: ['one', 'many', 'ing', 'to'] },
  },
  {
    key: 'frm-account-books', v: 1, pool: 'test', kind: 'agree', level: 3,
    text: 'The historian\'s two later books look very different from her early work. Central to both of them ______ the idea that ordinary account books can say as much about a city as its laws. She reads them for what people bought, what they owed, and whom they trusted to pay them back.',
    right: 'is',
    wrong: [
      { text: 'are', slip: 'rw_nearest_noun', why: '"Are" would go with "both of them", but the subject comes after the verb and is "the idea".' },
      { text: 'were', slip: 'rw_nearest_noun', why: '"Were" needs a plural subject, and what is central here is "the idea".' },
      { text: 'being', slip: 'rw_nonfinite', why: '"Being" cannot be the main verb, and "can say" belongs only to the part that explains the idea.' },
    ],
    solution: ['The sentence is turned around. Put it back in order: "The idea is central to both of them."', 'The subject is "the idea", which is singular, so the verb is "is".'],
    shape: { right: 'is', all: ['is', 'are', 'were', 'being'] },
  },
]

// ---------------------------------------------------------------------------------------------------------------
// The pronoun and its noun
// ---------------------------------------------------------------------------------------------------------------

/** `noun` owns `thing`; `near` is the noun with the other number that tempts the ear. */
function pronoun(key: string, pool: SatPool, level: SatLevel, count: Count, noun: string, thing: string, text: string): LanguageFrame {
  const [right, other] = count === 'one' ? ['its', 'their'] : ['their', 'its']
  return {
    key, v: 1, pool, kind: 'pronoun', level, text, right: right!,
    wrong: [
      { text: other!, slip: 'rw_pronoun_number', why: `"${capital(other!)}" is ${count === 'one' ? 'plural' : 'singular'}, but the ${thing} belong${/s$/.test(thing) ? '' : 's'} to "${noun}", which is ${count === 'one' ? 'singular' : 'plural'}.` },
      { text: "it's", slip: 'rw_contraction', why: `"It's" means "it is", and here a word has to say whose ${thing} ${/s$/.test(thing) ? 'they are' : 'it is'}.` },
      { text: "they're", slip: 'rw_contraction', why: `"They're" means "they are", and here a word has to say whose ${thing} ${/s$/.test(thing) ? 'they are' : 'it is'}.` },
    ],
    solution: [`Ask whose ${thing} the sentence means: the answer is "${noun}".`, `"${capital(noun)}" is ${count === 'one' ? 'singular' : 'plural'}, and the word that shows belonging has no apostrophe: "${right}".`],
    shape: { right: count, all: ['its', 'their', "it's", "they're"] },
  }
}

const PRONOUN: readonly LanguageFrame[] = [
  pronoun('frm-music-school', 'practice', 1, 'one', 'the music school', 'main hall',
    'The music school closed for the summer to repair the damage left by years of leaks. By September ______ main hall had a new roof and a floor that no longer creaked. The first concert was sold out, and the teachers put buckets on the stage as a joke about the old days, when rain had been part of the music.'),
  pronoun('frm-lichens', 'test', 1, 'many', 'lichens', 'tissues',
    'Lichens have no roots and take in water straight from rain and fog. Along with the water, ______ tissues soak up whatever else is in the air, so some kinds die out near busy roads. Scientists can map the dirty air of a city by noting which kinds are missing from its trees and walls.'),
  pronoun('frm-sun-probe', 'practice', 1, 'one', 'the spacecraft', 'main mirror',
    'The spacecraft has been taking pictures of the bright loops on the Sun for five years. A folding shade protects ______ main mirror from the heat whenever the camera is not in use. The shade has opened and closed more than nine thousand times, and it has stuck only once so far.'),
  pronoun('frm-puffins', 'test', 1, 'many', 'Atlantic puffins', 'short wings',
    'Atlantic puffins do not wait for small fish to come to the surface. When the birds dive after a school, ______ short wings beat under water like flippers. Back on land, a parent carries its catch home to the burrow in its beak, with several fish hanging out on each side at the same time.'),
  pronoun('frm-wool-guild', 'test', 2, 'one', 'the guild', 'inspectors',
    'The wool guild of the town was small, but it was strict. No bolts of cloth could be sold until ______ inspectors had measured them and pressed a lead seal into the edge. A weaver who sold cloth without the seal had to pay a fine, and the second time he lost his place in the market.'),
  pronoun('frm-saguaros', 'practice', 1, 'many', 'saguaro cacti', 'folded sides',
    'Saguaro cacti can take in a great deal of water after a summer storm. As the plants drink, ______ folded sides open out like an accordion. In the dry months that follow, they fold up again little by little as the stored water is used. A large plant can weigh several tons after good rains.'),
  version(2, pronoun('frm-craft-center', 'practice', 1, 'one', 'the craft center', 'old skylights',
    'The craft center stands in an old paint factory. Last year it covered ______ old skylights with a film that keeps out the harsh summer light. The weavers who rent space there had asked for this for years, because strong sun fades wool. The potters did not care either way.')),
  version(2, pronoun('frm-kelp', 'test', 2, 'many', 'the fronds', 'upper ends',
    'Fronds of giant kelp can rise a hundred feet from the seafloor. They have a gas-filled float at the base of each blade, and ______ upper ends spread out across the bright surface. From a boat, a thick stand of kelp looks like a brown meadow, with otters resting on top.')),
  pronoun('frm-harbor-museum', 'test', 1, 'one', 'the harbor museum', 'reading room',
    'The harbor museum was often crowded with visitors looking through old passenger lists. When it moved to a larger building, ______ reading room was given twenty new desks and a wall of windows. On most days half of them are taken before ten o\'clock, often by people who are tracing a grandparent.'),
  pronoun('frm-typesetters', 'practice', 2, 'many', 'early typesetters', 'eyes',
    'Early typesetters picked tiny metal letters from a wooden case and lined them up by hand in a small tray. They did the job quickly, although ______ eyes had to read every word upside down and backward. The fastest could pick up more than eighty letters in a single minute.'),
  pronoun('frm-textile-mill', 'test', 2, 'one', 'the textile mill', 'dam',
    'The textile mill sold the pastures and the row of brick houses that stood around it. It could not sell ______ dam, however, because the town drew its water from the pond behind it. Last year the two sides agreed to share the cost of repairs, and new gates will be put in this fall.'),
  pronoun('frm-cavefish', 'practice', 2, 'many', 'blind cavefish', 'bodies',
    'Blind cavefish live in water that no light ever reaches. With rows of tiny sense organs from head to tail, ______ bodies feel the faint push of the water when a rock or another animal is near. They can swim along the wall of a cave in total darkness and follow its shape.'),
  pronoun('frm-glacier', 'practice', 2, 'one', 'the glacier', 'meltwater',
    'The glacier has drawn back more than a mile since the first photographs were taken. Where it once pushed up ridges of broken stones, ______ meltwater now runs through a channel lined with willows. Birds that had not nested in the valley for centuries have come back to them.'),
  pronoun('frm-temple-joints', 'test', 2, 'many', 'the joints', 'shape',
    'In many old temples of Japan, the main beams meet in carefully cut wooden joints. The joints hold because of ______ shape, so a worn beam can be taken out and a new one fitted in its place. For large repairs, a whole building can even be taken apart and put together again.'),
]

// ---------------------------------------------------------------------------------------------------------------
// The new question types: every choice is written out
// ---------------------------------------------------------------------------------------------------------------

type Written = Pick<LanguageFrame, 'key' | 'pool' | 'level' | 'text' | 'right' | 'wrong' | 'solution'>
const written = (kind: string, right: string, all: readonly string[], f: Written): LanguageFrame => ({ v: 1, kind, shape: { right, all }, ...f })
const miss = (slip: string) => (text: string, why: string): FrameMiss => ({ text, slip, why })
const dangling = miss('rw_dangling')
const time = miss('rw_tense')
const noVerb = miss('rw_nonfinite')
const tooMany = miss('rw_extra_verb')
const owner = miss('rw_possessive_form')
const uneven = miss('rw_not_parallel')

/** No shape: the opening phrase itself settles these, so they stay out of the count (sat-rw.md 6, step 2). */
const modifier = (f: Written) => written('modifier', '', [], f)

const MODIFIER: readonly LanguageFrame[] = [
  // The sample item of sat-rw.md, section 8 (rw-fss-0001).
  modifier({
    key: 'frm-hurston', pool: 'practice', level: 2,
    text: 'The novelist who wrote *Their Eyes Were Watching God* was also a scholar of the stories that people tell one another. Trained as an anthropologist at Barnard College, ______',
    right: 'Zora Neale Hurston collected folktales in Florida and published many of them in *Mules and Men* in 1935.',
    wrong: [
      dangling('folktales in Florida were collected by Zora Neale Hurston, who published many of them in *Mules and Men* in 1935.', 'The opening phrase describes whatever comes right after the comma, so this says that the folktales were trained at Barnard.'),
      dangling('many of the folktales that Zora Neale Hurston collected in Florida were published in *Mules and Men* in 1935.', 'What comes right after the comma is "many of the folktales", and folktales cannot be trained as an anthropologist.'),
      dangling('Zora Neale Hurston\'s collection of folktales from Florida was published as part of *Mules and Men* in 1935.', 'The subject here is "collection", not Hurston, because the possessive only tells whose collection it was.'),
    ],
    solution: ['Ask who was trained as an anthropologist: Hurston was.', '"Hurston\'s collection" is a trap, because its main noun is "collection".', 'A phrase that opens a sentence describes the noun right after the comma, so that noun must be Hurston herself.'],
  }),
  modifier({
    key: 'frm-hummingbird', pool: 'practice', level: 2,
    text: 'People often suppose that only large, strong birds can fly over the open sea. The length of a journey says little about the size of the traveler. Weighing only a little more than a penny, ______',
    right: 'a ruby-throated hummingbird may cross the Gulf of Mexico in a single flight.',
    wrong: [
      dangling('the Gulf of Mexico may be crossed in a single flight by a ruby-throated hummingbird.', 'What comes right after the comma is the Gulf of Mexico, so this says that the Gulf weighs little more than a penny.'),
      dangling('a single flight may take a ruby-throated hummingbird across the Gulf of Mexico.', 'What comes right after the comma is "a single flight", and a flight has no weight.'),
      dangling('a ruby-throated hummingbird\'s flight may cross the Gulf of Mexico without a stop.', 'The subject here is "flight", because the possessive only tells whose flight it is.'),
    ],
    solution: ['Ask what weighs little more than a penny: the bird does.', 'The noun right after the comma has to be the bird itself, not its flight and not the Gulf.'],
  }),
  modifier({
    key: 'frm-east-room-portrait', pool: 'practice', level: 3,
    text: 'A name on a wall is easy to believe. For two centuries nobody asked who had really painted the quiet portrait in the east room. Long credited to a famous master, ______',
    right: 'the portrait was shown to be the work of his youngest pupil by a signature found under the frame.',
    wrong: [
      dangling('a signature found under the frame showed that the portrait was the work of his youngest pupil.', 'This says that the signature was credited to the master, but nobody had seen the signature before.'),
      dangling('his youngest pupil was shown by a signature found under the frame to have painted the portrait.', 'This says that the pupil was credited to the master, but what people had credited to him was the portrait.'),
      dangling('the portrait\'s frame was found to hide a signature that proved it the work of his youngest pupil.', 'The subject here is "frame", because the possessive only tells which frame it is.'),
    ],
    solution: ['Ask what had long been credited to a famous master: the portrait had.', 'All four choices tell the same story, but only one puts "the portrait" itself right after the comma.'],
  }),
  modifier({
    key: 'frm-alice-ball', pool: 'test', level: 2,
    text: 'In 1915 doctors had an oil that seemed to help against leprosy, but the body could hardly absorb it. Working as a chemist at the College of Hawaii, ______ She was only twenty-three years old.',
    right: 'Alice Ball found a way to turn the oil into a form that could be injected.',
    wrong: [
      dangling('a way to turn the oil into a form that could be injected was found by Alice Ball.', 'What comes right after the comma is "a way", and a way cannot work as a chemist.'),
      dangling('the oil was turned by Alice Ball into a form that could be injected.', 'What comes right after the comma is "the oil", so this says that the oil worked as a chemist.'),
      dangling('Alice Ball\'s new method turned the oil into a form that could be injected.', 'The subject here is "method", because the possessive only tells whose method it was.'),
    ],
    solution: ['Ask who was working as a chemist: Alice Ball was.', 'The noun right after the comma has to be Alice Ball herself, not her method and not the oil.'],
  }),
  modifier({
    key: 'frm-teacher-diary', pool: 'test', level: 3,
    text: 'The town\'s official history passes over the ten years between the two fires in a single line. Unlike that history, ______ She writes about the price of nails, the names of new babies, and the first day of school in a tent.',
    right: 'the diary of a schoolteacher describes those years almost week by week.',
    wrong: [
      dangling('those years are described almost week by week in the diary of a schoolteacher.', 'This compares the history with "those years", but a history can only be unlike another account.'),
      dangling('a schoolteacher describes those years almost week by week in her diary.', 'This compares the history with a person, when it is the diary that differs from it.'),
      dangling('almost every week of those years is described in the diary of a schoolteacher.', 'This compares the history with "every week", but a history can only be unlike another account.'),
    ],
    solution: ['"Unlike that history" needs something that can be compared with a history: another account of the same years.', 'The noun right after the comma has to be the diary, and only one choice puts it there.'],
  }),
  modifier({
    key: 'frm-timetable-note', pool: 'test', level: 3,
    text: 'A scrap of paper can settle an old question. Historians knew that the two mathematicians had written to each other, but not whether they had ever met. Once dismissed as a scribble, ______',
    right: 'a note in the margin of a train timetable now suggests that they had dinner together in 1904.',
    wrong: [
      dangling('historians now see a note in the margin of a train timetable as a sign that they had dinner together in 1904.', 'This says that the historians were dismissed as a scribble, when it was the note that they had dismissed.'),
      dangling('the margin of a train timetable now holds the best sign that they had dinner together in 1904.', 'The margin is only the place; what looked like a scribble was the note written in it.'),
      dangling('their dinner together in 1904 is now suggested by a note in the margin of a train timetable.', 'This says that the dinner was dismissed as a scribble, and a dinner cannot be one.'),
    ],
    solution: ['Ask what could be dismissed as a scribble: something written by hand.', 'The noun right after the comma has to be the note, and only one choice puts it there.'],
  }),
]

const TIMES = ['past', 'present', 'future', 'perfect'] as const

const TENSE: readonly LanguageFrame[] = [
  written('tense', 'past', TIMES, {
    key: 'frm-galileo', pool: 'practice', level: 2,
    text: 'In the winter of 1609 to 1610, Galileo turned a telescope toward the night sky and saw mountains on the Moon. That same March he ______ what he had seen in a short book. The book sold out within days. It also told of four small moons of Jupiter, which nobody had ever reported before.',
    right: 'described',
    wrong: [
      time('describes', 'The passage tells of 1609 and 1610 in the past tense ("turned", "saw"), and the present does not fit there.'),
      time('will describe', '"That same March" was in 1610, so nothing about it lies in the future.'),
      time('has described', '"Has described" does not go with a time that is over, and "that same March" is over.'),
    ],
    solution: ['Look for what fixes the time: "1610", "turned", "saw", and "that same March".', 'All of it is over and done, so the simple past is right: "described".'],
  }),
  written('tense', 'perfect', TIMES, {
    key: 'frm-mauna-loa', pool: 'practice', level: 2,
    text: 'Since 1958 scientists at a station on Mauna Loa, in Hawaii, ______ the amount of carbon dioxide in the air almost without a break. The long record shows a small rise and fall every year on top of a steady climb. It is one of the longest series of its kind.',
    right: 'have measured',
    wrong: [
      time('measured', '"Since 1958" reaches from then until now, and the simple past would leave out the present.'),
      time('will measure', '"Since 1958" looks back and not ahead, so the future does not fit.'),
      time('measure', '"Since 1958" reaches back into the past, and the simple present does not.'),
    ],
    solution: ['Look for what fixes the time: "since 1958" starts in the past and runs until now.', 'That is the job of the present perfect: "have measured".'],
  }),
  written('tense', 'past perfect', ['past perfect', 'perfect', 'present', 'future perfect'], {
    key: 'frm-last-ferries', pool: 'practice', level: 3,
    text: 'For eighty years the only way across the strait was by boat, and the timetable ruled everyone\'s day. By the time the bridge opened in 1931, ferries ______ nearly ninety million passengers. A few of the old boats stayed on for visitors, and one of them is a restaurant today.',
    right: 'had carried',
    wrong: [
      time('have carried', '"Have carried" counts up to today, but this count stops when the bridge opened in 1931.'),
      time('carry', 'The count ended in 1931, so the present does not fit.'),
      time('will have carried', '"Will have carried" looks ahead to a future date, and 1931 is long past.'),
    ],
    solution: ['There are two times here: the opening of the bridge in 1931, and the years of ferries before it.', 'What was finished before another past event takes "had": "had carried".'],
  }),
  written('tense', 'present', ['present', 'past', 'past perfect', 'past -ing'], {
    key: 'frm-dahlias', pool: 'test', level: 2,
    text: 'Dahlias cannot live through a frozen winter in the ground. Each year, after the first frost blackens the leaves, the gardeners ______ the roots and store them in boxes of dry sand. They label every box with the color of the flower, since the roots of a red dahlia and a white one look exactly the same.',
    right: 'dig up',
    wrong: [
      time('dug up', 'The gardeners "store" the roots each year, and both verbs have to be in the same time.'),
      time('had dug up', '"Had dug up" goes with an earlier time in the past, but this happens every year.'),
      time('were digging up', '"Each year" and "store" describe a habit in the present, not something going on in the past.'),
    ],
    solution: ['Look for what fixes the time: "each year", "blackens", and "store" all describe a habit.', 'A habit takes the simple present: they "dig up" the roots and "store" them.'],
  }),
  written('tense', 'future', ['future', 'past', 'perfect', 'past -ing'], {
    key: 'frm-seed-jars', pool: 'test', level: 3,
    text: 'The seeds were sealed in glass jars in 2001, and nobody has touched them since. Beginning in 2051, when the first jars are due to be opened, researchers ______ a few seeds from each one to learn how long they can stay alive. The last jar will wait until 2101.',
    right: 'will plant',
    wrong: [
      time('planted', 'The jars are still sealed, so nobody can have planted seeds from them in the past.'),
      time('have planted', '"Have planted" says that it is already done, but the first jars open only in 2051.'),
      time('were planting', '"Were planting" is a past time, and nobody has touched the seeds since 2001.'),
    ],
    solution: ['There are two times here: the sealing in 2001, and the opening that is due in 2051.', '"Beginning in 2051" lies ahead, so the future is right: "will plant".'],
  }),
  written('tense', 'past', TIMES, {
    key: 'frm-dictionary', pool: 'test', level: 3,
    text: 'The dictionary was never meant to take a lifetime. Its editor collected the first slips of paper in 1857, promised a finished book within ten years, and ______ only as far as the letter M before he retired in 1889. His daughter and three assistants finished the work in 1911.',
    right: 'got',
    wrong: [
      time('gets', 'The list says what he did, "collected" and "promised", so the third verb has to be past as well.'),
      time('will get', 'He retired in 1889, so nothing in his work lies in the future.'),
      time('has got', '"Has got" reaches up to the present, but his work ended in 1889.'),
    ],
    solution: ['The sentence lists three things that the editor did: he "collected", he "promised", and he ______.', 'All three belong to the years before 1889, so the third is also in the simple past: "got".'],
  }),
]

const FINITE: readonly LanguageFrame[] = [
  written('finite', 'main', ['main', 'ing', 'to', 'having'], {
    key: 'frm-tern-summers', pool: 'practice', level: 2,
    text: 'Many birds fly a few hundred miles to escape the cold. The arctic tern, which flies from one polar region to the other and back each year, ______ two summers in every twelve months. It arrives in the far north when the days are longest there, and it leaves for the far south as they grow short.',
    right: 'sees',
    wrong: [
      noVerb('seeing', 'The verb "flies" belongs only to the part between the commas, so with "seeing" the tern has no main verb.'),
      noVerb('to see', '"To see" cannot carry the sentence, and "flies" belongs only to the part between the commas.'),
      noVerb('having seen', '"Having seen" describes the tern but does not say what it does, so the main verb is still missing.'),
    ],
    solution: ['Take out the part between the commas: "The arctic tern ______ two summers in every twelve months."', 'What is left needs a main verb, and only "sees" can be one.'],
  }),
  written('finite', 'ing', ['main', 'ing', 'to', 'past'], {
    key: 'frm-potter-bowl', pool: 'practice', level: 2,
    text: 'The kiln had cooled all night, and the whole class gathered to look inside. The potter, ______ that the glaze had run, set the tall bowl aside without a word. Then she smiled and pointed to the crack in the smallest cup, the one that everybody had expected to fail, which had turned a deep and even blue.',
    right: 'seeing',
    wrong: [
      tooMany('sees', 'The main verb is "set", and a second main verb cannot stand between the commas with nothing to join it.'),
      tooMany('saw', 'The potter already has a main verb, "set", and "saw" would be a second one with nothing to join them.'),
      tooMany('to see', '"To see" would name a purpose, but the text gives the reason why the potter set the bowl aside.'),
    ],
    solution: ['Take out the part between the commas: "The potter set the tall bowl aside." The main verb is already there.', 'The part between the commas only says why, so it takes a describing form: "seeing".'],
  }),
  written('finite', 'main', ['main', 'ing', 'to', 'past'], {
    key: 'frm-undated-letter', pool: 'practice', level: 3,
    text: 'A letter with no date can still betray its age. A mention of snow in May, together with the price of bread in the last line, now ______ historians two clues to the year in which this one was written. Neither clue would be enough on its own, because snow fell late in several years.',
    right: 'gives',
    wrong: [
      noVerb('giving', '"Giving" cannot be the main verb, and "was written" belongs only to the part about the year.'),
      noVerb('to give', '"To give" cannot be the main verb, and "was written" belongs only to the part about the year.'),
      time('gave', 'The word "now" puts the clues in the present, so the past does not fit.'),
    ],
    solution: ['Take out the part between the commas: "A mention of snow in May now ______ historians two clues."', 'A main verb is missing, and "now" asks for the present: "gives".'],
  }),
  version(2, written('finite', 'main', ['main', 'ing', 'to', 'past'], {
    key: 'frm-heron', pool: 'test', level: 2,
    text: 'A heron can stand in one place for so long that it looks like a dead branch. The bird, waiting in the shallows with its neck drawn back, ______ in a fraction of a second when a fish comes near. It swallows the fish whole and goes back to waiting, one foot in front of the other.',
    right: 'strikes',
    wrong: [
      noVerb('striking', '"Waiting" and "striking" only describe the bird, so the sentence never gets a main verb.'),
      noVerb('to strike', '"To strike" cannot carry the sentence, and "comes" belongs only to the part that opens with "when".'),
      time('struck', 'The text tells what a heron always does ("can stand", "comes"), so the past does not fit.'),
    ],
    solution: ['Take out the part between the commas: "The bird ______ in a fraction of a second when a fish comes near."', 'What is left needs a main verb in the present, to go with "comes": "strikes".'],
  })),
  written('finite', 'main', ['main', 'ing', 'to', 'having'], {
    key: 'frm-lighthouse-claim', pool: 'test', level: 3,
    text: 'The story has been repeated in every guidebook since 1950. The belief that the tower was built as a lighthouse, popular as it still is with visitors, ______ on a single date that someone misread in a land record. The builder\'s own letters call it a water tower.',
    right: 'rests',
    wrong: [
      noVerb('resting', '"Was built" and "is" belong to smaller parts of the sentence, so with "resting" the belief has no main verb.'),
      noVerb('to rest', '"To rest" cannot be the main verb, and "was built" belongs only to the part that opens with "that".'),
      noVerb('having rested', '"Having rested" describes the belief but says nothing about it, so the main verb is still missing.'),
    ],
    solution: ['Find the subject and take out what hangs on it: "The belief ______ on a single date".', '"Was built" says what is believed and "is" belongs to the part between the commas, so the main verb is still missing: "rests".'],
  }),
  written('finite', 'ing', ['main', 'ing', 'to', 'past'], {
    key: 'frm-patient-historian', pool: 'test', level: 3,
    text: 'The historian was known for her patience with small towns. She read every page of their records before she wrote a word, ______ nothing as typical until she had seen the whole. Her readers sometimes complain about the length of her books, but nobody has yet found a wrong date in any of them.',
    right: 'accepting',
    wrong: [
      tooMany('accepts', 'The main verb is "read", and a second one cannot follow the comma with nothing to join it.'),
      tooMany('accepted', '"Accepted" would be a second main verb beside "read", with only a comma between them.'),
      tooMany('to accept', '"To accept" would name a purpose, but the text says how she worked while she read.'),
    ],
    solution: ['The sentence is complete at "a word": "She read every page of their records before she wrote a word."', 'What follows the comma only adds how she did it, so it takes a describing form: "accepting".'],
  }),
]

const POSSESS: readonly LanguageFrame[] = [
  written('possess', 'plain s', ['plain s', "s'", "'s", 'other word'], {
    key: 'frm-storm-barns', pool: 'practice', level: 2,
    text: 'The storm took the roofs off two farms at the end of the valley road and flattened the fences between them. Volunteers helped the two ______ before winter came. One of the new roofs is painted bright red, so that nobody in the valley will forget that week in October.',
    right: 'farmers rebuild their barns',
    wrong: [
      owner("farmers' rebuild their barns", 'The apostrophe says that something belongs to the farmers, but the next word, "rebuild", is what they do.'),
      owner("farmer's rebuild their barns", '"Two" asks for more than one farmer, and nothing here belongs to a single one.'),
      miss('rw_contraction')("farmers rebuild they're barns", '"They\'re" means "they are", and here a word has to say whose barns they were.'),
    ],
    solution: ['"Two" makes the noun plural, and what follows it is a verb, "rebuild", so nothing belongs to the farmers yet.', 'A plain plural has no apostrophe, and the barns are theirs: "farmers rebuild their barns".'],
  }),
  written('possess', "s' s", ["s' s", "'s s", 's s', "s' 's"], {
    key: 'frm-village-banners', pool: 'practice', level: 2,
    text: 'On the day of the race, boats from all nine villages line up along the quay. The ______ hang side by side from the bridge, and every crew looks for its own. The oldest one shows a blue fish on a yellow field. It has been mended so often that hardly a thread of the first cloth is left.',
    right: "villages' banners",
    wrong: [
      owner("village's banners", '"Village\'s" speaks of one village, but the banners come from all nine.'),
      owner('villages banners', 'The banners belong to the villages, and without an apostrophe nothing shows that.'),
      owner("villages' banner's", 'Nothing belongs to the banners here, so "banners" is a plain plural.'),
    ],
    solution: ['Ask what belongs to whom: the banners belong to the nine villages.', 'More than one owner takes the apostrophe after the s, and the banners are a plain plural: "villages\' banners".'],
  }),
  written('possess', "'s s", ["s' s", "'s s", 's s', "s' 's"], {
    key: 'frm-last-weaver', pool: 'practice', level: 3,
    text: 'Three weavers shared the workshop, one after another, and most of their cloth looks alike. The last ______ stand apart, because she was the only one who learned to work without a pattern. The museum has eleven of them, and no two are alike in color or in size.',
    right: "weaver's designs",
    wrong: [
      owner("weavers' designs", '"She was the only one" shows that the owner is one weaver, and this form speaks of several.'),
      owner('weavers designs', 'The designs belong to the weaver, and without an apostrophe nothing shows that.'),
      owner("weavers' design's", 'The owner is a single weaver, and nothing belongs to the designs, so both apostrophes are wrong.'),
    ],
    solution: ['How many owners are there? "She was the only one" points to a single weaver.', 'One owner takes \'s, and the designs are a plain plural: "weaver\'s designs".'],
  }),
  written('possess', "s' s", ["s' s", "'s s", 's s', "s' 's"], {
    key: 'frm-two-doctors', pool: 'test', level: 2,
    text: 'Two country doctors worked side by side in the valley for thirty years. The ______ are now in the town library, where the two handwritings are easy to tell apart. One wrote in tall, neat letters, and the other seems always to have been in a hurry to get back to a patient.',
    right: "doctors' notebooks",
    wrong: [
      owner("doctor's notebooks", '"Doctor\'s" speaks of one doctor, but the notebooks are in two handwritings.'),
      owner('doctors notebooks', 'The notebooks belong to the doctors, and without an apostrophe nothing shows that.'),
      owner("doctors' notebook's", 'Nothing belongs to the notebooks here, so "notebooks" is a plain plural.'),
    ],
    solution: ['Ask what belongs to whom: the notebooks belong to both doctors.', 'More than one owner takes the apostrophe after the s, and the notebooks are a plain plural: "doctors\' notebooks".'],
  }),
  written('possess', 'plain s', ['plain s', "s'", "'s", 'other word'], {
    key: 'frm-river-name', pool: 'test', level: 3,
    text: 'On the new maps the river has a number and no name. The valley\'s older ______ by a name that means "the one that changes its mind." They have reason to call it that. Twice in the last hundred years it has left its bed after heavy rain and has cut a new one through somebody\'s field.',
    right: 'residents call it',
    wrong: [
      owner("residents' call it", 'The apostrophe says that something belongs to the residents, but the next word, "call", is what they do.'),
      owner("resident's call it", 'This speaks of something that belongs to one resident, but "call" is a verb with several people as its subject.'),
      owner('residents call its', '"Its" shows belonging, and here the river is simply what they call by a name.'),
    ],
    solution: ['"The valley\'s" already shows who belongs to what; the noun after it is the subject, and "call" is its verb.', 'A subject that owns nothing is a plain plural, and what they call by a name is "it": "residents call it".'],
  }),
  written('possess', "'s s", ["s' s", "'s s", 's s', "s' 's"], {
    key: 'frm-two-sisters', pool: 'test', level: 3,
    text: 'The two sisters wrote home every week, and the family kept everything. The older ______ are full of drawings, while the younger one\'s are mostly about the weather and the price of coal. Read together, they give a full picture of life in the mining town.',
    right: "sister's letters",
    wrong: [
      owner("sisters' letters", '"The younger one\'s" speaks of one sister, so "the older" has to be one sister as well.'),
      owner('sisters letters', 'The letters belong to the sister, and without an apostrophe nothing shows that.'),
      owner("sisters' letter's", 'The owner is one sister, and nothing belongs to the letters, so both apostrophes are wrong.'),
    ],
    solution: ['How many owners are there? "The older" is set against "the younger one\'s", so each time it is one sister.', 'One owner takes \'s, and the letters are a plain plural: "sister\'s letters".'],
  }),
]

const PARALLEL: readonly LanguageFrame[] = [
  written('parallel', 'to', ['to', 'ing', 'noun', 'clause'], {
    key: 'frm-apprentices', pool: 'practice', level: 2,
    text: 'The workshop takes in three new apprentices every autumn, and nobody paints a picture before spring. In the first months they learn to mix pigments, to stretch canvas, and ______ By April their hands know the work, and the first small paintings are begun.',
    right: 'to prepare wood panels.',
    wrong: [
      uneven('preparing wood panels.', 'The other two items are "to mix" and "to stretch", and "preparing" changes the form.'),
      uneven('the preparation of wood panels.', 'The other two items are verbs with "to", and this one is a noun.'),
      uneven('they prepare wood panels.', 'The other two items are verbs with "to", and this one is a whole new sentence.'),
    ],
    solution: ['The list says what they learn: "to mix pigments, to stretch canvas, and ______".', 'Items joined by "and" take the same form, so the third is also a verb with "to": "to prepare wood panels".'],
  }),
  written('parallel', 'clause', ['clause', 'full', 'ing', 'noun'], {
    key: 'frm-weaver-returns', pool: 'practice', level: 3,
    text: 'The weaver closed her shop in the city and moved back to the village where she had learned her trade. She left not because she lacked orders but ______ She has eleven pupils now. The youngest is nine and the oldest is seventy-four, and all of them began with the same simple belt.',
    right: 'because she wanted to teach.',
    wrong: [
      uneven('she wanted to teach.', '"Not" is followed by "because", and "but" has to be followed by "because" too.'),
      uneven('wanting to teach.', '"Not" is followed by "because she lacked", and "wanting" changes the form.'),
      uneven('the wish to teach.', '"Not" is followed by "because she lacked", and this is only a noun.'),
    ],
    solution: ['"Not ... but" sets two reasons side by side, and the first is "because she lacked orders".', 'The second takes the same form: "because she wanted to teach".'],
  }),
  written('parallel', 'ing', ['ing', 'to', 'past', 'noun'], {
    key: 'frm-keeper-log', pool: 'test', level: 2,
    text: 'The keeper of the lighthouse was alone for most of the year, but he was never idle. His days were filled with trimming the lamp, painting the railings, and ______ Historians now use that log to trace boats that never reached their harbors.',
    right: 'keeping a log of every passing ship.',
    wrong: [
      uneven('to keep a log of every passing ship.', 'The other two items are "trimming" and "painting", and "to keep" changes the form.'),
      uneven('kept a log of every passing ship.', 'The other two items are "trimming" and "painting", and "kept" is a past tense that does not fit after "with".'),
      uneven('he kept a log of every passing ship.', 'The other two items are "trimming" and "painting", and this one is a whole new sentence.'),
    ],
    solution: ['The list says what filled his days: "trimming the lamp, painting the railings, and ______".', 'Items joined by "and" take the same form, so the third also has an -ing word: "keeping a log".'],
  }),
  written('parallel', 'noun', ['noun', 'full', 'ing', 'to'], {
    key: 'frm-one-reviewer', pool: 'test', level: 3,
    text: 'The novel sold poorly when it appeared, and only one reviewer saw what it was worth. She praised its patience, its refusal to explain itself, and ______ Forty years later a new edition carried her words on its cover, and this time the book sold a hundred thousand copies in a year.',
    right: 'its quiet final scene.',
    wrong: [
      uneven('it ends with a quiet scene.', 'The other two things she praised are nouns, and this one is a whole new sentence.'),
      uneven('ending with a quiet scene.', 'The other two items are nouns with "its", and "ending" changes the form.'),
      uneven('to end with a quiet scene.', 'The other two items are nouns with "its"; "to explain" is only a part of the second one.'),
    ],
    solution: ['The list names what she praised: "its patience, its refusal to explain itself, and ______".', 'The items are nouns with "its" in front, so the third is one too: "its quiet final scene".'],
  }),
]

export const FORM_FRAMES: readonly LanguageFrame[] = [...AGREE, ...PRONOUN, ...MODIFIER, ...TENSE, ...FINITE, ...POSSESS, ...PARALLEL]
