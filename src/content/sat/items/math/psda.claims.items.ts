import { defineSatItems } from '../../define'
import { mathTemplate, range } from '../../math/kit'
import { finish, upper } from './data.helpers'

// Each template has several designs of the study (`d`, or `s` and `a`), so that no kind of choice is always the right one.
// Design 0 is the one of the reference; the golden rows leave `d`, `v` and `w` out.

/** A group at a place, and the two groups around it that a careless reader takes instead. */
interface Group {
  /** "students" */
  them: string
  /** "Lakeview High School": reads on after "at" and "with". */
  place: string
  /** The same kind everywhere, and one word for its members. */
  wide: readonly [group: string, them: string]
  /** The others at the place, and one word for its members. */
  near: readonly [group: string, them: string]
  /** True when `near` takes `them` in. */
  holds: boolean
  animals?: true
}
const GROUPS: readonly Group[] = [
  { them: 'students', place: 'Lakeview High School', wide: ['high school students in the state', 'students'], near: ['people who work or study at Lakeview High School', 'people'], holds: true },
  { them: 'nurses', place: 'Mercy Hospital', wide: ['nurses in the country', 'nurses'], near: ['people who work at Mercy Hospital', 'people'], holds: true },
  { them: 'dogs', place: 'the Elm Street shelter', wide: ['dogs in the city', 'dogs'], near: ['animals at the Elm Street shelter', 'animals'], holds: true, animals: true },
  { them: 'drivers', place: 'the Northside bus company', wide: ['bus drivers in the country', 'drivers'], near: ['people who work for the Northside bus company', 'people'], holds: true },
  { them: 'sixth graders', place: 'Rivera Middle School', wide: ['sixth graders in the district', 'sixth graders'], near: ['students at Rivera Middle School', 'students'], holds: true },
  { them: 'cooks', place: 'the Harbor hotel chain', wide: ['hotel cooks in the country', 'cooks'], near: ['people who work at the Harbor hotel chain', 'people'], holds: true },
  { them: 'teachers', place: 'Ridge Community College', wide: ['teachers in the state', 'teachers'], near: ['people who work at Ridge Community College', 'people'], holds: true },
  { them: 'members', place: 'the Eastside pool', wide: ['people who swim in the city', 'swimmers'], near: ['workers at the Eastside pool', 'workers'], holds: false },
  { them: 'first-year students', place: 'Marlow College', wide: ['first-year college students in the country', 'students'], near: ['students at Marlow College', 'students'], holds: true },
  { them: 'residents', place: 'Birch Tower', wide: ['people who live in the city', 'people'], near: ['people who work in Birch Tower', 'people'], holds: false },
  { them: 'cats', place: 'the Pine Road clinic', wide: ['cats in the county', 'cats'], near: ['animals seen at the Pine Road clinic', 'animals'], holds: true, animals: true },
  { them: 'players', place: 'the Kestrel soccer club', wide: ['soccer players in the country', 'players'], near: ['people who watch matches at the Kestrel soccer club', 'people'], holds: false },
  { them: 'bakers', place: 'the Maple Lane bakeries', wide: ['bakers in the country', 'bakers'], near: ['people who work at the Maple Lane bakeries', 'people'], holds: true },
  { them: 'horses', place: 'the Willow Creek stables', wide: ['horses in the state', 'horses'], near: ['animals at the Willow Creek stables', 'animals'], holds: true, animals: true },
  { them: 'guides', place: 'the Stonefield museum', wide: ['museum guides in the country', 'guides'], near: ['people who work at the Stonefield museum', 'people'], holds: true },
  { them: 'campers', place: 'Camp Birchwood', wide: ['summer campers in the state', 'campers'], near: ['people who work or stay at Camp Birchwood', 'people'], holds: true },
  { them: 'violin students', place: 'the Northgate music school', wide: ['violin students in the city', 'violin students'], near: ['students at the Northgate music school', 'students'], holds: true },
  { them: 'patients', place: 'the Lakeside clinic', wide: ['patients in the region', 'patients'], near: ['people who work at the Lakeside clinic', 'people'], holds: false },
]
const MEASURES: readonly (readonly [what: string, unit: string])[] = [
  ['sleep per night', 'hours'],
  ['distance walked per day', 'kilometers'],
  ['water drunk per day', 'liters'],
  ['time spent outdoors per day', 'hours'],
  ['resting heart rate', 'beats per minute'],
]

/** Who could be chosen: 0 the group at the place, 1 the same kind everywhere, 2 the others at the place, 3 not at random. */
const general = mathTemplate({
  id: 'st.cl-general',
  version: 1,
  title: 'Who do the results describe?',
  level: 1,
  formats: ['mc'],
  space: { k: range(40, 160, 10), i: range(0, GROUPS.length - 1), j: range(0, MEASURES.length - 1), d: range(0, 3) },
  first: { k: 40, i: 11, j: 0, d: 0 },
  build: ({ k, i, j, d = 0 }) => {
    const { them, place, wide, near, holds, animals } = GROUPS[i]!
    const [what, unit] = MEASURES[j]!
    const here = `${them} at ${place}`
    const one = d === 1 ? wide[1] : d === 2 ? near[1] : them
    const measured = `and measured the average ${what}, in ${unit}`
    const chosen = [
      `Researchers chose ${k} ${them} at random from all the ${here} ${measured}.`,
      `Researchers working with ${place} chose ${k} ${one} at random from all ${wide[0]} ${measured}.`,
      `Researchers chose ${k} ${one} at random from all the ${near[0]} ${measured}.`,
      animals
        ? `Researchers chose the ${k} ${them} at ${place} that were easiest to handle ${measured}.`
        : (k / 10 + i) % 2 === 0
          ? `Researchers chose the first ${k} ${them} they met at ${place} ${measured}.`
          : `Researchers asked for volunteers at ${place}, chose the first ${k} ${them} who signed up ${measured}.`,
    ][d]!
    const texts = {
      here: `All the ${here}`,
      wide: `All ${wide[0]}`,
      near: `All the ${near[0]}`,
      sample: `Only the ${k} ${one} ${animals ? 'that' : 'who'} were chosen`,
    }
    const right = (['here', 'wide', 'near', 'sample'] as const)[d]!
    const sampleWhy = 'A random sample can stand for the group it was drawn from.'
    const from = `The sample was drawn from all the ${near[0]}`
    const whys: Record<keyof typeof texts, string> = [
      {
        here: '',
        wide: `The random choice was made only at ${place}. Other places may be different.`,
        near: `Only ${them} could be chosen, so the result says nothing about the others.`,
        sample: sampleWhy,
      },
      {
        here: `The random choice was made from all ${wide[0]}, not only at ${place}. The result reaches further.`,
        wide: '',
        near: `The sample was drawn from all ${wide[0]}, not from the ${near[0]}.`,
        sample: sampleWhy,
      },
      {
        here: `${from}, not from the ${them}${holds ? ' alone' : ''}.`,
        wide: `The random choice was made only from the ${near[0]}. Other places may be different.`,
        near: '',
        sample: sampleWhy,
      },
      {
        here: `They were not chosen at random, so they may differ from the other ${here}.`,
        wide: 'The choice was not random, and it was made in one place only.',
        near: `Only ${them} were chosen, and not at random.`,
        sample: '',
      },
    ][d]!
    const drawnFrom = d === 0 ? `the ${here}` : d === 1 ? `all ${wide[0]}` : `the ${near[0]}`
    return {
      question: `${chosen} What is the largest group to which the result can be applied?`,
      answer: texts[right],
      because:
        d === 3
          ? `They were not chosen at random, so the result describes only the ${k} that were measured.`
          : `The sample was drawn at random from ${drawnFrom}, so it stands for that group and no wider one.`,
      pool: (['wide', 'sample', 'near', 'here'] as const).filter((c) => c !== right).map((c) => ({ value: texts[c], slip: 'st_generalised', why: whys[c] })),
      solution:
        d === 3
          ? [`The ${them} were not chosen at random, so they may differ from the others.`, `The result describes only the ${k} that were measured.`]
          : [`The sample was drawn at random from ${drawnFrom}.`, 'So it stands for that group and no wider one.'],
    }
  },
})

/** Something to try, what it may improve, and who tries it. */
const TRIALS: readonly (readonly [thing: string, measure: string, them: string])[] = [
  ['a new reading app', 'reading scores', 'students'],
  ['a daily stretching plan', 'back pain', 'office workers'],
  ['a low light setting', 'sleep quality', 'adults'],
  ['a vitamin D tablet', 'bone density', 'adults'],
  ['a step-counting watch', 'resting heart rate', 'patients'],
  ['background music', 'typing speed', 'clerks'],
  ['a new running shoe', 'race times', 'runners'],
  ['a cold pack', 'recovery times', 'patients'],
  ['an online quiz tool', 'exam scores', 'students'],
  ['a standing desk', 'back pain', 'clerks'],
  ['a new watering schedule', 'crop yields', 'farmers'],
  ['a noise-blocking headset', 'reading speed', 'office workers'],
  ['a balance exercise', 'walking speed', 'older adults'],
  ['a knee strap', 'jump height', 'basketball players'],
  ['a flash card app', 'vocabulary scores', 'students'],
  ['a breathing exercise', 'blood pressure', 'patients'],
  ['a straw soil cover', 'tomato yields', 'gardeners'],
  ['a sleep mask', 'sleep quality', 'night-shift workers'],
]

/** 0 volunteers, put into the groups at random; 1 a random sample, put into the groups at random; 2 volunteers who choose their group. */
const experiment = mathTemplate({
  id: 'st.cl-experiment',
  version: 1,
  title: 'What an experiment can show',
  level: 2,
  formats: ['mc'],
  space: { n: range(60, 240, 20), i: range(0, TRIALS.length - 1), d: range(0, 2) },
  first: { n: 80, i: 1, d: 0 },
  build: ({ n, i, d = 0 }) => {
    const [thing, measure, them] = TRIALS[i]!
    const effect = `${upper(thing)} caused an improvement in ${measure}`
    const texts = {
      like: `${effect}, on average, for ${them} like those in the study.`,
      all: `${effect}, on average, for all ${them} in the region.`,
      link: `There is a link between ${thing} and ${measure}, but the study does not show a cause.`,
      every: `${effect} for everyone in the study who used it.`,
    }
    const right = (['like', 'all', 'link'] as const)[d]!
    const assigned = 'Assigning people to the groups at random is what lets an experiment show a cause.'
    const averages = 'The result compares averages. Some of the users may not have improved.'
    const whys: Record<keyof typeof texts, string> = [
      { like: '', all: `The ${them} volunteered; they were not a random sample of all ${them} in the region.`, link: assigned, every: averages },
      { like: `The ${them} were a random sample, so the result extends to all ${them} in the region.`, all: '', link: assigned, every: averages },
      {
        like: 'Each one chose whether to use it, so the two groups may differ in other ways.',
        all: 'The groups were not made at random, so no cause is shown. The volunteers are not a random sample either.',
        link: '',
        every: 'The groups were not made at random, and the result compares only averages.',
      },
    ][d]!
    const found = d === 1 ? `chose ${n} ${them} at random from all ${them} in the region` : `found ${n} ${them} in the region who volunteered`
    const split = d === 2 ? 'Each one chose whether to use it: half of them did, and the other half did not.' : 'Half were assigned at random to use it, and the other half were not.'
    return {
      question: `To test ${thing}, researchers ${found}. ${split} After eight weeks, the average improvement in ${measure} was clearly larger for ${d === 2 ? 'those who used it' : 'the first group'}. What is the strongest conclusion the study can support?`,
      answer: texts[right],
      because: [
        'The groups were made at random, so the study shows a cause. The people volunteered, so it holds for people like them.',
        `The groups were made at random, so the study shows a cause. The ${them} were a random sample, so it holds for all ${them} in the region.`,
        'They chose for themselves, so the study shows a link and no cause.',
      ][d]!,
      pool: (['all', 'link', 'every', 'like'] as const)
        .filter((c) => c !== right)
        .map((c) => ({ value: texts[c], slip: d === 2 || c === 'link' ? 'st_cause' : 'st_generalised', why: whys[c] })),
      solution: [
        d === 2
          ? 'No random assignment: the users may differ from the others in many ways, so the study shows a link and no cause.'
          : 'Random assignment: a clear difference can be put down to the treatment.',
        d === 1 ? `A random sample: the conclusion extends to all ${them} in the region.` : 'Volunteers, not a random sample: keep the conclusion to people like them.',
      ],
    }
  },
})

/** What is recorded, who records it, and the two halves of the pattern. */
interface Pattern {
  x: string
  y: string
  them: string
  /** "sleep longer" */
  more: string
  /** "slept longer" */
  did: string
  /** "react faster" */
  then: string
  /** True when a study can ask people to do it. */
  canAssign: boolean
}
const pattern = (x: string, y: string, them: string, more: string, did: string, then: string, canAssign = true): Pattern => ({ x, y, them, more, did, then, canAssign })
const PATTERNS: readonly Pattern[] = [
  pattern('hours of sleep', 'reaction time', 'adults in a city', 'sleep longer', 'slept longer', 'react faster'),
  pattern('time spent outdoors', 'mood rating', 'teenagers in a county', 'spend more time outdoors', 'spent more time outdoors', 'rate their mood higher'),
  pattern('number of books at home', 'reading score', 'fourth graders in a district', 'have more books at home', 'had more books at home', 'score higher in reading', false),
  pattern('daily steps', 'blood pressure', 'members of a health plan', 'walk more', 'walked more', 'have lower blood pressure'),
  pattern('time on homework', 'test average', 'students at a large school', 'spend more time on homework', 'spent more time on homework', 'have higher test averages'),
  pattern('cups of tea per day', 'stress rating', 'workers at a company', 'drink more tea', 'drank more tea', 'report less stress'),
  pattern('minutes of piano practice', 'memory score', 'children at a music school', 'practice more', 'practiced more', 'score higher on the memory test'),
  pattern('number of close friends', 'happiness rating', 'adults in a county', 'have more close friends', 'had more close friends', 'rate themselves happier', false),
  pattern('time spent on a phone', 'hours of sleep', 'teenagers in a district', 'use a phone more', 'used a phone more', 'sleep less'),
  pattern('years of schooling', 'yearly income', 'adults in a state', 'have more schooling', 'had more schooling', 'earn more', false),
  pattern('fish meals per week', 'heart health score', 'members of a clinic', 'eat more fish', 'ate more fish', 'have higher heart health scores'),
  pattern('distance from school', 'number of late arrivals', 'students in a district', 'live farther from school', 'lived farther from school', 'arrive late more often', false),
  pattern('minutes of stretching per day', 'flexibility score', 'adults in a county', 'stretch more', 'stretched more', 'have higher flexibility scores'),
  pattern('glasses of water per day', 'number of headaches', 'workers at a hospital', 'drink more water', 'drank more water', 'have fewer headaches'),
  pattern('time spent reading', 'vocabulary score', 'sixth graders in a city', 'read more', 'read more', 'know more words'),
  pattern('servings of vegetables per day', 'energy rating', 'members of a gym', 'eat more vegetables', 'ate more vegetables', 'rate their energy higher'),
  pattern('minutes of quiet rest per day', 'stress rating', 'students at a college', 'rest more', 'rested more', 'report less stress'),
  pattern('time on a screen before bed', 'time needed to fall asleep', 'teenagers in a state', 'use a screen more before bed', 'used a screen more before bed', 'take longer to fall asleep'),
]

/** 0 a random sample, asked; 1 people who answered an advertisement, asked; 2 a random sample, half of it told at random what to do. */
const observe = mathTemplate({
  id: 'st.cl-observe',
  version: 1,
  title: 'What a survey can show',
  level: 2,
  formats: ['mc'],
  space: { n: range(100, 600, 50), i: range(0, PATTERNS.length - 1), d: range(0, 2) },
  first: { n: 400, i: 3, d: 0 },
  build: ({ n, i, d = 0 }) => {
    const { x, y, them, more, did, then, canAssign } = PATTERNS[i]!
    if (d === 2 && !canAssign) return null
    const group = them.replace(' a ', ' the ')
    const texts = {
      link: `Among ${group}, those who ${more} tend to ${then}, but the study does not show the cause.`,
      cause: `If ${group} ${more}, that will cause them to ${then}, on average.`,
      reversed: `If ${group} ${then}, that will cause them to ${more}, on average.`,
      sample: `The pattern holds for the ${n} in the sample, and nothing can be said about other ${group}.`,
    }
    const right = (['link', 'sample', 'cause'] as const)[d]!
    const random = 'The sample was random, so the pattern can be extended to the group it came from.'
    const noGroups = 'Nobody was assigned to a group, so something else could lie behind both.'
    const neither = 'The study does not show a cause in either direction.'
    const whys: Record<keyof typeof texts, string> = [
      { link: '', cause: noGroups, reversed: neither, sample: random },
      { link: `They answered an advertisement, so they may differ from other ${group}.`, cause: noGroups, reversed: neither, sample: '' },
      {
        link: 'The two halves were made at random, so the clear difference can be put down to what the first half did.',
        cause: '',
        reversed: `The study told people to ${more}. That is what was changed, so that is the cause.`,
        sample: random,
      },
    ][d]!
    const study = [
      `A random sample of ${n} ${them} recorded their ${x} and ${y}. In the sample, those who ${did} tended to ${then}.`,
      `An advertisement asked ${them} to record their ${x} and ${y}, and ${n} of them did. In this sample, those who ${did} tended to ${then}.`,
      `A random sample of ${n} ${them} took part in a study of ${x} and ${y}. Half of them were assigned at random to ${more}. After two months, that half clearly tended to ${then} than the other half.`,
    ][d]!
    return {
      question: `${study} Which conclusion is best supported?`,
      answer: texts[right],
      because: [
        'The sample was random, so the pattern holds for the group. Nobody was assigned to anything, so it is a link, not a proven cause.',
        'They answered an advertisement, so the sample may not be like the others.',
        'The two halves were made at random, so the difference shows a cause. The sample was random, so it holds for the group.',
      ][d]!,
      pool: (['cause', 'reversed', 'sample', 'link'] as const)
        .filter((c) => c !== right)
        .map((c) => ({ value: texts[c], slip: c === 'sample' || (d === 1 && c === 'link') ? 'st_generalised' : 'st_cause', why: whys[c] })),
      solution: [
        d === 1 ? 'Not a random sample: the pattern may not extend to anyone else.' : 'Random sample: the pattern extends to the group.',
        d === 2 ? 'Random assignment: the clear difference shows a cause.' : 'No random assignment: it is a link, not a proven cause.',
      ],
    }
  },
})

/** Four ways a study can be made (`s` a random sample or not, `a` random groups or not); `v` and `w` say it in other words. */
const design = mathTemplate({
  id: 'st.cl-design',
  version: 1,
  title: 'Match the conclusion to the design',
  level: 3,
  formats: ['mc'],
  space: { s: [1, 0], a: [1, 0], n: range(80, 240, 20), i: range(0, TRIALS.length - 1), v: range(0, 2), w: range(0, 2) },
  first: { s: 1, a: 0, n: 160, i: 2, v: 0, w: 0 },
  build: ({ s, a, n, i, v = 0, w = 0 }) => {
    const [thing, measure, them] = TRIALS[i]!
    const says = (all: boolean, cause: boolean) =>
      `${cause ? 'A cause' : 'A link, but not a cause'}, for ${all ? `all ${them} in the region` : `${them} like those in the study`}`
    const [sample, notRandom] = [
      [`They were chosen at random from all ${them} in the region.`, 'They answered an advertisement'],
      [`Their names were drawn at random from a list of all ${them} in the region.`, 'They were the first to sign up'],
      [`A computer picked them at random from all ${them} in the region.`, 'The researchers already knew them'],
    ][v]!
    const [assigned, decided] = [
      ['Each was assigned at random to use it or not.', 'Each one had already decided whether to use it.'],
      ['For each of them, the toss of a coin decided whether they would use it.', 'Those who wanted to use it did so, and the rest did not.'],
      ['A computer split them at random into users and non-users.', 'Each of them chose whether to use it.'],
    ][w]!
    const all = s === 1
    const cause = a === 1
    return {
      question: `A study of ${thing} and ${measure} used ${n} ${them}. ${all ? sample : `${notRandom}.`} ${cause ? assigned : decided} On average, ${measure} improved clearly more for the users. What is the strongest conclusion the study can support?`,
      answer: says(all, cause),
      because: `${all ? 'They were a random sample, so the result reaches the whole region.' : 'They were not a random sample, so the result is only for people like them.'} ${
        cause ? 'The groups were made at random, so the difference shows a cause.' : 'They chose for themselves, so it is only a link.'
      }`,
      pool: [
        {
          value: says(!all, cause),
          slip: 'st_generalised',
          why: all ? `They were a random sample, so the result extends to all ${them} in the region.` : `${notRandom}, so they may differ from the rest of the region.`,
        },
        {
          value: says(all, !cause),
          slip: 'st_cause',
          why: cause ? 'The groups were made at random, so the difference can be put down to the treatment.' : 'They chose for themselves, so the two groups may differ in other ways.',
        },
        { value: says(!all, !cause), slip: 'st_cause', why: 'Check two things: how the people were chosen, and how the groups were made.' },
      ],
      solution: [all ? 'Random sample: extend to the region.' : 'Not a random sample: do not extend.', cause ? 'Random assignment: a cause.' : 'No random assignment: only a link.'],
    }
  },
})

export default defineSatItems({ skill: 'psda.claims', templates: [general, experiment, observe, design].map(finish) })
