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
]
