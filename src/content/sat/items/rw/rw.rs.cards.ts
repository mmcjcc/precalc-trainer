/**
 * Fact cards for the synthesis questions (sat-rw.md 3.5). Every sentence of a card is true to its notes and says nothing
 * that they do not say, so only the goal decides. For each goal a sentence is one of three things:
 * - `right`: it does the whole job;
 * - in `near`: a fair reader could say that it does the job as well, so it is never shown with this goal;
 * - in `wrong`: it misses the goal, with the slip and one sentence that says what it does instead. `close` marks one that
 *   does part of the job or nearly does it: level 2 shows at least one of these, level 3 at least two.
 *
 * Markup as in the bank: *stars* for italics. When a visible word changes, raise `v`: the card then needs a new reading.
 * Sources of the facts, topics and reviews: review/rw.rs.frames.json, under the card's `key`.
 */
import type { SatLevel, SatPool } from '../../types'

/** What the student wants to do, for the counts in the test. */
export type RsGoalKind = 'introduce-new' | 'known-readers' | 'similarity' | 'difference' | 'explain' | 'aim' | 'result' | 'generalize' | 'argue'

export type RsSlip = 'rw_misses_goal' | 'rw_half_goal' | 'rw_wrong_audience'

export interface RsMiss {
  slip: RsSlip
  why: string
  close?: true
}

export interface RsGoal {
  kind: RsGoalKind
  /** After "The student wants to". */
  ask: string
  right: string
  near?: string[]
  wrong: Record<string, RsMiss>
  /** Two or three steps; the last one says why the right sentence does the job. */
  solution: string[]
}

export interface RsCard {
  id: string
  /** Also the item's family and its topicKey: no two questions of one test share it. */
  key: string
  v: number
  pool: SatPool
  level: SatLevel
  notes: string[]
  sentences: Record<string, string>
  goals: RsGoal[]
}

const misses = (why: string): RsMiss => ({ slip: 'rw_misses_goal', why })
const half = (why: string): RsMiss => ({ slip: 'rw_half_goal', why })
const audience = (why: string): RsMiss => ({ slip: 'rw_wrong_audience', why })
const close = (miss: RsMiss): RsMiss => ({ ...miss, close: true })

export const RS_CARDS: readonly RsCard[] = [
  // -------------------------------------------------------------------------------------------------------------
  // Practice
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0001',
    key: 'mary-golda-ross',
    v: 2,
    pool: 'practice',
    level: 2,
    notes: [
      'Mary Golda Ross (1908–2008) was a Cherokee mathematician and engineer.',
      'She was hired by the aircraft company Lockheed in 1942.',
      'In 1952 she was one of the forty founding members of Skunk Works, a secret design group at Lockheed.',
      'Much of her work there is still classified.',
      'She is pictured on a United States one-dollar coin issued in 2019.',
    ],
    sentences: {
      engineer:
        'Mary Golda Ross, a Cherokee mathematician and engineer, was one of the forty founding members of Skunk Works, a secret design group at the aircraft company Lockheed.',
      coin: 'Mary Golda Ross, a mathematician who was born in 1908 and died in 2008, is pictured on a United States one-dollar coin that was issued in 2019, eleven years after her death.',
      tenYears:
        'Ten years after she was hired by the aircraft company Lockheed, Ross became one of the forty founding members of Skunk Works, where much of her work is still classified.',
      pictured:
        'Much of the work that Ross did at Skunk Works, where she was a founding member in 1952, is still classified, but she is now pictured on a United States one-dollar coin.',
      issued:
        'The one-dollar coin that pictures Ross was issued by the United States in 2019, eleven years after her death and sixty-seven years after she helped to found Skunk Works.',
    },
    goals: [
      {
        kind: 'introduce-new',
        ask: "introduce Ross's work as an engineer to an audience that has never heard of her",
        right: 'engineer',
        wrong: {
          coin: misses('This introduces her, but it says nothing about her work as an engineer.'),
          tenYears: close(audience('It never says who Ross was or what Skunk Works did, so new readers would be lost.')),
          pictured: audience('This reads as if the audience already knows Ross and Skunk Works, and it never says that she was an engineer.'),
          issued: misses('This is about the coin, and it never says who Ross was or that she was an engineer.'),
        },
        solution: [
          'The goal has two parts: her work as an engineer, and readers who have never heard of her.',
          'So the sentence must say who she was and also explain any name that new readers would not know.',
          'Only one choice names her work and explains what Skunk Works and Lockheed were.',
        ],
      },
      {
        kind: 'known-readers',
        ask: 'tell readers who already know who Ross was about the coin that shows her',
        right: 'issued',
        // It brings the coin in at the end, so a fair reader could choose it too.
        near: ['pictured'],
        wrong: {
          coin: close(audience('It does tell about the coin, but it stops to explain who Ross was, which these readers already know.')),
          engineer: misses('This says who Ross was and where she worked, and it leaves the coin out.'),
          tenYears: misses('This is about how Ross came to Skunk Works, and the coin is never mentioned.'),
        },
        solution: [
          'Two things are asked for: the coin has to be in the sentence, and the readers already know who Ross was.',
          'Two choices mention the coin, and one of them introduces Ross with her profession and her dates.',
          'The other one is about the coin from beginning to end and uses her name without an introduction, which suits readers who know her.',
        ],
      },
      {
        kind: 'explain',
        ask: "show how Ross's place at Lockheed changed over time",
        right: 'tenYears',
        wrong: {
          engineer: close(half('This gives her place in the design group but no earlier point to compare it with, so no change is shown.')),
          pictured: half('This names one moment at Lockheed, the founding of Skunk Works, and then turns to the coin.'),
          coin: misses('This is about her life span and the coin, and Lockheed does not appear in it.'),
          issued: half('This names one moment at Lockheed, the founding of Skunk Works, and uses it only to date the coin.'),
        },
        solution: [
          'A change over time needs an earlier point and a later one.',
          'The notes give 1942, when Lockheed hired her, and 1952, when she helped to found Skunk Works.',
          'Only the sentence that begins ten years after she was hired holds both points.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0002',
    key: 'kora-mbira',
    v: 2,
    pool: 'practice',
    level: 1,
    notes: [
      'The kora is played in West Africa and has twenty-one strings.',
      'The mbira is played in Zimbabwe and has metal tines fixed to a wooden board.',
      'Players pluck both instruments by hand.',
      'The body of a kora is half of a large gourd.',
      'The mbira is often set inside a gourd, which makes it louder.',
    ],
    sentences: {
      both: 'The kora and the mbira are plucked by hand, and a gourd is used with each of them.',
      parts: 'The kora has twenty-one strings, while the mbira has metal tines fixed to a wooden board.',
      where: 'The kora and the mbira are played in different places: one in West Africa and the other in Zimbabwe.',
      mbira: 'The mbira, an instrument from Zimbabwe, has metal tines that are plucked by hand.',
      koraBody: 'The kora, which has twenty-one strings, is made with half of a large gourd as its body.',
      louder: 'The mbira is often set inside a gourd, which makes it louder than it is without one.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'point out something that the two instruments have in common',
        right: 'both',
        wrong: {
          parts: misses('This sets the instruments apart by what they are made of.'),
          where: misses('This names both instruments, but it tells how they differ: each is played in a place of its own.'),
          mbira: half('This describes only the mbira, so nothing is shared with the kora.'),
          koraBody: half('This describes only the kora, so nothing is shared with the mbira.'),
          louder: half('This tells what a gourd does for the mbira and leaves the kora out.'),
        },
        solution: ['Something in common has to be true of both instruments at once, so a sentence that names both and then sets them apart is not enough.', 'The notes say that both are plucked by hand and that a gourd is used with each, and one sentence says so.'],
      },
      {
        kind: 'difference',
        ask: 'point out a difference in how the two instruments are built',
        right: 'parts',
        wrong: {
          where: half('This is a difference, but it is about where they are played and not how they are built.'),
          both: misses('This tells what the two instruments share.'),
          koraBody: half('This tells how the kora is built but never mentions the mbira.'),
          mbira: half('This tells how the mbira is built but never mentions the kora.'),
          louder: half('This tells what a gourd does for the mbira and never mentions the kora.'),
        },
        solution: ['The sentence must name both instruments and say how each one is made.', 'Strings on one and metal tines on the other are a difference in how they are built.'],
      },
      {
        kind: 'introduce-new',
        ask: 'introduce the mbira to readers who have never heard of it',
        right: 'mbira',
        near: ['parts'],
        wrong: {
          louder: audience('This never says what a mbira is, so new readers would have to guess.'),
          where: audience('This gives the country where the mbira is played but not what it looks like or how it is played.'),
          koraBody: misses('This introduces the other instrument, the kora.'),
          both: audience('This never says what the mbira is or where it comes from.'),
        },
        solution: ['New readers need to know what the thing is before anything else.', 'One sentence says that the mbira is an instrument, where it comes from, what it has, and how it is played.'],
      },
    ],
  },
  {
    id: 'rw-rs-0003',
    key: 'platypus-echidna',
    v: 2,
    pool: 'practice',
    level: 1,
    notes: [
      'The platypus and the short-beaked echidna are mammals that lay eggs.',
      'Both feed their young on milk.',
      'The platypus has webbed feet and finds its food in rivers and streams.',
      'The short-beaked echidna has sharp spines on its back.',
      'It eats ants and termites, which it catches with a long, sticky tongue.',
    ],
    sentences: {
      both: 'The platypus and the short-beaked echidna lay eggs, and they feed their young on milk.',
      food: 'The platypus finds its food in rivers and streams, while the short-beaked echidna eats ants and termites.',
      body: 'The platypus and the short-beaked echidna do not look alike: one has webbed feet, and the other has spines.',
      tongue: 'The short-beaked echidna catches ants and termites with its long, sticky tongue.',
      platypus: 'The platypus, a mammal with webbed feet, finds its food in rivers and streams.',
      echidna: 'The short-beaked echidna, a mammal that lays eggs, has sharp spines on its back.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'point out a way in which the two animals are alike',
        right: 'both',
        wrong: {
          body: misses('This names both animals, but it tells how their bodies differ.'),
          food: misses('This shows that the two animals feed in different ways.'),
          platypus: half('This describes the platypus alone, so it cannot show what the two animals share.'),
          echidna: half('This describes the echidna alone, so it cannot show what the two animals share.'),
          tongue: half('This tells how the echidna feeds and leaves the platypus out.'),
        },
        solution: ['To show that two animals are alike, the sentence has to say one thing that is true of both, and not only name them together.', 'Laying eggs and feeding the young on milk are true of both, and one sentence says so.'],
      },
      {
        kind: 'difference',
        ask: 'point out a difference in how the two animals feed',
        right: 'food',
        wrong: {
          body: half('This is a difference between their bodies, and food is not mentioned.'),
          tongue: half('This tells how the echidna feeds but leaves the platypus out.'),
          platypus: half('This tells where the platypus feeds but leaves the echidna out.'),
          both: misses('This tells what the two animals have in common.'),
          echidna: misses('This describes the echidna, and food is not mentioned.'),
        },
        solution: ['The goal asks for a difference, for both animals, and for food.', 'Only one sentence tells how each of the two feeds: one in rivers and streams, the other on ants and termites.'],
      },
      {
        kind: 'explain',
        ask: 'explain how the short-beaked echidna gets hold of its food',
        right: 'tongue',
        wrong: {
          echidna: misses('This describes the echidna but says nothing about food.'),
          food: half('This says what the echidna eats but not how it gets hold of it.'),
          platypus: misses('This is about the other animal, the platypus.'),
          body: misses('This compares the bodies of the two animals and leaves food out.'),
          both: misses('This tells what the two animals have in common and leaves out how they find their food.'),
        },
        solution: ['"How" asks for the way it is done, not for what is eaten.', 'The notes say that the echidna uses a long, sticky tongue, and one sentence gives that answer.'],
      },
    ],
  },
  {
    id: 'rw-rs-0004',
    key: 'ghazal-pantoum',
    v: 2,
    pool: 'practice',
    level: 2,
    notes: [
      'A ghazal is a poem of at least five couplets.',
      'Both lines of its first couplet end with the same word or phrase, and so does the second line of every later couplet.',
      'A pantoum is a poem of four-line stanzas.',
      'The second and fourth lines of each stanza return as the first and third lines of the next one.',
      'The ghazal began in Arabia, and the pantoum began in what is now Malaysia.',
    ],
    sentences: {
      both: 'The ghazal and the pantoum are built on repetition: words from one part of the poem return in the parts that follow.',
      unit: 'A ghazal brings back a word or phrase at the end of its couplets, whereas a pantoum brings back whole lines of one stanza in the next.',
      form: 'The ghazal and the pantoum are divided in different ways: the one into at least five couplets and the other into stanzas of four lines.',
      pantoumHow: 'In a pantoum, the second and fourth lines of one stanza are used again as the first and third lines of the stanza after it.',
      ghazalHow: 'In a ghazal, the word or phrase that ends both lines of the first couplet also ends the second line of every couplet after it.',
      origin: 'The ghazal and the pantoum come from two parts of the world: the one began in Arabia and the other in what is now Malaysia.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'emphasize what the two kinds of poem have in common',
        right: 'both',
        wrong: {
          unit: close(misses('This does mention repetition in both, but the word "whereas" sets the two kinds of repetition against each other.')),
          form: misses('This names both kinds of poem, but it tells how differently they are divided.'),
          pantoumHow: half('This describes repetition in the pantoum only, so the reader cannot tell that the ghazal shares it.'),
          origin: misses('This names both kinds of poem, but it gives a different place of origin for each.'),
          ghazalHow: half('This describes repetition in the ghazal only, so the reader cannot tell that the pantoum shares it.'),
        },
        solution: [
          'The sentence must be about both kinds of poem, and it must stress what they share.',
          'The notes describe something that comes back in each form: a word or phrase in one, whole lines in the other.',
          'One sentence calls that repetition and says it of both; to name both poems only to set them apart is not enough.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast the ways in which the two kinds of poem use repetition',
        right: 'unit',
        wrong: {
          form: close(half('This is a contrast, but it is about couplets and stanzas and not about repetition.')),
          both: close(misses('This is about repetition in both poems, but it presents repetition as something they share.')),
          ghazalHow: half('This explains repetition in the ghazal and never mentions the pantoum.'),
          origin: misses('This contrasts the places where the two forms began.'),
          pantoumHow: half('This explains repetition in the pantoum and never mentions the ghazal.'),
        },
        solution: [
          'Two things are needed: a contrast, and repetition as its subject.',
          'In the notes, a ghazal repeats a word or phrase, and a pantoum repeats whole lines.',
          'Only one sentence sets those two facts side by side as a contrast.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain to a new writer of pantoums which lines have to be repeated, and where',
        right: 'pantoumHow',
        wrong: {
          unit: close(half('This says that a pantoum repeats whole lines from the stanza before, but it does not say which lines or where they go.')),
          form: misses('This gives the length of a stanza and says nothing about repeated lines.'),
          ghazalHow: misses('This gives the rule for the other kind of poem, the ghazal.'),
          both: half('This says that something returns in a pantoum, but not which lines or where.'),
          origin: misses('This tells where the two forms began, and repeated lines are not mentioned.'),
        },
        solution: [
          'A writer who wants to follow the rule needs to know which lines return and in what place.',
          'The notes give both: the second and fourth lines return as the first and third.',
          'One sentence about the pantoum states the whole rule.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0005',
    key: 'bird-feather-color',
    v: 2,
    pool: 'practice',
    level: 3,
    notes: [
      'Flamingos are gray when they are young and turn pink from carotenoids, pigments in the algae and small crustaceans that they eat.',
      "A blue jay's feathers contain no blue pigment; tiny air pockets in them scatter light so that blue reaches the eye.",
      "When light shines through a blue jay's feather from behind, the feather looks brown.",
      "The brown comes from melanin, a pigment that the bird's own body makes.",
    ],
    sentences: {
      contrast: "A flamingo's pink comes from pigments in the food that it eats, whereas a blue jay's blue comes from the way its feathers scatter light.",
      brown: "Hold a blue jay's feather so that light shines through it from behind, and it no longer looks blue but shows the brown of its melanin.",
      pockets: "A bird can show a color for which it has no pigment: tiny air pockets in a blue jay's feathers scatter light so that blue reaches the eye.",
      flamingo: 'What a bird eats can change its color: young flamingos are gray, and they turn pink from the pigments in algae and small crustaceans.',
      pigments: 'The pigments that color a flamingo are taken in with its food, whereas the melanin in the feathers of a blue jay is made by its own body.',
      general: "The color of a bird is not always the color of a pigment: a flamingo's pink is, but a blue jay's blue is produced by scattered light.",
    },
    goals: [
      {
        kind: 'argue',
        ask: "support the claim that a blue jay's blue is not a pigment by describing something that a person could observe",
        right: 'brown',
        wrong: {
          pockets: close(half('This states the claim and explains the blue, but it offers nothing that a person could do or look at to check it.')),
          general: close(half('This states the claim itself in other words and describes no observation.')),
          flamingo: close(half('This describes a change that a person could observe, but it happens in flamingos and not in blue jays.')),
          contrast: half('This compares the causes of the two colors and describes no observation.'),
          pigments: misses('This is about where two pigments come from, and it says nothing about the color blue.'),
        },
        solution: [
          "The goal has two parts: the claim about the blue jay's blue, and something that a person could observe.",
          'An explanation of the cause is not an observation, and an observation of another bird does not help this claim.',
          'A blue feather that looks brown when light shines through it can be seen, and it shows that the blue is not a pigment.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast the sources of the pigments found in the two birds',
        right: 'pigments',
        wrong: {
          contrast: close(half("This contrasts the sources of two colors, but the blue jay's blue is not a pigment.")),
          flamingo: close(half("This gives the source of the flamingo's pigments and leaves the blue jay out.")),
          general: close(half('This contrasts a color that is a pigment with one that is not, and it names no source for any pigment.')),
          pockets: misses('This explains a color that is made without a pigment.'),
          brown: half("This mentions the blue jay's pigment but not where it comes from, and it leaves the flamingo out."),
        },
        solution: [
          'The word to hold on to is "pigments": the blue of a blue jay is not one, so its pigment here is the brown melanin.',
          'The notes give a source for each pigment: food for the carotenoids, and the body itself for the melanin.',
          'One sentence sets these two sources against each other.',
        ],
      },
      {
        kind: 'generalize',
        ask: 'make a general statement about color in birds and back it up with both examples',
        right: 'general',
        wrong: {
          contrast: close(half('This gives both examples but never says what they show about birds in general.')),
          pigments: close(misses('This compares where two pigments come from and makes no statement about birds in general.')),
          pockets: close(half('This makes a general statement, but it backs it up with one bird only, the blue jay.')),
          flamingo: close(half('This makes a general statement, but it backs it up with one bird only, the flamingo.')),
          brown: misses('This describes what a person can see in one feather and makes no general statement.'),
        },
        solution: [
          'The sentence needs a statement about birds in general as well as the two examples.',
          'A comparison of the two birds leaves the general statement out, and a general statement with one bird leaves half of the support out.',
          'One sentence first says that a color is not always a pigment and then shows it with both birds.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 1
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0006',
    key: 'noh-kabuki',
    v: 2,
    pool: 'test',
    level: 1,
    notes: [
      'Noh and kabuki are two kinds of traditional Japanese theater.',
      'Noh took shape in the 1300s, and kabuki began in the early 1600s.',
      'In noh, the main actor usually wears a carved wooden mask.',
      'Kabuki actors wear bold painted makeup.',
      'In a kabuki theater, a long walkway runs through the audience to the stage.',
    ],
    sentences: {
      both: 'Noh and kabuki are two kinds of traditional Japanese theater, and each is hundreds of years old.',
      face: 'The main actor in noh usually wears a carved mask, while kabuki actors wear bold painted makeup.',
      age: 'Noh and kabuki are not equally old: one took shape in the 1300s, and the other in the early 1600s.',
      kabuki: 'Kabuki is a kind of traditional Japanese theater whose actors wear bold painted makeup.',
      walkway: 'In a kabuki theater, there is a long walkway that runs through the audience to the stage.',
      mask: 'The mask that the main actor in noh usually wears is carved out of wood.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'point out something that noh and kabuki have in common',
        right: 'both',
        wrong: {
          face: misses('This shows how the actors differ: masks in one, makeup in the other.'),
          age: misses('This names both kinds of theater, but it tells how they differ: they began at different times.'),
          walkway: half('This describes a kabuki theater only.'),
          mask: half('This describes noh only.'),
          kabuki: half('This describes kabuki only.'),
        },
        solution: ['Look for a fact that fits noh and kabuki alike.', 'One sentence gives two such facts: they are kinds of Japanese theater, and they are hundreds of years old.'],
      },
      {
        kind: 'difference',
        ask: 'point out a difference in what the performers of noh and kabuki wear',
        right: 'face',
        wrong: {
          age: half('This difference is about when the two began and not about what performers wear.'),
          kabuki: half('This tells what kabuki actors wear and leaves noh out.'),
          mask: half('This tells what the main actor in noh wears and leaves kabuki out.'),
          both: misses('This tells what the two kinds of theater share.'),
          walkway: misses('This is about the building and not about what performers wear.'),
        },
        solution: ['The sentence must cover both kinds of theater and must be about what performers wear.', 'A mask in noh and painted makeup in kabuki make that difference clear.'],
      },
      {
        kind: 'introduce-new',
        ask: 'introduce kabuki to readers who have never heard of it',
        right: 'kabuki',
        near: ['both'],
        wrong: {
          walkway: audience('This describes the building but never says what kabuki is.'),
          age: audience('This gives two dates but never says what kabuki is.'),
          face: audience('This tells what kabuki actors wear but never says what kabuki is or where it comes from.'),
          mask: misses('This is about noh, the other kind of theater.'),
        },
        solution: ['Readers who have never heard of kabuki need to be told what it is.', 'One sentence says that it is traditional Japanese theater and adds what its actors look like.'],
      },
    ],
  },
  {
    id: 'rw-rs-0007',
    key: 'octopus-nautilus',
    v: 2,
    pool: 'test',
    level: 1,
    notes: [
      'The octopus and the nautilus are related sea animals called cephalopods.',
      'An octopus has eight arms with suckers, and it has no outer shell.',
      'A nautilus has dozens of tentacles without suckers, and it lives in a hard outer shell.',
      'The shell is divided into chambers that hold gas and liquid.',
      'By moving liquid into or out of the chambers, a nautilus controls whether it floats or sinks.',
    ],
    sentences: {
      both: 'The octopus and the nautilus are related animals of the sea, and they are called cephalopods.',
      arms: 'The octopus has eight arms with suckers, while the nautilus has dozens of tentacles without suckers.',
      shell: 'The octopus and the nautilus have different bodies: one has no outer shell, and the other lives in a hard one.',
      float: 'A nautilus floats or sinks by moving liquid into or out of the spaces inside its shell.',
      chambers: 'The hard outer shell of a nautilus is divided into chambers that hold gas and liquid.',
      octopus: 'The octopus is a sea animal that has eight arms with suckers and no outer shell.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'point out something that the two animals have in common',
        right: 'both',
        wrong: {
          arms: misses('This shows how the arms of one differ from the tentacles of the other.'),
          shell: misses('This names both animals, but it tells how their bodies differ.'),
          float: half('This is about the nautilus only.'),
          octopus: half('This is about the octopus only.'),
          chambers: half('This is about the shell of the nautilus only.'),
        },
        solution: ['The sentence must say one thing that is true of both animals.', 'They are related, and they are both cephalopods, and one sentence says exactly that.'],
      },
      {
        kind: 'difference',
        ask: 'point out a difference between the arms of an octopus and the tentacles of a nautilus',
        right: 'arms',
        wrong: {
          shell: half('This is a difference between the animals, but it is about shells and not about arms.'),
          octopus: half('This describes the arms of the octopus and leaves the nautilus out.'),
          both: misses('This tells what the two animals share.'),
          chambers: misses('This describes the inside of a shell.'),
          float: misses('This is about how the nautilus floats or sinks.'),
        },
        solution: ['The sentence must be about arms and tentacles, and it must cover both animals.', 'Eight arms with suckers and dozens of tentacles without them are the difference asked for.'],
      },
      {
        kind: 'explain',
        ask: 'explain what the chambers in its shell do for a nautilus',
        right: 'float',
        wrong: {
          chambers: half('This tells what the chambers hold but not what the nautilus can do with them.'),
          shell: misses('This compares the bodies of the two animals and says nothing about chambers.'),
          both: misses('This names the group that the two animals belong to.'),
          octopus: misses('This describes the other animal, the octopus.'),
          arms: misses('This compares arms with tentacles and says nothing about the shell.'),
        },
        solution: ['The goal asks what the chambers are good for, not what is inside them.', 'The notes say that a nautilus floats or sinks by moving liquid into or out of its chambers, and one sentence says so.'],
      },
    ],
  },
  {
    id: 'rw-rs-0008',
    key: 'gabriela-mistral',
    v: 2,
    pool: 'test',
    level: 1,
    notes: [
      'Gabriela Mistral (1889–1957) was a poet from Chile.',
      'Her real name was Lucila Godoy Alcayaga.',
      'She began teaching in Chile while she was still a teenager.',
      'In 1922 she was invited to Mexico to help improve its schools and libraries.',
      'In 1945 she became the first Latin American writer to win the Nobel Prize in Literature.',
    ],
    sentences: {
      poet: 'Gabriela Mistral, a poet from Chile, was the first Latin American writer to win the Nobel Prize in Literature.',
      teacher: 'Mistral began teaching in Chile as a teenager and was later invited to help improve schools in Mexico.',
      name: 'The poet was called Lucila Godoy Alcayaga, although readers know her as Gabriela Mistral.',
      mexico: "In 1922, Mistral was invited to Mexico to help improve the country's schools and libraries.",
      prize: 'Mistral won the Nobel Prize in 1945, more than twenty years after she was invited to Mexico to help with its schools.',
      dates: 'Gabriela Mistral was a poet from Chile who was born in 1889 and died in 1957.',
    },
    goals: [
      {
        kind: 'introduce-new',
        ask: 'introduce Mistral as a writer to readers who have never heard of her',
        right: 'poet',
        // It calls her a poet as well, so a fair reader could choose it too.
        near: ['dates'],
        wrong: {
          teacher: misses('This is about her work in schools and never says that she was a writer.'),
          mexico: misses('This is about one invitation and never says that she was a writer.'),
          prize: audience('This never says who Mistral was or what she wrote, so new readers would be lost.'),
          name: audience('This speaks of "the poet" as if readers already knew her, and it tells only what she was called.'),
        },
        solution: ['New readers need to be told who she was, and the goal is to present her as a writer.', 'One sentence calls her a poet from Chile and names the prize that she won for literature.'],
      },
      {
        kind: 'explain',
        ask: "describe Mistral's work in education in more than one country",
        right: 'teacher',
        wrong: {
          mexico: half('This is about her work in education, but in one country only.'),
          poet: misses('This is about her work as a writer.'),
          name: misses('This is about her name.'),
          prize: half('This is mainly about the prize, and it mentions schools in one country only.'),
          dates: misses('This says that she was a poet and gives the years of her birth and death.'),
        },
        solution: ['The sentence must be about education and must name at least two countries.', 'One sentence covers her teaching in Chile and her later work for schools in Mexico.'],
      },
      {
        kind: 'explain',
        ask: 'show that the poet wrote under a pen name',
        right: 'name',
        wrong: {
          poet: half('This uses the name Gabriela Mistral but does not say that she had another one.'),
          dates: half('This says who she was and when she lived, but it gives one name only, Gabriela Mistral.'),
          teacher: misses('This is about her work in schools.'),
          mexico: misses('This is about an invitation to Mexico.'),
          prize: misses('This is about the prize and the years before it.'),
        },
        solution: ['A pen name is a name that a writer uses instead of the real one, so the sentence has to tell the two apart.', 'The notes give the real name, Lucila Godoy Alcayaga, and one sentence sets it against the name that readers know.'],
      },
    ],
  },
  {
    id: 'rw-rs-0009',
    key: 'penny-farthing-rover',
    v: 2,
    pool: 'test',
    level: 1,
    notes: [
      'The penny-farthing was a bicycle of the 1870s and 1880s with a huge front wheel and a small back wheel.',
      'Its pedals were fixed directly to the front wheel.',
      'The rider sat high up, so a fall could be dangerous.',
      'The Rover bicycle of 1885 had wheels of similar size, and its rider sat lower.',
      'On the Rover, a chain carried the power from the pedals to the back wheel.',
    ],
    sentences: {
      drive: 'Pedaling turned the front wheel of a penny-farthing directly, but it turned the back wheel of a Rover by a chain.',
      wheels: 'The penny-farthing had one huge wheel and one small one, while the Rover of 1885 had two wheels of similar size.',
      penny: 'The penny-farthing was a bicycle of the 1870s and 1880s with a huge front wheel and a small back wheel.',
      fall: 'Someone who rode a penny-farthing sat high above the ground, so a fall from it could be dangerous.',
      chain: 'On the Rover bicycle of 1885, a chain carried the power from the pedals to the back wheel.',
      both: 'On the penny-farthing and on the Rover alike, the rider used pedals to turn one of the two wheels.',
      seat: 'Someone who rode a Rover of 1885 sat lower than someone who rode a penny-farthing.',
    },
    goals: [
      {
        kind: 'introduce-new',
        ask: 'introduce the penny-farthing to readers who have never heard of it',
        right: 'penny',
        near: ['wheels'],
        wrong: {
          fall: audience('This never says what a penny-farthing was, only that a rider could fall from it.'),
          drive: audience('This tells what pedaling did but never says what the two machines were or when they were ridden.'),
          chain: misses('This is about the other bicycle, the Rover.'),
          both: audience('This never says what a penny-farthing was or what made it look unusual.'),
          seat: audience('This compares two bicycles that new readers would have to know already.'),
        },
        solution: ['Readers who have never heard of it need to know what it was, when it was used, and what it looked like.', 'One sentence gives all three.'],
      },
      {
        kind: 'difference',
        ask: 'point out a difference in how the pedals of the two bicycles worked',
        right: 'drive',
        wrong: {
          wheels: half('This is a difference between the bicycles, but it is about their wheels and not their pedals.'),
          chain: half('This tells how the pedals of the Rover worked and leaves the penny-farthing out.'),
          both: misses('This tells what the pedals of the two bicycles had in common.'),
          fall: misses('This is about the danger of a fall.'),
          penny: misses('This describes the wheels of one bicycle and never mentions pedals.'),
          seat: half('This is a difference between the bicycles, but it is about where the riders sat and not about the pedals.'),
        },
        solution: ['The sentence must cover both bicycles and must be about their pedals.', 'One turned the front wheel directly and the other turned the back wheel by a chain, and one sentence says both.'],
      },
      {
        kind: 'explain',
        ask: 'explain why it might take courage to ride a penny-farthing',
        right: 'fall',
        wrong: {
          penny: half('This describes the huge front wheel but gives no reason to be afraid of riding.'),
          wheels: half('This compares the wheels but gives no reason to be afraid of riding.'),
          seat: half('This says that one rider sat lower than the other but not why the higher seat would take courage.'),
          chain: misses('This is about how the Rover worked.'),
          drive: misses('This compares what pedaling did on the two bicycles.'),
          both: misses('This tells what the two bicycles had in common.'),
        },
        solution: ['Something takes courage when it can go badly, so the sentence has to say what could go wrong.', 'It is not enough to say who sat higher: one sentence connects the high seat with the danger of a fall.'],
      },
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 2
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0010',
    key: 'nain-singh-rawat',
    v: 2,
    pool: 'test',
    level: 2,
    notes: [
      'Nain Singh Rawat (1830–1882) was a schoolmaster from northern India.',
      'In the 1860s he was trained to survey Tibet in secret for the British Survey of India.',
      'He counted his paces on a rosary with 100 beads instead of the usual 108, moving one bead every 100 paces.',
      'He kept his notes inside a prayer wheel. Buddhist pilgrims carried rosaries and prayer wheels, so neither gave his work away.',
      'In 1877 the Royal Geographical Society awarded him a gold medal.',
    ],
    sentences: {
      count: 'Nain Singh Rawat moved one bead of his 100-bead rosary every 100 paces, so the beads told him how many paces he had walked.',
      mission: 'Nain Singh Rawat, a schoolmaster from northern India, was trained in the 1860s to survey Tibet in secret for the British Survey of India.',
      medal: 'Nain Singh Rawat, who had been a schoolmaster in northern India, received a gold medal from the Royal Geographical Society in 1877.',
      hidden: 'Nain Singh Rawat surveyed Tibet with a rosary and a prayer wheel, and neither gave his work away, since Buddhist pilgrims carried both.',
      beads: 'A rosary usually has 108 beads, but the one on which Nain Singh Rawat counted his paces in Tibet had only 100 of them.',
    },
    goals: [
      {
        kind: 'explain',
        ask: 'explain how Nain Singh Rawat kept track of how far he had walked',
        right: 'count',
        wrong: {
          hidden: close(half('This says that he worked with a rosary but not how the beads told him how far he had gone.')),
          beads: close(half('This tells how his rosary differed from others but not how he used the beads to count.')),
          mission: misses('This says what he was sent to do and not how he measured a distance.'),
          medal: misses('This is about the medal that he received.'),
        },
        solution: [
          'The goal asks "how", so the sentence has to give the method and not only the tool.',
          'In the notes, the method is to move one bead for every 100 paces.',
          'Only the sentence about moving a bead shows how the beads became a number of paces.',
        ],
      },
      {
        kind: 'introduce-new',
        ask: 'introduce Nain Singh Rawat and the task he was given to readers who have never heard of him',
        right: 'mission',
        wrong: {
          medal: close(half('This says who he was, but it names the medal and never the task that he was given.')),
          hidden: close(audience('This mentions the survey but never says who Nain Singh Rawat was or who sent him.')),
          count: audience('This never says who he was or why he was counting his paces.'),
          beads: audience('This describes his rosary and never says who he was.'),
        },
        solution: [
          'The sentence needs two things: who he was, for readers who do not know him, and what he was asked to do.',
          'He was a schoolmaster from northern India, and his task was to survey Tibet in secret.',
          'One sentence holds both facts.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain how Nain Singh Rawat kept his survey from being discovered',
        right: 'hidden',
        wrong: {
          mission: close(half('This says that the survey was secret but not what he did to keep it so.')),
          count: half('This explains how he counted but not why nobody noticed that he was counting.'),
          medal: misses('This is about the medal that he received.'),
          beads: misses('This is about the number of beads and does not say how the survey stayed unnoticed.'),
        },
        solution: [
          'Saying that the survey was secret is not enough: the sentence has to say what he did about it.',
          'In the notes, his tools were a rosary and a prayer wheel, and Buddhist pilgrims carried the same things.',
          'One sentence names the two tools and says why they gave nothing away.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0011',
    key: 'batik-adire',
    v: 2,
    pool: 'test',
    level: 2,
    notes: [
      'Batik from Java and adire eleko from Nigeria get their patterns in the same way: dye is kept away from parts of the cloth.',
      'Makers of batik draw on the cloth with hot wax, often with a small copper tool called a canting.',
      'The Yoruba women who make adire eleko paint the cloth with a paste of cassava starch.',
      'After dyeing, the wax is boiled or scraped off, and the paste is washed out.',
      'Adire eleko is dyed blue with indigo.',
    ],
    sentences: {
      both: 'In batik and in adire eleko, the maker covers parts of the cloth before it is dyed, and the covered parts form the pattern.',
      material: 'Makers of batik keep dye away from the cloth with hot wax, whereas makers of adire eleko use a paste of cassava starch.',
      after: 'After dyeing, the wax on a batik is boiled or scraped off, whereas the paste on a piece of adire eleko is washed out.',
      steps: 'To make adire eleko, Yoruba women paint a pattern with cassava paste, dye the cloth blue with indigo, and then wash out the paste.',
      canting: 'Makers of batik in Java draw on the cloth with hot wax, and many use a small copper tool that is called a canting.',
      adire: 'Adire eleko, a cloth that is dyed blue with indigo and patterned with a paste, is made by Yoruba women in Nigeria.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'emphasize that the two kinds of cloth are patterned by the same idea',
        right: 'both',
        wrong: {
          material: close(misses('This names what each maker uses and sets the two materials against each other.')),
          after: misses('This is about how the last step differs from one cloth to the other.'),
          steps: half('This explains one of the two cloths and never mentions batik.'),
          canting: half('This is about batik and never mentions adire eleko.'),
          adire: half('This describes one of the two cloths and never mentions batik.'),
        },
        solution: [
          'The sentence must name both cloths and stress the idea that they share.',
          'In the notes, that idea is to keep dye away from parts of the cloth.',
          'One sentence says of both that the covered parts form the pattern.',
        ],
      },
      {
        kind: 'difference',
        ask: 'emphasize that the two kinds of cloth are made with different materials to keep the dye off',
        right: 'material',
        // It names both materials as well, although it stresses how they are removed.
        near: ['after'],
        wrong: {
          both: misses('This stresses what the two kinds of cloth share.'),
          canting: close(half('This names the material used in batik and leaves adire eleko out.')),
          steps: half('This names the material used in adire eleko and leaves batik out.'),
          adire: half('This mentions the paste used for adire eleko and leaves batik out.'),
        },
        solution: [
          'The goal is exact: the sentence has to cover both kinds of cloth and say that their materials differ.',
          'The notes give hot wax for batik and cassava paste for adire eleko.',
          'One sentence sets the wax against the paste as the thing that keeps the dye away.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain, step by step, how a piece of adire eleko gets its pattern',
        right: 'steps',
        wrong: {
          adire: close(half('This mentions the dye and the paste but does not put the work in order or say what happens to the paste.')),
          after: half('This gives only the last step, when the paste is washed out.'),
          canting: misses('This describes how the other cloth, batik, is made.'),
          material: half('This names the paste but gives no steps.'),
          both: half('This gives the idea behind both cloths but not the steps by which adire eleko is made.'),
        },
        solution: [
          'Step by step means that the sentence has to follow the work from beginning to end.',
          'The steps in the notes are to paint on the paste, to dye the cloth, and to wash the paste out.',
          'One sentence gives all three in that order.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0012',
    key: 'eunice-foote',
    v: 2,
    pool: 'test',
    level: 2,
    notes: [
      'Eunice Newton Foote was an American scientist who published a study of gases and sunlight in 1856.',
      'She put thermometers into glass cylinders, filled the cylinders with different gases, and set them in the Sun.',
      'The cylinder of carbon dioxide grew warmer than the others and took longer to cool in the shade.',
      'At a meeting of scientists that year, another scientist read her paper aloud.',
      'In 1848 she had signed a declaration at Seneca Falls that called for equal rights for women.',
    ],
    sentences: {
      setup: 'For her study of 1856, Foote put thermometers into glass cylinders, filled the cylinders with different gases, and set them in the Sun.',
      finding: "In Foote's study, the cylinder of carbon dioxide grew warmer in the Sun than the others and took longer to cool in the shade.",
      person: 'A scientist can care about more than one cause: Foote studied gases in sunlight and signed a declaration that called for equal rights.',
      general: 'Simple tools can be enough to learn something new: with glass cylinders and thermometers, Foote found that not all gases warm alike.',
      reader: "The author of a study is not always the one who presents it: at a meeting in 1856, another scientist read Foote's paper aloud.",
      rights: 'Eight years before she published her study of gases, Foote signed the declaration at Seneca Falls on equal rights for women.',
    },
    goals: [
      {
        kind: 'result',
        ask: 'state what Foote found out about carbon dioxide',
        right: 'finding',
        wrong: {
          setup: close(half('This describes how the study was done but not what it showed.')),
          general: close(half('This says that gases warm differently but does not say what carbon dioxide did.')),
          person: half('This says that she studied gases but not what she found out.'),
          reader: misses('This is about how her paper was presented.'),
          rights: misses('This is about a declaration that she signed.'),
        },
        solution: [
          'What she found out is the result of the study, not the way in which it was done.',
          'In the notes, the result is about warming in the Sun and cooling in the shade.',
          'One sentence gives that result and names carbon dioxide.',
        ],
      },
      {
        kind: 'explain',
        ask: "describe how Foote's study was carried out",
        right: 'setup',
        wrong: {
          finding: close(half('This tells how the study came out and not what she did to carry it out.')),
          general: close(half('This names some of her equipment but not what she did with it.')),
          person: misses('This names two things that she did in her life and not the steps of the study.'),
          reader: misses('This is about what happened to her paper after the study was finished.'),
          rights: misses('This is about an event eight years before the study.'),
        },
        solution: [
          'How a study was carried out means the steps that were taken, in order.',
          'The notes give three steps: put in the thermometers, fill the cylinders, set them in the Sun.',
          'One sentence names all three.',
        ],
      },
      {
        kind: 'generalize',
        ask: "make a general statement about discoveries and support it with Foote's study",
        right: 'general',
        wrong: {
          finding: close(half('This gives the result of the study, which could serve as an example, but it makes no general statement.')),
          setup: half('This describes one study and makes no general statement.'),
          person: close(misses('This makes a general statement, but it is about what scientists care about and not about discoveries.')),
          reader: close(half('This makes a general statement and gives an example, but both are about presenting a study and not about discoveries.')),
          rights: misses('This is about a declaration that she signed.'),
        },
        solution: [
          'Two parts are needed: a statement about discoveries in general, and the study as its example.',
          'A sentence that only reports the study is the second part without the first, and a general statement about something else does not help.',
          'One sentence says what can be enough to learn something new and then turns to what Foote found with her cylinders.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0013',
    key: 'cordel-booklets',
    v: 3,
    pool: 'test',
    level: 2,
    notes: [
      'Literatura de cordel is a tradition of popular poetry from northeastern Brazil.',
      'The poems were sold in small, cheap booklets, many with a cover picture printed from a carved block of wood.',
      '*Cordel* comes from a word for string: at outdoor markets, sellers hung the booklets on strings.',
      'Poets often recited or sang the poems aloud to attract buyers.',
      'The poems tell of folk heroes, romances, and events in the news.',
    ],
    sentences: {
      name: 'The word *cordel* has a practical origin: it comes from a word for string, and sellers at markets hung the booklets on strings.',
      tradition: 'Literatura de cordel is a tradition of popular poetry from northeastern Brazil that was sold in small, cheap booklets.',
      sung: 'At the outdoor markets where the booklets hung on strings, poets often recited or sang the poems aloud to attract buyers.',
      subjects: 'The poems of literatura de cordel are not all of one kind: some tell of folk heroes or romances, and others tell of events in the news.',
      cover: 'The booklets of literatura de cordel were small and cheap, and many had a picture printed from a carved block of wood.',
      reach: 'Literatura de cordel reached people through more than the printed word: poets sang the poems, and many booklets had a cover picture.',
    },
    goals: [
      {
        kind: 'explain',
        ask: 'explain why the tradition is called "cordel"',
        right: 'name',
        wrong: {
          sung: close(half('This mentions the strings but does not connect them with the word "cordel".')),
          tradition: half('This says what the tradition is but not what the word "cordel" has to do with it.'),
          cover: misses('This describes how the booklets looked.'),
          subjects: misses('This tells what the poems are about.'),
          reach: misses('This is about how the poems reached people and does not explain the word.'),
        },
        solution: [
          'The sentence has to connect the word with the reason for it.',
          'In the notes, *cordel* comes from a word for string, and the booklets hung on strings.',
          'To mention the strings is not enough: one sentence says what the word means and what the strings were for.',
        ],
      },
      {
        kind: 'introduce-new',
        ask: 'introduce literatura de cordel to readers who have never heard of it',
        right: 'tradition',
        near: ['name'],
        wrong: {
          cover: close(audience('This describes the booklets in detail but never says what kind of writing they held or where they come from.')),
          subjects: close(audience('This says what the poems are about but not where the tradition comes from or how the poems were sold.')),
          sung: audience('This speaks of "the booklets" as if readers already knew which ones.'),
          reach: half('This makes a point about how the poems reached people and leaves out what the tradition is and where it is from.'),
        },
        solution: [
          'New readers first need to know what the thing is and where it is from.',
          'A detail about the covers or the subjects can come later.',
          'One sentence says that it is a tradition of popular poetry, names northeastern Brazil, and adds how it was sold.',
        ],
      },
      {
        kind: 'generalize',
        ask: 'make a general point about how the poems found their audience and support it with examples',
        right: 'reach',
        wrong: {
          sung: close(half('This is a good example of how the poems reached people, but no general point is made.')),
          cover: half('This describes the booklets and makes no general point about how the poems reached people.'),
          tradition: half('This names one way in which the poems reached people and makes no general point.'),
          subjects: close(misses('This makes a general point and gives examples, but it is about what the poems say and not about how they reached people.')),
          name: misses('This explains a word and makes no general point about how the poems reached people.'),
        },
        solution: [
          'The sentence needs a statement that covers several cases, and examples that show it.',
          'In the notes, singing and cover pictures are two ways to reach people that do not depend on reading.',
          'One sentence says first that the poems did not reach people in print alone, and then it names both examples.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0014',
    key: 'garden-straw-study',
    v: 3,
    pool: 'test',
    level: 2,
    notes: [
      'A garden club wanted to know whether straw on the soil would cut down on watering.',
      'It planted beans in ten beds and covered the soil in five of them with straw.',
      'Members watered a bed only when the top layer of its soil was dry.',
      'Over eight weeks, beds with straw were watered 9 times on average, and bare beds were watered 16 times.',
      'The club now plans to test dry leaves in the same way.',
    ],
    sentences: {
      aim: 'The garden club wanted to learn whether beds covered with straw would have to be watered less often than bare beds.',
      rule: 'Each of the ten beds, with straw or without it, was watered only when the top layer of its soil had become dry.',
      result: 'Over eight weeks, the beds with straw were watered 9 times on average, while the bare beds were watered 16 times.',
      next: 'Having tested straw, the garden club plans to test dry leaves as well, to learn whether they would cut down on watering.',
      count: 'When the garden club planted beans in ten beds, it covered the soil in five of them with straw and left the other five bare.',
    },
    goals: [
      {
        kind: 'aim',
        ask: 'present the question that the test of straw was meant to answer',
        right: 'aim',
        wrong: {
          count: close(half('This tells what the club set up but not what it wanted to find out.')),
          result: misses('This gives the answer that the test found and not the question behind it.'),
          next: close(half('This does present a question, but it is the question behind the next test, the one with dry leaves.')),
          rule: misses('This gives a rule that the members followed.'),
        },
        solution: [
          'The question behind a study comes before its method and its result.',
          'In the notes, it is whether straw would cut down on watering.',
          'One sentence says what the club hoped to learn about straw, and a question about dry leaves would belong to the next test.',
        ],
      },
      {
        kind: 'result',
        ask: 'present what the study found',
        right: 'result',
        wrong: {
          count: close(half('This tells how the study was set up but not how it came out.')),
          aim: close(misses('This gives the question that the club asked and not the answer it found.')),
          rule: misses('This gives the rule for watering a bed.'),
          next: half('This says that straw has been tested but not what the test showed.'),
        },
        solution: [
          'A finding is what the study showed when it was over.',
          'In the notes, it is the comparison of 9 waterings with 16.',
          'One sentence gives both numbers and says which beds they belong to.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain how the members decided that a bed needed water',
        right: 'rule',
        wrong: {
          result: close(half('This says how often the beds were watered but not how the members decided that it was time.')),
          count: half('This says what was done to the beds at the start but nothing about watering them.'),
          aim: misses('This gives the question behind the study.'),
          next: misses('This is about a study that has not been done yet.'),
        },
        solution: [
          'The goal is about the decision, so the sentence must name the sign that the members looked for.',
          'In the notes, it is a dry top layer of soil.',
          'One sentence gives that sign.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 3
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0015',
    key: 'tree-rings-radiocarbon',
    v: 1,
    pool: 'test',
    level: 3,
    notes: [
      'Trees that grew in one region share a pattern of wide and narrow rings.',
      'Matching the rings in a piece of wood with a dated pattern can give the exact year in which each ring grew.',
      'Radiocarbon dating measures the carbon-14 left in the remains of living things, such as wood, bone, or seeds, and gives a range of years.',
      'The amount of carbon-14 in the air has varied over time, so radiocarbon results are corrected with measurements from tree rings of known age.',
    ],
    sentences: {
      support: 'Tree rings of known age supply the measurements that are used to correct the results of radiocarbon dating.',
      varied: 'Results from radiocarbon dating have to be corrected, because the amount of carbon-14 in the air has varied over time.',
      exact: 'Matching tree rings can give the exact year in which a ring grew, whereas radiocarbon dating gives a range of years.',
      scope: 'Radiocarbon dating can be used on bone and seeds as well as on wood, whereas the matching of tree rings is done on wood.',
      twoWays: 'A piece of wood may be dated in either of two ways: by the pattern of its rings or by the carbon-14 that is left in it.',
      match: 'When the rings in a piece of wood match a dated pattern from the same region, the year in which each ring grew is known.',
    },
    goals: [
      {
        kind: 'explain',
        ask: 'show how one of the two dating methods depends on the other',
        right: 'support',
        wrong: {
          varied: close(half('This says that one method needs a correction but not that the other method supplies it.')),
          twoWays: close(half('This brings the two methods together, but it presents them as two separate choices.')),
          exact: close(misses('This compares what the two methods give and does not say that either one needs the other.')),
          scope: misses('This compares the materials that the two methods can be used on.'),
          match: half('This explains one of the two methods and leaves the other out.'),
        },
        solution: [
          'To depend on something is to need it, so the sentence must say what one method takes from the other.',
          'It is not enough to name both methods, or to say that one of them needs a correction.',
          'One sentence says that tree rings supply the measurements that correct radiocarbon results.',
        ],
      },
      {
        kind: 'argue',
        ask: 'point out an advantage that radiocarbon dating has over the matching of tree rings',
        right: 'scope',
        wrong: {
          exact: close(half('This names an advantage, but it belongs to the matching of tree rings.')),
          twoWays: close(misses('This says that both methods work on wood, which gives neither of them an advantage.')),
          varied: close(half('This is about radiocarbon dating, but it names a weakness of the method.')),
          support: misses('This shows that radiocarbon dating relies on tree rings, which is no advantage over them.'),
          match: misses('This tells what the matching of tree rings can do and leaves radiocarbon dating out.'),
        },
        solution: [
          'The advantage has to be on the side of radiocarbon dating, so check which method each comparison favors.',
          'An exact year instead of a range favors tree rings.',
          'Bone and seeds, which have no rings to match, favor radiocarbon dating, and one sentence says so.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain how a piece of wood can be dated without measuring its carbon-14',
        right: 'match',
        wrong: {
          twoWays: close(half('This says that the pattern of the rings can be used but not how a pattern leads to a year.')),
          exact: close(half('This says what matching tree rings can give but not what the rings are matched with.')),
          scope: misses('This compares the materials that the two methods can be used on.'),
          support: misses('This is about how radiocarbon results are corrected.'),
          varied: misses('This is about a problem of radiocarbon dating, which does measure carbon-14.'),
        },
        solution: [
          'Dating without carbon-14 means the matching of tree rings, and the goal is to explain how it works.',
          'Some sentences only name this method or say what it gives.',
          'One sentence explains the step in between: the rings match a dated pattern from the same region, so the years are known.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0016',
    key: 'longitude-at-sea',
    v: 2,
    pool: 'test',
    level: 3,
    notes: [
      'Sailors found their longitude by comparing local time with the time in Greenwich: each hour of difference equals 15 degrees.',
      'A marine chronometer was a clock that kept Greenwich time on board.',
      'In the 1700s chronometers were rare and expensive.',
      'In the lunar distance method, sailors measured the angle between the Moon and a star and looked up the Greenwich time in printed tables.',
      'This method needed no accurate clock, but it did require calculation.',
    ],
    sentences: {
      same: 'Whether sailors carried a chronometer or measured lunar distances, what they learned was the time in Greenwich.',
      differ: 'A chronometer carried Greenwich time on board, whereas sailors who used lunar distances had to work it out from the sky.',
      reason: 'Chronometers were rare and expensive in the 1700s, but sailors could use the lunar distance method without an accurate clock.',
      balance: 'The lunar distance method freed sailors from the need for an accurate clock, but it left them with calculations to do.',
      drawbacks: 'The chronometer and the lunar distance method had different drawbacks: the clock was rare and expensive, and the method required calculation.',
      hour: 'Sailors compared local time with the time in Greenwich because each hour of difference equals 15 degrees of longitude.',
      steps: 'To use lunar distances, sailors measured the angle between the Moon and a star and looked up the Greenwich time in tables.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'emphasize what the two methods have in common, for readers who already know how each one works',
        right: 'same',
        wrong: {
          differ: close(misses('This mentions Greenwich time for both methods, but it stresses that they got it in different ways.')),
          drawbacks: close(misses('This names both methods, but it tells how they differ: each had a drawback of its own.')),
          hour: close(half('This explains why Greenwich time mattered but never mentions the two methods that supplied it.')),
          steps: close(audience('This explains how one of the methods works, which these readers already know.')),
          reason: misses('This gives a reason to use one method and not the other.'),
          balance: misses('This weighs the good and bad sides of one method.'),
        },
        solution: [
          'The readers know how the methods work, so the sentence should go straight to what the two share.',
          'In the notes, both lead to the same piece of knowledge: the time in Greenwich.',
          'One sentence names both methods and gives the one thing that sailors learned from either.',
        ],
      },
      {
        kind: 'argue',
        ask: 'explain why sailors of the 1700s might have used lunar distances although chronometers existed',
        right: 'reason',
        // Both say something against chronometers or for lunar distances.
        near: ['balance', 'drawbacks'],
        wrong: {
          differ: close(misses('This tells how the two methods differed, and what it says about lunar distances is a reason against them.')),
          steps: close(half('This tells how lunar distances were used but not why anyone would prefer them to a chronometer.')),
          hour: misses('This explains the use of Greenwich time and mentions neither method.'),
          same: close(misses('This says that both methods gave the time in Greenwich, which is no reason to prefer either of them.')),
        },
        solution: [
          'The sentence must give a reason to choose lunar distances over a chronometer.',
          'The notes give one: chronometers were rare and expensive, and the other method needed no accurate clock.',
          'One sentence puts these two facts together.',
        ],
      },
      {
        kind: 'argue',
        ask: 'present both an advantage and a drawback of the lunar distance method',
        right: 'balance',
        wrong: {
          reason: close(half('This gives the advantage of the method, but the drawbacks that it names belong to chronometers.')),
          drawbacks: close(half('This gives a drawback of the method but no advantage, and the other drawback belongs to chronometers.')),
          steps: close(half('This describes the steps of the method without judging any of them to be an advantage or a drawback.')),
          differ: close(half('This suggests more work for users of lunar distances but names no advantage of the method.')),
          same: misses('This says what the two methods have in common.'),
          hour: misses('This explains why Greenwich time was needed and does not mention the method.'),
        },
        solution: [
          'Both the advantage and the drawback have to belong to the lunar distance method.',
          'The notes give them together: no accurate clock was needed, but calculation was.',
          'One sentence joins the two with "but" and says nothing of chronometers.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0017',
    key: 'kalevala-sundiata',
    v: 3,
    pool: 'test',
    level: 3,
    notes: [
      'Elias Lönnrot made the *Kalevala* from songs that he collected from many singers in Finland and Karelia.',
      'He arranged them into one epic, wrote some linking lines himself, and published versions in 1835 and 1849.',
      'The epic of Sundiata, about the founder of the Mali Empire, has been passed on for centuries by West African griots.',
      'No single version of it is the official one.',
      "D. T. Niane published a French version in 1960 that is based on a griot's telling.",
    ],
    sentences: {
      both: "The *Kalevala* and Niane's book go back to people who performed: Lönnrot drew on many singers, and Niane drew on a griot.",
      sources: "Lönnrot joined the songs of many singers in the *Kalevala*, whereas Niane based his version on the telling of a griot.",
      versions: 'No single version of the epic of Sundiata is the official one, and that includes the version that Niane published in 1960.',
      years: "The *Kalevala* and Niane's book are far apart in time: Lönnrot's versions came out in 1835 and 1849, and Niane's in 1960.",
      shaped: 'Lönnrot arranged the songs of the *Kalevala* into one epic, and some of the lines that link them are his own work.',
      gathered: 'Lönnrot collected the songs of the *Kalevala* from many singers, and he found those singers in Finland and in Karelia.',
      niane: 'The version of the epic of Sundiata that D. T. Niane published in 1960 is in French, and it is based on the telling of a griot.',
      griots: 'The epic of Sundiata, a story about the founder of the Mali Empire, has been passed on for centuries by West African griots.',
    },
    goals: [
      {
        kind: 'similarity',
        ask: 'show that the two books came about in a similar way',
        right: 'both',
        wrong: {
          sources: close(misses('This covers both epics, but "whereas" stresses that one had many sources and the other had one.')),
          years: close(misses('This names both books, but it tells how far apart their dates are and not how they were made.')),
          gathered: close(half('This tells how one of the books came about and leaves the other out.')),
          niane: close(half('This tells how one of the books came about and leaves the other out.')),
          shaped: half('This is about the making of one of the two books only.'),
          griots: misses('This is about how performers have passed one epic on, and no book is mentioned in it.'),
          versions: misses('This tells how one of the books stands beside other versions and leaves the *Kalevala* out.'),
        },
        solution: [
          'The sentence must cover both books, be about how they were made, and give something that is true of both.',
          'In both cases, someone who wrote things down worked from people who performed them.',
          'One sentence says so of Lönnrot and of Niane.',
        ],
      },
      {
        kind: 'argue',
        ask: 'show that Lönnrot helped to create the *Kalevala* and did not only gather its songs',
        right: 'shaped',
        near: ['sources'],
        wrong: {
          years: close(half('This says when his versions came out but not that he changed or added anything.')),
          gathered: close(half('This is about the gathering, and it says nothing of what he did with the songs afterward.')),
          niane: misses('This is about the other epic.'),
          both: close(half('This says whom Lönnrot drew on, which is the gathering, and not what he added.')),
          griots: misses('This is about the other epic.'),
          versions: misses('This is about versions of the other epic.'),
        },
        solution: [
          'To show that he helped to create it, the sentence must say what he did beyond collecting.',
          'The notes name two such things: he arranged the songs, and he wrote some linking lines.',
          'One sentence names both, and the others that mention him stop at the singers or the dates.',
        ],
      },
      {
        kind: 'argue',
        ask: 'correct the belief that the epic of Sundiata has to be told as Niane tells it',
        right: 'versions',
        wrong: {
          griots: close(half('This says that griots have passed the epic on but not that they tell it in any other way than Niane does.')),
          sources: close(half("This says what Niane's version is based on but not that other versions stand beside it.")),
          niane: close(half('This describes his version but does not say how it stands beside other tellings.')),
          both: half('This says how his book came to be written and leaves the belief unanswered.'),
          years: misses('This is about the years in which the two books came out.'),
          gathered: misses('This is about the songs of the other epic, the *Kalevala*.'),
          shaped: misses("This is about Lönnrot's part in the *Kalevala*."),
        },
        solution: [
          'The belief is that one telling sets the rule, so the sentence must say that it does not.',
          'The notes say that no single version is the official one.',
          "One sentence says so and adds that this is true of Niane's version too.",
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0018',
    key: 'tuning-systems',
    v: 1,
    pool: 'test',
    level: 3,
    notes: [
      'In just intonation, the frequencies of notes are in simple ratios, such as 3 to 2, so the notes blend smoothly.',
      'An instrument with fixed notes that is tuned this way sounds pure in one key but out of tune in some others.',
      'Equal temperament divides the octave into twelve equal steps.',
      'Its notes are slightly off most of the simple ratios, but music can be played equally well in every key.',
      'The Chinese prince Zhu Zaiyu published an exact calculation of equal temperament in 1584.',
    ],
    sentences: {
      trade: 'With equal temperament, notes are slightly off most of the simple ratios, but music can be played equally well in every key.',
      steps: 'Equal temperament divides the octave into twelve equal steps, so music can be played equally well in every one of the keys.',
      limit: 'An instrument with fixed notes that is tuned in just intonation sounds pure in one key but out of tune in some others.',
      pure: 'Notes that are tuned in just intonation blend smoothly, because their frequencies are in simple ratios, such as 3 to 2.',
      zhu: 'In 1584, the Chinese prince Zhu Zaiyu published an exact calculation of a tuning that divides the octave into twelve equal steps.',
      zhuKnown: "Zhu Zaiyu's calculation of equal temperament, which was published in 1584, was exact, although the notes of that tuning are off most simple ratios.",
    },
    goals: [
      {
        kind: 'argue',
        ask: 'show what is given up and what is gained when an instrument is tuned in equal temperament',
        right: 'trade',
        wrong: {
          steps: close(half('This names what is gained, every key, and leaves out what is given up.')),
          limit: close(half('This gives a strength and a weakness, but they belong to just intonation.')),
          zhuKnown: close(half('This hints at what is given up but names nothing that is gained.')),
          pure: misses('This gives a strength of the other tuning, just intonation.'),
          zhu: misses('This is about who calculated the tuning, and when.'),
        },
        solution: [
          'The sentence needs a loss and a gain, and both must belong to equal temperament.',
          'In the notes, the loss is that notes are slightly off the simple ratios, and the gain is that every key works.',
          'One sentence joins the two with "but".',
        ],
      },
      {
        kind: 'introduce-new',
        ask: 'tell readers who know nothing about tuning what Zhu Zaiyu achieved',
        right: 'zhu',
        wrong: {
          zhuKnown: close(audience('This never says who Zhu Zaiyu was, and it uses "equal temperament" and "simple ratios" without explaining them.')),
          steps: close(half('This explains the tuning but never mentions Zhu Zaiyu.')),
          trade: misses('This sets a loss beside a gain and never mentions Zhu Zaiyu.'),
          pure: misses('This explains the other tuning, just intonation.'),
          limit: misses('This is about a weakness of the other tuning, just intonation.'),
        },
        solution: [
          'The goal names Zhu Zaiyu and also the readers, who know nothing about tuning.',
          'They need to be told who he was and what the tuning is, without words that they have not met.',
          'One sentence calls him a Chinese prince and describes the tuning as twelve equal steps instead of only naming it.',
        ],
      },
      {
        kind: 'argue',
        ask: 'give a reason not to choose just intonation for an instrument with fixed notes that is used for music in many keys',
        right: 'limit',
        wrong: {
          pure: close(half('This is about just intonation, but it gives a reason in its favor.')),
          trade: close(half('This says that another tuning works in every key but not what is wrong with just intonation.')),
          zhuKnown: misses('This is about how another tuning was calculated.'),
          zhu: misses('This is about who calculated another tuning, and when.'),
          steps: close(half('This praises another tuning and says nothing against just intonation.')),
        },
        solution: [
          'The reason has to be a weakness of just intonation, and it has to matter for music in many keys.',
          'In the notes, an instrument with fixed notes tuned this way is out of tune in some keys.',
          'One sentence says so of just intonation itself.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Second batch, practice
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0019',
    key: 'tool-library',
    v: 2,
    pool: 'practice',
    level: 1,
    notes: [
      'Last year, a town library began to lend tools as well as books.',
      'Anyone with a library card may borrow either one, and it costs nothing.',
      'A book may be kept for three weeks, and a tool for one week.',
      'The books are upstairs, and the tools, from drills to sewing machines, are in the basement.',
      'A tool that comes back is cleaned and tested, and a book goes straight back to its shelf.',
    ],
    sentences: {
      both: 'Anyone who has a library card may borrow both the books and the tools of the town library.',
      time: 'A book from the library may be kept for three weeks, while a tool has to come back after one.',
      place: 'The books of the library are kept upstairs, while its tools are kept down in the basement.',
      service: 'Last year, a town library began to lend tools, such as drills and sewing machines, to people with a library card.',
      care: 'A tool that comes back is cleaned and tested, while a book goes straight back to its shelf.',
      kinds: 'Anyone who has a library card may borrow a drill or a sewing machine from the basement of the library.',
      free: 'It costs nothing to borrow a book from the town library, and it costs nothing to borrow a tool.',
    },
    goals: [
      {
        kind: 'difference',
        ask: 'point out a difference in how long people may keep the things that they borrow',
        right: 'time',
        wrong: {
          // The other two differences are of one kind here and the rest of the other, so that every question has a second difference.
          place: misses('This is a difference between books and tools, but it is about where they are kept in the building.'),
          care: misses('This is a difference between books and tools, but it is about what happens to them after a loan.'),
          both: half('This is about books and tools, but it tells what is the same for them, and it gives no length of time.'),
          service: half('This is about the tools alone, and it gives no length of time.'),
          kinds: half('This is about the tools alone, and it gives no length of time.'),
          free: half('This is about books and tools, but it tells what is the same for them, and it gives no length of time.'),
        },
        solution: ['A sentence can name a true difference and still miss the goal, because the words "how long" decide.', 'Three weeks for a book and one week for a tool are lengths of time.'],
      },
      {
        kind: 'similarity',
        ask: 'say what is the same for books and for tools when it comes to who may borrow them',
        right: 'both',
        wrong: {
          // Two sentences say who may borrow tools and leave the books out: every question has one of them.
          time: misses('This names both books and tools, but it tells how long they may be kept and not who may borrow them.'),
          place: misses('This names both books and tools, but it tells where they are kept and not who may borrow them.'),
          care: misses('This names both books and tools, but it tells what happens after a loan and not who may borrow them.'),
          free: misses('This is the same for books and for tools, but it is about what a loan costs and not who may borrow them.'),
          service: half('This says who may borrow the tools, and the books are not in it.'),
          kinds: half('This says who may borrow the tools, and the books are not in it.'),
        },
        solution: ['Two things decide: the sentence has to say who may borrow, and it has to say it of the books and of the tools.', 'The notes say that anyone with a library card may borrow either one.'],
      },
      {
        kind: 'explain',
        ask: 'explain what the library does to keep its tools in working order',
        right: 'care',
        wrong: {
          kinds: half('This is about the tools, but it tells who may borrow them and not what is done to keep them working.'),
          free: misses('This tells what it costs to borrow a tool and not what is done to keep it working.'),
          service: half('This is about the tools, but it tells who may borrow them and not what is done to keep them working.'),
          time: misses('This tells how long a tool may be kept and not what is done to keep it working.'),
          place: misses('This tells where the tools are kept and not what is done to keep them working.'),
          both: misses('This tells who may borrow the tools and not what is done to keep them working.'),
        },
        solution: ['Every sentence mentions the tools, so the words "in working order" decide.', 'Cleaning and testing a tool after each loan is what keeps it working, and one sentence tells of it.'],
      },
    ],
  },
  {
    id: 'rw-rs-0020',
    key: 'manatee-dugong',
    v: 2,
    pool: 'practice',
    level: 1,
    notes: [
      'Manatees and dugongs are large mammals that live in water and feed mainly on plants.',
      'A manatee has a rounded tail that is shaped like a paddle.',
      "A dugong's tail is split into two points, like the tail of a whale.",
      'Manatees live on both sides of the Atlantic, along coasts and in rivers.',
      'Dugongs live along the coasts of the Indian Ocean and the western Pacific, but not in rivers.',
    ],
    sentences: {
      both: 'Both the manatee and the dugong are large mammals that live in water and feed mainly on plants.',
      tail: "The manatee's tail is rounded like a paddle, while the dugong's is split into two points.",
      where: 'The manatee lives on both sides of the Atlantic, while the dugong lives along other coasts.',
      dugong: 'The dugong is a large mammal with a split tail that lives in the sea and feeds mainly on plants.',
      manatee: 'The manatee is a large mammal that feeds mainly on plants and lives along coasts and in rivers.',
      rivers: 'Both animals live along coasts, but the manatee, unlike the dugong, can also be found in rivers.',
    },
    goals: [
      {
        kind: 'difference',
        ask: 'tell readers how a manatee and a dugong can be told apart by their looks',
        right: 'tail',
        wrong: {
          where: misses('This is a difference between the two animals, but it is about where they live and not how they look.'),
          rivers: misses('This is a difference between the two animals, but it is about where they live and not how they look.'),
          both: half('This describes both animals, but it tells only what they have in common.'),
          dugong: half('This says what a dugong looks like but not that a manatee looks different.'),
          manatee: half('This is about the manatee alone, and it leaves out what is special about its looks.'),
        },
        solution: ['The words "by their looks" decide: a home in another ocean is a difference that nobody can see on the animal.', 'The sentence about the two tails gives a difference that a person can see, and it gives it for both animals.'],
      },
      {
        kind: 'introduce-new',
        ask: 'introduce the dugong to readers who have never heard of it',
        right: 'dugong',
        near: ['both'],
        wrong: {
          rivers: audience('This tells where a dugong lives, but it never says what kind of animal it is.'),
          manatee: misses('This introduces the other animal, the manatee.'),
          tail: audience('This compares two tails and never says what kind of animal either of them belongs to.'),
          where: audience('This says only loosely where a dugong lives, and it never says what kind of animal it is.'),
        },
        solution: ['The words "never heard of it" decide: such readers have to be told first what a dugong is.', 'One sentence calls the dugong a large mammal and then says what it looks like, where it lives, and what it eats.'],
      },
      {
        kind: 'similarity',
        ask: 'tell readers what manatees and dugongs have in common when it comes to food',
        right: 'both',
        wrong: {
          tail: misses('This names both animals, but it is about their tails and not about food.'),
          where: misses('This names both animals, but it is about the places where they live and not about food.'),
          rivers: misses('This starts with something that they share, but it is about the places where they live and not about food.'),
          dugong: half('This tells what the dugong eats and leaves the manatee out.'),
          manatee: half('This tells what the manatee eats and leaves the dugong out.'),
        },
        solution: ['Two things decide: the sentence has to be about food, and it has to be true of both animals.', 'The notes say that manatees and dugongs feed mainly on plants, and one sentence says this of the two together.'],
      },
    ],
  },
  {
    id: 'rw-rs-0021',
    key: 'edmonia-lewis-cleopatra',
    v: 2,
    pool: 'practice',
    level: 2,
    notes: [
      'Edmonia Lewis (1844–1907) was an American sculptor of African American and Native American descent who worked in Rome.',
      'Her marble statue *The Death of Cleopatra* was shown in Philadelphia in 1876.',
      'It was later lost from sight, and the owner of a racetrack used it to mark the grave of a horse named Cleopatra.',
      'In 1994, it was given to the Smithsonian American Art Museum, and it has been restored.',
    ],
    sentences: {
      artist: 'Edmonia Lewis, an American sculptor of African American and Native American descent, was born in 1844 and worked in Rome.',
      story: '*The Death of Cleopatra* was shown in Philadelphia in 1876, later marked the grave of a horse, and came to a museum in 1994.',
      horse: 'The owner of a racetrack once used *The Death of Cleopatra* to mark the grave of a horse that had the same name.',
      general: 'The value that people see in a work of art can change: a statue by Lewis marked the grave of a horse before a museum took it.',
      gift: '*The Death of Cleopatra*, which Lewis made out of marble, was given to the Smithsonian American Art Museum in 1994.',
      shown: 'Edmonia Lewis, who was born in 1844, was about thirty-two years old when *The Death of Cleopatra* was shown in 1876.',
      fate: 'A work of art may be shown to the public at first, be put to an odd use later, and still find its way into a museum in the end.',
    },
    goals: [
      {
        kind: 'introduce-new',
        ask: 'introduce Lewis to readers who have never heard of her',
        right: 'artist',
        wrong: {
          shown: close(audience('This gives her full name and her age, but it does not tell readers who she was or what she did.')),
          gift: close(audience('This says that she made a marble statue, but it is about the statue and uses her name as if the readers knew it.')),
          general: audience('This is about how a work of art is valued, and it uses her name as if the readers already knew it.'),
          story: misses('This tells what became of the statue, and Lewis is not in it.'),
          horse: misses('This tells how the statue was once used, and Lewis is not in it.'),
          fate: misses('This is about works of art, and Lewis is not in it.'),
        },
        solution: [
          'The words "never heard of her" decide: such readers need to be told who Lewis was.',
          'A full name and an age do not help them, since they still would not know what she did.',
          'One sentence gives her full name, her profession, her background, and the place where she worked.',
        ],
      },
      {
        kind: 'explain',
        ask: 'tell in a few words what became of the statue over the years',
        right: 'story',
        near: ['general', 'fate'],
        wrong: {
          // One close sentence only, so that every question has a second one with more than one date.
          horse: half('This tells one chapter of the story, the grave of the horse, and not how it went on.'),
          gift: half('This tells the end of the story, the museum, and nothing of what happened to the statue in between.'),
          shown: close(misses('This has two dates, but it is about the age of Lewis, and nothing that happened to the statue after 1876 is in it.')),
          artist: misses('This is about Lewis, and the statue is not in it.'),
        },
        solution: [
          'The words "over the years" ask for the whole story of the statue and not for one moment.',
          'The notes give three moments: the showing in 1876, the grave of the horse, and the museum.',
          'One sentence has all three, in order.',
        ],
      },
      {
        kind: 'generalize',
        ask: 'make a point about works of art in general and support it with this statue',
        right: 'general',
        wrong: {
          // The only close one, so that every question has a second general point.
          fate: close(half('This makes a point about works of art in general, but it does not name this statue as the support for it.')),
          story: half('This would be good support, but the point about works of art in general is missing.'),
          horse: half('This gives an example, but it does not say what the example shows about works of art.'),
          gift: half('This tells about one statue and makes no point about works of art in general.'),
          artist: misses('This is about the life of Lewis, and no work of art is in it.'),
          shown: misses('This tells how old Lewis was in a certain year and makes no point about works of art.'),
        },
        solution: [
          'The goal has two parts: a point about works of art "in general," and this statue as the support for it.',
          'To tell about the statue is half of the job, and a general point that leaves the statue out is only the other half.',
          'One sentence says that the value people see in a work of art can change, and then it gives the statue as an example.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0022',
    key: 'recycling-bin-signs',
    v: 2,
    pool: 'practice',
    level: 2,
    notes: [
      'A school wanted to know which signs would keep more trash out of its recycling bins: signs with words or signs with pictures.',
      'For four weeks, ten bins had signs with words, and ten had signs with pictures.',
      'Every Friday, students emptied the bins and weighed the trash that they found among the paper and the bottles.',
      'On average, there were 6 pounds of trash a week in a bin with words and 2 pounds in a bin with pictures.',
      'The school will test next whether larger pictures work even better.',
    ],
    sentences: {
      aim: 'The school wanted to know whether signs with pictures or signs with words would keep more trash out of its recycling bins.',
      result: 'On average, bins with pictures on their signs had 2 pounds of trash in them a week, while bins with words had 6 pounds.',
      method: 'To see how well each sign worked, students emptied the recycling bins every Friday and weighed the trash that they found.',
      next: 'The school will test next whether signs with larger pictures will keep even more trash out of its recycling bins.',
      setup: 'For four weeks, ten of the recycling bins had signs with words on them, while ten others had signs with pictures.',
      lesson: 'A small change can do a lot: with pictures in place of words, there was far less trash in the recycling bins.',
    },
    goals: [
      {
        kind: 'aim',
        ask: 'present the question that the four weeks of testing were meant to answer',
        right: 'aim',
        wrong: {
          next: close(half('This does present a question, but it is the one that the school will turn to next.')),
          setup: close(half('This tells how the four weeks were arranged but not what the school wanted to find out.')),
          result: misses('This gives the answer that the school found and not the question.'),
          method: misses('This tells how the trash was measured and not what the school wanted to find out.'),
          lesson: misses('This tells what can be learned from the answer and not what the question was.'),
        },
        solution: [
          'The goal asks for a question, and the words "four weeks" say which one.',
          'The size of the pictures is a question too, but it will be tested later.',
          'The four weeks compared words with pictures, so the sentence that names both of them is the one.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain how the school found out how well a sign worked',
        right: 'method',
        wrong: {
          setup: close(half('This tells which bins got which signs but not how anyone could see whether a sign worked.')),
          result: close(half('This gives the numbers that came out but not how the students got them.')),
          aim: misses('This tells what the school wanted to know and not how it found out.'),
          next: misses('This tells what the school will test later.'),
          lesson: misses('This tells what can be learned from the test and not how the test was done.'),
        },
        solution: [
          'The word "how" decides: the sentence has to tell what was done, and not what came out of it.',
          'The notes say that students emptied the bins every Friday and weighed the trash.',
          'Weighing the trash shows how well a sign worked, because the signs were meant to keep trash out.',
        ],
      },
      {
        kind: 'result',
        ask: 'give the numbers that show which kind of sign worked better',
        right: 'result',
        wrong: {
          // The only close one, so that every question has a second sentence that says which sign worked better.
          lesson: close(half('This says which kind of sign worked better, but the numbers that show it are missing.')),
          setup: half('This gives numbers for both kinds of sign, but they count the bins and not the trash.'),
          method: half('This says that the trash was weighed but not how much of it there was.'),
          aim: misses('This asks which kind of sign is better and gives no numbers.'),
          next: misses('This is about a test that has not been done yet.'),
        },
        solution: [
          'Two things decide: there have to be numbers, and they have to show which sign "worked better."',
          'Ten bins of each kind are numbers too, but they say nothing about how well the signs worked.',
          'The numbers for the trash do: 2 pounds with pictures and 6 pounds with words.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0023',
    key: 'braille-moon-type',
    v: 1,
    pool: 'practice',
    level: 3,
    notes: [
      'Braille and Moon type are read by touch. In braille, one to six raised dots stand for a letter.',
      'In Moon type, the letters are raised lines and curves, and many of them look like the letters of print.',
      'People who could read print before they lost their sight often find Moon type easier to learn.',
      'Books in braille take up less space than books in Moon type.',
      'Louis Braille, who was blind, published his system in France in 1829; William Moon, who was blind too, published his in England in the 1840s.',
    ],
    sentences: {
      shapes: "A reader's fingers find groups of one to six raised dots in braille, whereas in Moon type they find raised lines and curves.",
      makers: 'Both of the systems were published by men who were blind themselves: Louis Braille in France and William Moon in England.',
      learn: 'For people who could read print before they lost their sight, the letters of Moon type may be familiar and easier to learn.',
      space: 'Books in braille have an advantage over books in Moon type: they take up less space, so more of them fit on a shelf.',
      weigh: 'Moon type is often easier for people who once read print, whereas braille has the advantage that its books take up less space.',
      dates: 'Braille is the older of the two systems: it was published in 1829, whereas Moon type was published in the 1840s.',
    },
    goals: [
      {
        kind: 'argue',
        ask: 'suggest Moon type to a woman who has read print all her life and has recently lost her sight',
        right: 'learn',
        near: ['weigh'],
        wrong: {
          shapes: close(half('This describes the letters of Moon type but does not say why they would suit this reader.')),
          space: close(half('This does name an advantage, but it is one of braille and not of Moon type.')),
          makers: close(half('This names a person who was blind too, but it gives her no reason to choose his system.')),
          dates: misses('This compares the ages of the two systems, which is no reason to choose either.'),
        },
        solution: [
          'The goal says two things about the reader: she knows print, and she lost her sight only recently.',
          'The notes have a fact for just such readers: they often find Moon type easier to learn.',
          'One sentence uses that fact, while less space on a shelf would speak for the other system.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast the two systems by what a reader feels on the page',
        right: 'shapes',
        wrong: {
          weigh: close(half('This is a contrast between the two systems, but it is about learning and space and not about what is on the page.')),
          dates: close(half('This is a contrast between the two systems, but it is about the years in which they were published.')),
          learn: close(half('This hints at the letters of Moon type, but it never says what they are like, and braille is not in it.')),
          space: half('This compares the size of the books and not what is on their pages.'),
          makers: misses('This tells what the two inventors had in common.'),
        },
        solution: [
          'A contrast between the two systems is not enough: the words "what a reader feels on the page" decide.',
          'The notes describe it for each system: raised dots in braille, and raised lines and curves in Moon type.',
          'Only one sentence sets the dots against the lines and curves.',
        ],
      },
      {
        kind: 'argue',
        ask: 'show that each of the two systems has a strength that the other does not have',
        right: 'weigh',
        wrong: {
          space: close(half('This gives a strength of braille only.')),
          learn: close(half('This gives a strength of Moon type only.')),
          shapes: close(misses('This tells how the two systems differ, but it does not call either one a strength.')),
          dates: misses('This tells which system is older, and that is not a strength of either.'),
          makers: misses('This tells what the two inventors had in common.'),
        },
        solution: [
          'The word "each" decides: the sentence needs one strength for braille and another for Moon type.',
          'In the notes, Moon type is easier for some people to learn, and books in braille take up less space.',
          'A sentence with one of these strengths does half of the job, and one sentence has both.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Second batch, test
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-rs-0024',
    key: 'sundial-water-clock',
    v: 1,
    pool: 'test',
    level: 1,
    notes: [
      'People in ancient Egypt told the time with sundials and with water clocks.',
      'A sundial shows the time by the position of a shadow.',
      'It cannot be used at night or under a cloudy sky, but a water clock can.',
      'Some water clocks were stone jars with a small hole near the bottom.',
      'While the water ran out, marks inside the jar showed how much time had passed.',
    ],
    sentences: {
      both: 'The sundial and the water clock were both used to tell the time in ancient Egypt.',
      how: 'A sundial shows the time by a shadow, while a water clock shows it by the water in a jar.',
      night: 'A sundial cannot be used at night or under a cloudy sky, while a water clock can.',
      jar: 'Some of the water clocks in ancient Egypt were stone jars that had a small hole.',
      marks: 'While water ran out of the jar, marks on the inside showed how much time had passed.',
      dial: 'The sundial, which was used in ancient Egypt, shows the time by the position of a shadow.',
    },
    goals: [
      {
        kind: 'difference',
        ask: 'point out a difference between the ways in which the two clocks show the time',
        right: 'how',
        wrong: {
          night: misses('This is a difference between the two clocks, but it is about when they can be used and not how they show the time.'),
          both: misses('This names both clocks, but it tells what they have in common.'),
          dial: half('This tells how a sundial shows the time and leaves the water clock out.'),
          marks: half('This tells how a water clock shows the time and leaves the sundial out.'),
          jar: half('This tells what a water clock was made of and leaves the sundial out.'),
        },
        solution: ['A difference needs both clocks, and it has to be about how they show the time.', 'One sentence gives a shadow for the sundial and the water in a jar for the water clock.'],
      },
      {
        kind: 'explain',
        ask: 'explain how people could read the time from a water clock',
        right: 'marks',
        near: ['how'],
        wrong: {
          jar: half('This tells what a water clock looked like but not how the time was read from it.'),
          dial: misses('This explains how the time is read from the other clock, the sundial.'),
          both: half('This tells where the two clocks were used but not how either of them was read.'),
          night: half('This tells when a water clock can be used but not how it was read.'),
        },
        solution: ['To read a clock, a person needs to know where to look and what it means.', 'The notes give the answer: marks inside the jar showed how much time had passed.'],
      },
      {
        kind: 'argue',
        ask: 'point out an advantage that the water clock had over the sundial',
        right: 'night',
        wrong: {
          how: misses('This compares the two clocks, but it does not say that either of them was better.'),
          both: half('This names both clocks, but it tells where they were used and not that either of them was better.'),
          dial: half('This is about the sundial alone, so no advantage of the water clock can be seen.'),
          jar: half('This is about the water clock alone, so it cannot show an advantage over the sundial.'),
          marks: half('This is about the water clock alone, so it cannot show an advantage over the sundial.'),
        },
        solution: ['An advantage over the sundial is something that a water clock can do and a sundial cannot.', 'The notes name one: a water clock can be used at night and under a cloudy sky.'],
      },
    ],
  },
  {
    id: 'rw-rs-0025',
    key: 'matzeliger-lasting-machine',
    v: 2,
    pool: 'test',
    level: 2,
    notes: [
      'Jan Ernst Matzeliger (1852–1889) came from Suriname to Lynn, Massachusetts, a center of shoemaking.',
      'In a step called lasting, the upper part of a shoe is shaped and joined to the sole.',
      'Machines already did other steps, but lasting was done by hand, and a skilled worker could do about 50 pairs of shoes a day.',
      'In 1883, Matzeliger patented a machine that could later do up to 700 pairs a day.',
      'Good shoes became affordable for many more people.',
    ],
    sentences: {
      person: 'Jan Ernst Matzeliger, an inventor who had come from Suriname to Lynn, Massachusetts, patented a machine for making shoes.',
      speed: 'A skilled worker who did the lasting by hand could do about 50 pairs a day, whereas a machine by Matzeliger could do up to 700.',
      step: 'Lasting is the step of shoemaking in which the upper part of a shoe is shaped and then joined to the sole.',
      buyers: 'When machines by Matzeliger did the lasting, good shoes became affordable for many more people than before.',
      gap: 'Lasting was still done by hand when Matzeliger patented his machine in 1883, although machines already did other steps.',
      output: 'The machine that Matzeliger patented in 1883 could later do the lasting for up to 700 pairs of shoes a day.',
    },
    goals: [
      {
        kind: 'explain',
        ask: 'explain to readers who know nothing about shoemaking what lasting is',
        right: 'step',
        wrong: {
          // The only close one, so that every question has a second sentence that begins with lasting.
          gap: close(audience('This tells how lasting was done, but it uses the word as if the readers knew what it means.')),
          speed: audience('This tells how fast lasting could be done, but it uses the word as if the readers knew what it means.'),
          output: audience('This tells how much lasting a machine could do, but it uses the word as if the readers knew what it means.'),
          buyers: audience('This uses the word "lasting" as if the readers knew it, and then it turns to the people who buy shoes.'),
          person: misses('This introduces the inventor, and lasting is not in it.'),
        },
        solution: [
          'A sentence can use the word "lasting" without saying what it means, so look for the one that explains it.',
          'The notes do so: the upper part of a shoe is shaped and joined to the sole.',
          'One sentence gives this meaning in words that need no knowledge of shoemaking.',
        ],
      },
      {
        kind: 'difference',
        ask: 'show how much faster the work became with the machine',
        right: 'speed',
        wrong: {
          output: close(half('This gives the speed of the machine, but nothing to compare it with.')),
          gap: close(half('This tells how the work was done before the machine, but it says nothing about speed.')),
          buyers: misses('This tells what the machine did for people who buy shoes and not how fast it was.'),
          step: misses('This explains what lasting is and not how fast it was done.'),
          person: misses('This introduces the inventor and says nothing about speed.'),
        },
        solution: [
          'To show how much faster something became, a sentence needs the old speed and the new one.',
          'In the notes, these are about 50 pairs a day by hand and up to 700 with the machine.',
          'The new number alone is not enough, and one sentence has the old number as well.',
        ],
      },
      {
        kind: 'result',
        ask: 'show what the machine meant for people outside the factories',
        right: 'buyers',
        wrong: {
          output: close(half('This tells what the machine could do inside a factory and stops there.')),
          speed: close(half('This tells what changed for the work inside a factory and stops there.')),
          gap: misses('This tells how the work was done before the machine and says nothing about anybody else.'),
          step: misses('This explains a step in the making of a shoe.'),
          person: misses('This introduces the inventor and not the effect of his machine.'),
        },
        solution: [
          'The deciding words are "outside the factories": the speed of the work is a matter for the people inside.',
          'The notes name one effect on everybody else: good shoes became affordable for many more people.',
          'One sentence joins that effect to the machine.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0026',
    key: 'two-waiting-stories',
    v: 2,
    pool: 'test',
    level: 2,
    notes: [
      '"Platform Nine" and "The Spare Cup" are two short stories written for this app.',
      'In "Platform Nine," a man waits at a train station for his brother, and he tells the story himself.',
      'In "The Spare Cup," a girl waits at home for a new neighbor, and a narrator outside the story tells it.',
      'In both stories, the visitor has not come when the story ends.',
      'At the end, the man throws his flowers away, and the girl puts fresh water on for tea.',
    ],
    sentences: {
      both: 'In "Platform Nine" and in "The Spare Cup," somebody waits for a visitor, and the visitor has not come when the story ends.',
      teller: 'The man in "Platform Nine" tells his story himself, whereas a narrator outside the story tells "The Spare Cup."',
      ending: 'At the end of "Platform Nine," the man throws his flowers away, whereas the girl in "The Spare Cup" makes fresh tea.',
      visitor: 'In both stories, somebody is waiting for a visitor: a brother in "Platform Nine" and a new neighbor in "The Spare Cup."',
      platform: '"Platform Nine" is a short story about a man who waits at a train station for his brother and tells of it himself.',
      cup: '"The Spare Cup" is a short story about a girl who waits at home for a new neighbor who has not come when it ends.',
    },
    goals: [
      {
        kind: 'difference',
        ask: 'contrast the hope that is left to the two characters at the end',
        right: 'ending',
        wrong: {
          visitor: misses('This tells what the two characters have in common, and it says nothing about hope.'),
          teller: close(half('This is a contrast between the two stories, but it is about who tells them and not about hope.')),
          both: close(misses('This is about how the stories end, but it tells what the endings have in common.')),
          cup: half('This tells how one of the two stories ends and leaves the man out.'),
          platform: misses('This introduces one of the two stories and says nothing about its end.'),
        },
        solution: [
          'A contrast between the stories is not enough: it has to do with hope.',
          'A man who throws his flowers away no longer expects his brother, and a girl who puts water on for tea still expects a guest.',
          'One sentence sets these two endings side by side.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast the points of view from which the two stories are told',
        right: 'teller',
        wrong: {
          ending: close(half('This is a contrast, but it is about what the characters do at the end and not about who tells the story.')),
          visitor: misses('This is about the visitors in the two stories and not about who tells the story.'),
          platform: close(half('This says who tells "Platform Nine" and leaves the other story out.')),
          both: misses('This tells what the two stories have in common.'),
          cup: misses('This says what one of the stories is about and not who tells it.'),
        },
        solution: [
          'The point of view of a story depends on who tells it.',
          'In the notes, the man tells his story himself, and a narrator outside the story tells the other one.',
          'One sentence contrasts the tellers, and not what happens in the stories.',
        ],
      },
      {
        kind: 'similarity',
        ask: 'point out what is the same about the way in which the two stories end',
        right: 'both',
        wrong: {
          // The only close one, so that every question has a second sentence about something that the stories share.
          visitor: close(misses('This is something that the two stories share, but it tells whom somebody waits for and not how the stories end.')),
          ending: half('This is about the end of both stories, but it tells how differently they end.'),
          teller: misses('This names both stories, but it tells how differently they are told.'),
          cup: half('This tells how one of the two stories ends and leaves the other out.'),
          platform: misses('This introduces one of the two stories and says nothing about its end.'),
        },
        solution: [
          'Two things decide: the sentence has to be about the end, and it has to say what is the same there.',
          'What the man and the girl do at the end is different, and whom they wait for is not about the end.',
          'In the notes, the visitor has not come when the story ends, and one sentence says this of both stories.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0027',
    key: 'ceres-and-pluto',
    v: 2,
    pool: 'test',
    level: 3,
    notes: [
      'Ceres was found between Mars and Jupiter in 1801 and was called a planet.',
      'Many more bodies were then found in the same region, and by the 1860s Ceres was counted among the asteroids.',
      'Pluto was found beyond Neptune in 1930 and was called the ninth planet.',
      'From 1992 on, many more bodies were found in the region of Pluto.',
      'In 2006, astronomers agreed on what a planet is, and Ceres and Pluto were both named dwarf planets.',
    ],
    sentences: {
      pattern: 'Ceres and Pluto have a similar history: each lost the name of planet after many more bodies had been found in its own region of space.',
      ceres: 'Ceres was called a planet after it was found in 1801, but by the 1860s it was no longer counted as one but as an asteroid.',
      up: 'The names given in 2006 took something from Pluto, which had been a planet, but not from Ceres, which had been an asteroid.',
      same: 'In 2006, when astronomers agreed on what a planet is, both Ceres and Pluto were given the same new name: dwarf planet.',
      where: 'Ceres and Pluto were found far from each other: the one between Mars and Jupiter in 1801, the other beyond Neptune in 1930.',
      pluto: 'Pluto was called the ninth planet from 1930 until 2006, though many more bodies had been found in its region since 1992.',
    },
    goals: [
      {
        kind: 'argue',
        ask: 'answer the claim that Pluto was the first body to lose the name of planet',
        right: 'ceres',
        // It says that Ceres lost the name too, though not when.
        near: ['pattern'],
        wrong: {
          pluto: close(half('This tells how Pluto lost the name but not whether another body had lost it before.')),
          up: close(half('This says that Ceres had been an asteroid before 2006 but not that it had ever been called a planet.')),
          same: close(half('This gives both bodies a new name in the same year, so it does not show that either was first.')),
          where: misses('This tells where and when the two bodies were found and not what they were called.'),
        },
        solution: [
          'To answer the claim, the sentence has to name a body that was called a planet and lost the name before 2006.',
          'In the notes, this is Ceres: it was called a planet in 1801 and was counted among the asteroids by the 1860s.',
          'One sentence gives both halves, the name and the loss of it, with dates long before the change for Pluto.',
        ],
      },
      {
        kind: 'similarity',
        ask: 'show that the same kind of discovery stood behind the change of name for both bodies',
        right: 'pattern',
        wrong: {
          same: close(half('This gives something that the two have in common, but it is the name of 2006 and not a discovery.')),
          pluto: close(half('This names the discovery for Pluto and leaves Ceres out.')),
          where: close(half('This is about two discoveries, but they are those of the bodies themselves, and it stresses how they differ.')),
          ceres: half('This tells how the name of Ceres changed, but it does not mention the discovery behind the change, and it leaves Pluto out.'),
          up: misses('This tells how differently the two came out of the change of 2006.'),
        },
        solution: [
          'Two things decide: a discovery, and the same one for both bodies.',
          'In the notes, many more bodies were found in the region of Ceres, and later many more in the region of Pluto.',
          'One sentence says this of both, and it ties the change of name to it.',
        ],
      },
      {
        kind: 'difference',
        ask: 'show that the decision of 2006 did not mean the same for Ceres as it did for Pluto',
        right: 'up',
        wrong: {
          same: close(misses('This is about the decision of 2006, but it tells what was the same for both.')),
          pluto: close(half('This tells what the decision meant for Pluto and leaves Ceres out.')),
          where: close(half('This is a difference between the two, but it is about where and when they were found.')),
          pattern: misses('This tells what the histories of the two have in common.'),
          ceres: half('This is about Ceres in the 1800s, long before the decision.'),
        },
        solution: [
          'The sentence has to be about 2006, and it has to set Ceres against Pluto.',
          'In the notes, Pluto had been called a planet until then, while Ceres had long been counted among the asteroids.',
          'So the new name was a loss for only one of them, and one sentence says so.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0028',
    key: 'cedar-and-ridge-trails',
    v: 1,
    pool: 'test',
    level: 1,
    notes: [
      'Cedar Trail and Ridge Trail start at the same parking lot and come out at the same lake.',
      'Cedar Trail is two miles long and shaded by tall trees, and a stream runs beside it.',
      'Ridge Trail is three miles long and crosses open ground near the top of a hill.',
      'For a week or two each spring, the stream covers the path on Cedar Trail.',
      'Ridge Trail is never under water, but in winter the wind is strong there.',
    ],
    sentences: {
      flood: 'For a week or two each spring, water from the stream covers the path on Cedar Trail.',
      wind: 'In winter, there is a strong wind on the open ground that Ridge Trail crosses.',
      dry: 'No matter what the season is, the path on Ridge Trail is never under water.',
      shade: 'On the way to the lake, tall trees give shade to people who take Cedar Trail.',
      start: 'People who take Cedar Trail and people who take Ridge Trail start at the same parking lot.',
      end: 'People who take Cedar Trail and people who take Ridge Trail come out at the same lake.',
    },
    goals: [
      {
        kind: 'argue',
        ask: 'warn hikers about a problem on the shorter trail',
        right: 'flood',
        wrong: {
          // The only one with this slip, so that every question has a second sentence that warns of something.
          wind: half('This is a warning, but it is about Ridge Trail, which is the longer one.'),
          shade: misses('This is about the shorter trail, but it names something good about it and not a problem.'),
          dry: misses('This tells something good about the longer trail.'),
          start: misses('This tells where both trails begin and names no problem.'),
          end: misses('This tells where both trails end and names no problem.'),
        },
        solution: ['The notes tell which trail is shorter: Cedar Trail is two miles long, and Ridge Trail is three.', 'The problem on Cedar Trail is the stream, which covers the path for a week or two each spring.'],
      },
      {
        kind: 'argue',
        ask: 'give hikers a reason to choose the longer trail',
        right: 'dry',
        // A problem on one trail can be read as a reason to take the other.
        near: ['flood'],
        wrong: {
          shade: half('This is a reason to choose a trail, but Cedar Trail is the shorter one.'),
          wind: misses('This is about the longer trail, but a strong wind in winter is no reason to choose it.'),
          start: misses('Both trails start at the same place, so this is no reason to choose either of them.'),
          end: misses('Both trails end at the same place, so this is no reason to choose either of them.'),
        },
        solution: ['The notes tell which trail is longer: Ridge Trail is three miles long, and Cedar Trail is two.', 'One sentence names something good about Ridge Trail: its path is never under water.'],
      },
      {
        kind: 'similarity',
        ask: 'assure two friends who want to take different trails that they can meet again when they have finished',
        right: 'end',
        wrong: {
          start: half('This names something that the two trails share, but it is the place where the friends would part.'),
          flood: misses('This is about one of the trails and tells nothing about a place to meet.'),
          wind: misses('This is about one of the trails and tells nothing about a place to meet.'),
          dry: misses('This is about one of the trails and tells nothing about a place to meet.'),
          shade: misses('This mentions the lake, but it does not say that the other trail leads there too.'),
        },
        solution: ['The friends need one place that both trails lead to.', 'In the notes, both trails come out at the same lake, and one sentence says so.'],
      },
    ],
  },
  {
    id: 'rw-rs-0029',
    key: 'two-and-three-toed-sloths',
    v: 1,
    pool: 'test',
    level: 1,
    notes: [
      'Sloths live in the treetops of Central and South America.',
      'Two-toed sloths have two claws on each front foot, and three-toed sloths have three.',
      'Both kinds have three claws on each back foot.',
      'Two-toed sloths are active at night, while three-toed sloths can be active by day as well.',
      'Extra bones in the neck let three-toed sloths turn their heads very far.',
    ],
    sentences: {
      back: 'Two-toed sloths and three-toed sloths have three claws on each of their back feet.',
      front: 'Two-toed sloths have two claws on each front foot, while three-toed sloths have three.',
      threes: 'Three-toed sloths have three claws on each front foot and three on each back foot.',
      active: 'Two-toed sloths are active at night, while three-toed sloths can be active by day as well.',
      home: 'Two-toed sloths and three-toed sloths live in the treetops of Central and South America.',
      neck: 'Because of extra bones in the neck, three-toed sloths can turn their heads very far.',
    },
    goals: [
      {
        kind: 'argue',
        ask: 'show that the name "two-toed" does not fit all four feet of the animal',
        right: 'back',
        wrong: {
          front: half('This is about claws, but it names the two feet that the name does fit.'),
          threes: half('This is about claws on all four feet, but they are the feet of the three-toed sloth.'),
          active: misses('This tells when the animals are active and says nothing about their feet.'),
          home: misses('This tells where the animals live and says nothing about their feet.'),
          neck: misses('This is about the neck of the other kind of sloth.'),
        },
        solution: ['Look for feet of a two-toed sloth that do not have two claws.', 'In the notes, both kinds have three claws on each back foot, and one sentence says so.'],
      },
      {
        kind: 'difference',
        ask: 'tell visitors which kind of sloth they are more likely to see moving around at noon',
        right: 'active',
        wrong: {
          front: half('This sets the two kinds side by side, but it is about their claws and not about when they move around.'),
          home: misses('This tells where both kinds live, so it does not help to choose between them.'),
          back: misses('This tells what the feet of both kinds have in common.'),
          threes: misses('This is about the claws of one kind and not about when it moves around.'),
          neck: misses('This tells how one kind can move its head but not at what time of day it is active.'),
        },
        solution: ['Noon is in the middle of the day, so the time when each kind is active decides.', 'One sentence tells this of both kinds: only three-toed sloths can be active by day.'],
      },
      {
        kind: 'similarity',
        ask: 'point out something other than their feet that the two kinds have in common',
        right: 'home',
        wrong: {
          back: half('This is something that the two kinds have in common, but it is about their feet.'),
          active: misses('This tells how the two kinds differ.'),
          front: misses('This tells how the two kinds differ, and it is about their feet.'),
          threes: misses('This is about one of the two kinds, and it is about its feet.'),
          neck: misses('This is about one of the two kinds and leaves the other out.'),
        },
        solution: ['The sentence has to be true of both kinds, and it must not be about feet.', 'In the notes, all sloths live in the treetops of Central and South America, and one sentence says this of both kinds.'],
      },
    ],
  },
  {
    id: 'rw-rs-0030',
    key: 'blue-and-green-airplanes',
    v: 1,
    pool: 'test',
    level: 1,
    notes: [
      'A class folded paper airplanes from sheets of one size: blue ones with narrow wings and green ones with wide wings.',
      'In the gym, the blue airplanes flew 40 feet on average, and the green ones flew 25.',
      'The green ones stayed in the air for four seconds on average, and the blue ones for two.',
      'It took ten minutes to fold a green airplane and three to fold a blue one.',
      'Outdoors, on a windy day, hardly any airplane of either kind flew straight.',
    ],
    sentences: {
      far: 'In the gym, the blue airplanes flew 40 feet on average, while the green ones flew only 25.',
      long: 'In the gym, the green airplanes stayed in the air for four seconds, and the blue ones for two.',
      fold: 'It took three minutes to fold a blue airplane, while it took ten minutes to fold a green one.',
      wind: 'On a windy day outdoors, hardly any of the blue or the green airplanes flew straight.',
      paper: 'The blue airplanes and the green airplanes were folded from sheets of the same size.',
      wings: 'The blue airplanes had narrow wings, while the green airplanes had wide ones.',
    },
    goals: [
      {
        kind: 'argue',
        ask: 'show that wide wings were an advantage in the gym',
        right: 'long',
        wrong: {
          far: half('This compares the two kinds in the gym, but here the ones with narrow wings did better.'),
          fold: half('This compares the two kinds, but it is an advantage of the ones with narrow wings.'),
          wings: misses('This tells which airplanes had wide wings but not what good the wings did.'),
          wind: misses('This is about flying outdoors, where neither kind did well.'),
          paper: misses('This tells what the two kinds had in common before they flew.'),
        },
        solution: ['The notes tell which airplanes had wide wings: the green ones.', 'So look for something that the green airplanes did better in the gym: they stayed in the air for four seconds, and the blue ones for two.'],
      },
      {
        kind: 'argue',
        ask: 'point out an advantage of the narrow-winged airplanes that has nothing to do with how they fly',
        right: 'fold',
        wrong: {
          far: half('This is an advantage of the airplanes with narrow wings, but it is about how far they fly.'),
          long: half('This compares the two kinds, but the ones with wide wings do better, and it is about flying.'),
          wings: misses('This tells how the airplanes looked but not what was better about either kind.'),
          paper: misses('This has nothing to do with flying, but it is the same for both kinds, so it is no advantage.'),
          wind: misses('This is about how the airplanes fly, and it is the same for both kinds.'),
        },
        solution: ['The notes tell which airplanes had narrow wings: the blue ones.', 'Apart from flying, one thing was better about them: they took three minutes to fold and not ten.'],
      },
      {
        kind: 'similarity',
        ask: 'point out a flight result that was the same for wide wings and for narrow ones',
        right: 'wind',
        wrong: {
          paper: half('This is the same for both kinds, but it is about the paper and not a result of a flight.'),
          far: misses('This is a result of a flight, but the two kinds did not do equally well.'),
          long: misses('This is a result of a flight, but the two kinds did not do equally well.'),
          fold: misses('This is a difference between the two kinds, and it is not about flying.'),
          wings: misses('This tells how the two kinds differed.'),
        },
        solution: ['Two things decide: it has to be about flying, and it has to be the same for both kinds.', 'In the notes, hardly any airplane of either kind flew straight on a windy day.'],
      },
    ],
  },
  {
    id: 'rw-rs-0031',
    key: 'one-play-two-schools',
    v: 1,
    pool: 'test',
    level: 2,
    notes: [
      '"Low Tide" is a short play written for this app about a captain and his grown daughter, Mina.',
      'Two schools put it on. At Hill School, the stage was bare except for one lamp, and at Bay School it showed a painted harbor.',
      'At Hill School, the captain shouted his last words, "Then go." At Bay School, he whispered them.',
      'Afterward, most people at Hill School called the captain angry, and most at Bay School called him sad.',
      'Both schools left out the final scene, in which Mina comes back.',
    ],
    sentences: {
      set: 'At Hill School, the stage was bare except for one lamp, while at Bay School it showed a painted harbor.',
      line: 'At Hill School, the captain shouted his last words, "Then go," while at Bay School he whispered them.',
      mood: 'Most people at Hill School called the captain angry, while most people at Bay School called him sad.',
      cause: 'Where the captain shouted his last words, most people called him angry, and where he whispered them, sad.',
      cut: 'Neither at Hill School nor at Bay School did people see the final scene, in which Mina comes back.',
      story: 'Both at Hill School and at Bay School, people saw a play about a captain and his grown daughter.',
    },
    goals: [
      {
        kind: 'generalize',
        ask: 'show that the way in which a line is spoken can change how people see a character',
        right: 'cause',
        wrong: {
          line: close(half('This tells how differently the line was spoken, but not what that did to the way people saw the captain.')),
          mood: close(half('This tells how differently people saw the captain, but not that his last words had been spoken differently.')),
          set: misses('This contrasts the two stages and not the ways in which a line was spoken.'),
          cut: misses('This tells which scene was left out at both schools.'),
          story: misses('This tells what the play is about and what the two schools had in common.'),
        },
        solution: [
          'The goal has two parts: how the line was spoken, and how people saw the character.',
          'The notes give both for each school: shouted and angry at one, whispered and sad at the other.',
          'One sentence joins the two parts, and the others give one of them at most.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast how much of the place each school left to the imagination',
        right: 'set',
        wrong: {
          line: close(half('This contrasts the two schools, but it is about the way in which a line was spoken and not about the place.')),
          mood: close(half('This contrasts what people thought of the captain and not what they saw of the place.')),
          cut: close(half('This tells what people had to imagine, but it is a scene and not the place, and it was the same at both schools.')),
          cause: misses('This tells what the voice of the captain did to the way people saw him.'),
          story: misses('This tells what the two schools had in common.'),
        },
        solution: [
          'What people see of a place in a play is what the stage shows.',
          'On a bare stage with one lamp, people have to imagine the harbor. On the other stage, it was painted for them.',
          'One sentence sets the two stages side by side.',
        ],
      },
      {
        kind: 'similarity',
        ask: 'point out a change to the play as it was written that the two schools had in common',
        right: 'cut',
        wrong: {
          // The only close one, so that every question has a second sentence about something that the schools share.
          story: close(half('This is something that the two schools had in common, but it is the play as it was written and not a change to it.')),
          set: misses('This tells how the two schools differed.'),
          line: misses('This tells how the two schools differed.'),
          mood: misses('This tells how the people at the two schools differed in what they thought of the captain.'),
          cause: misses('This tells what came of a difference between the two schools.'),
        },
        solution: [
          'Two things decide: both schools did it, and it changed the play.',
          'In the notes, both schools left out the final scene, in which Mina comes back.',
          'One sentence says that people at neither school saw that scene.',
        ],
      },
    ],
  },
  {
    id: 'rw-rs-0032',
    key: 'grass-bridge-root-bridges',
    v: 1,
    pool: 'test',
    level: 2,
    notes: [
      "The Q'eswachaka bridge in Peru hangs from ropes of twisted grass, and people from four communities replace it every year.",
      'Making the new bridge takes about three days.',
      'In northeastern India, Khasi people guide the roots of living fig trees across streams to form bridges.',
      'It may take 15 years or more before people can walk on such a bridge.',
      'While its tree is healthy, a root bridge grows stronger with age, and some are more than 100 years old.',
    ],
    sentences: {
      age: 'The grass bridge in Peru is replaced every year, while a root bridge in India grows stronger with age.',
      build: 'The grass bridge in Peru is made in about three days, while a root bridge in India may take 15 years or more.',
      stuff: 'The bridge in Peru hangs from ropes of twisted grass, while the bridges in India are formed from living roots.',
      plants: 'Both the bridge in Peru and the bridges in India are made from plants: the one from grass, the others from trees.',
      peru: 'In Peru, people from four communities twist grass into ropes and hang a new bridge from them every year.',
      india: 'In India, Khasi people guide the roots of living fig trees across a stream until they form a bridge.',
    },
    goals: [
      {
        kind: 'difference',
        ask: 'contrast what the passing years do to a bridge of each kind once it is in use',
        right: 'age',
        wrong: {
          build: close(half('This is a contrast, and it is about time, but it tells how long it takes to make a bridge and not what happens to it later.')),
          stuff: close(half('This is a contrast, but it is about what the bridges are made from and not about the passing years.')),
          peru: half('This tells how often one bridge is made again and leaves the root bridges out.'),
          india: half('This tells how one kind of bridge is made and leaves the grass bridge out.'),
          plants: misses('This tells what the bridges have in common.'),
        },
        solution: [
          'The words that decide are "once it is in use": the time before a bridge is finished does not count.',
          'In the notes, the grass bridge has to be replaced every year, and a root bridge grows stronger with age.',
          'One sentence sets these two facts side by side.',
        ],
      },
      {
        kind: 'difference',
        ask: 'contrast how patient the builders have to be before anybody can cross',
        right: 'build',
        wrong: {
          age: close(half('This is a contrast, and it is about time, but it tells what happens to the bridges after people have begun to cross them.')),
          stuff: close(half('This is a contrast, but it is about what the bridges are made from and not about how long the builders wait.')),
          peru: half('This is about the builders in Peru and leaves the ones in India out.'),
          india: half('This is about the builders in India and leaves the ones in Peru out.'),
          plants: misses('This tells what the bridges have in common.'),
        },
        solution: [
          'Patience before anybody can cross means the time from the start of the work to the first walk over the bridge.',
          'In the notes, this is about three days for the grass bridge and 15 years or more for a root bridge.',
          'One sentence gives both times.',
        ],
      },
      {
        kind: 'explain',
        ask: 'explain to readers who have never heard of a living bridge how people make one',
        right: 'india',
        // It says "formed from living roots", which some would take for an explanation.
        near: ['stuff'],
        wrong: {
          peru: close(half('This explains how a bridge is made, but it is the one made of grass that has been twisted into ropes.')),
          plants: close(half('This says that all of the bridges are made from plants, but it does not explain how any of them is formed.')),
          age: misses('This tells what becomes of the bridges over the years and not how they are formed.'),
          build: misses('This tells how long it takes to make the bridges and not how it is done.'),
        },
        solution: [
          'A living bridge has to be formed by something that goes on growing.',
          'In the notes, the roots of living fig trees are guided across a stream.',
          'One sentence explains this: the living roots themselves form the bridge.',
        ],
      },
    ],
  },
]

/**
 * Written, and not yet passed by enough readers (a hard one needs two clean ones). Nothing draws from this list; the tests look it
 * over. When the review file says "passed" for the version that stands here, move the entry up.
 */
export const RS_CARDS_WAITING: readonly RsCard[] = []
