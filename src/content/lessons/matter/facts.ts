/**
 * The samples, changes and properties of chapter 2. The `why` lines never use a class or a change by name: they stand under a
 * finished part, and naming one alone there would tell something about the parts that are still open.
 */

export type MatterClass = 'element' | 'compound' | 'homogeneous' | 'heterogeneous'

export interface Sample {
  name: string
  class: MatterClass
  /** What it is made of, as one full sentence. */
  why: string
}

const rows = (cls: MatterClass, ...list: [name: string, why: string][]): Sample[] => list.map(([name, why]) => ({ name, class: cls, why }))

export const SAMPLES: readonly Sample[] = [
  ...rows(
    'element',
    ['copper wire', 'Copper wire holds copper atoms and nothing else.'],
    ['helium', 'Helium holds only helium atoms.'],
    ['sulfur', 'Sulfur holds only sulfur atoms.'],
    ['liquid mercury', 'Mercury is a liquid metal that holds only mercury atoms.'],
    ['a bar of pure iron', 'The bar holds iron atoms and nothing else.'],
    ['oxygen gas', 'Oxygen gas holds only oxygen atoms, joined in pairs.'],
  ),
  ...rows(
    'compound',
    ['distilled water', 'In water, hydrogen and oxygen are always joined two to one, and every particle is the same.'],
    ['table salt', 'In table salt, sodium and chlorine are always joined one to one.'],
    ['table sugar', 'In table sugar, carbon, hydrogen and oxygen are joined into one kind of molecule.'],
    ['carbon dioxide', 'In carbon dioxide, carbon and oxygen are always joined one to two, and every particle is the same.'],
    ['ammonia gas', 'In ammonia, nitrogen and hydrogen are always joined one to three, and every particle is the same.'],
    ['baking soda', 'In baking soda, sodium, hydrogen, carbon and oxygen are always joined in the same ratio.'],
  ),
  ...rows(
    'homogeneous',
    ['clean, dry air', 'Air is nitrogen, oxygen and other gases side by side, spread so evenly that no parts can be seen.'],
    ['brass', 'Brass is copper and zinc melted together, spread so evenly that no parts can be seen.'],
    ['sea water that was filtered clear', 'Clear sea water is water with salts dissolved in it, spread so evenly that no parts can be seen.'],
    ['white vinegar', 'White vinegar is acetic acid dissolved in water, spread so evenly that no parts can be seen.'],
    ['gasoline', 'Gasoline is many different liquids blended so evenly that no parts can be seen.'],
    ['sugar water', 'Sugar water is sugar dissolved in water, spread so evenly that no parts can be seen.'],
  ),
  ...rows(
    'heterogeneous',
    ['granite', 'Granite shows grains of several minerals with different colors.'],
    ['sand in water', 'The sand grains can be seen in the water, and they settle to the bottom.'],
    ['oil and vinegar dressing', 'The oil and the vinegar in the dressing show up as separate layers or drops.'],
    ['garden soil', 'Soil shows bits of rock, clay and plants side by side.'],
    ['concrete', 'Concrete shows sand and gravel held together by cement.'],
    ['cereal in milk', 'The pieces of cereal can be seen floating in the milk.'],
  ),
]

export type Method = 'filtration' | 'evaporation' | 'distillation' | 'magnet' | 'chromatography'

export interface Separation {
  /** As it is listed with the other samples: "iron filings stirred into sand". */
  name: string
  /** What is wanted, as a question. */
  ask: string
  method: Method
  /** Methods that would do the job too, so they are never offered beside the right one. */
  alsoWorks: readonly Method[]
  /** Something is dissolved, so that pouring it through a filter does nothing. */
  dissolved?: true
  why: string
}

/** Every separation has one method that a class would pick, and the reason it works. */
export const SEPARATIONS: readonly Separation[] = [
  { name: 'sand stirred into water', ask: 'You want to keep both the sand and the water. Which method separates them?', method: 'filtration', alsoWorks: ['distillation'], why: 'The grains are too large for the holes of the filter paper, and the water runs through.' },
  { name: 'chalk dust stirred into water', ask: 'You want to keep both the chalk and the water. Which method separates them?', method: 'filtration', alsoWorks: ['distillation'], why: 'Chalk does not dissolve. The filter paper holds its bits back, and the water runs through.' },
  { name: 'table salt dissolved in water', ask: 'You want only the salt, and the water may be lost. Which method separates them?', method: 'evaporation', alsoWorks: ['distillation'], dissolved: true, why: 'The water leaves as vapor, and the salt stays behind in the dish.' },
  { name: 'sugar dissolved in water', ask: 'You want only the sugar, and the water may be lost. Which method separates them?', method: 'evaporation', alsoWorks: ['distillation'], dissolved: true, why: 'The water slowly leaves as vapor, and the sugar stays behind as crystals.' },
  { name: 'ethanol dissolved in water', ask: 'You want to collect the ethanol as a liquid. Which method separates them?', method: 'distillation', alsoWorks: [], dissolved: true, why: 'Ethanol boils at a lower temperature than water. Its vapor comes off first and is cooled back to a liquid.' },
  { name: 'salt water from the sea', ask: 'You want to collect pure drinking water. Which method separates it from the salt?', method: 'distillation', alsoWorks: [], dissolved: true, why: 'The water boils off, and its vapor is cooled back to a liquid in another container. The salt stays behind.' },
  { name: 'iron filings stirred into sand', ask: 'You want the dry iron and the dry sand apart. Which method separates them?', method: 'magnet', alsoWorks: [], why: 'Iron is pulled out by a magnet, and sand is not.' },
  { name: 'steel pins spilled into sawdust', ask: 'You want the dry pins and the dry sawdust apart. Which method separates them?', method: 'magnet', alsoWorks: [], why: 'Steel is pulled out by a magnet, and sawdust is not.' },
  { name: 'the dyes in black ink', ask: 'You want to see the single dyes next to each other. Which method separates them?', method: 'chromatography', alsoWorks: [], dissolved: true, why: 'Each dye travels a different distance up the wet paper, so the colors spread out.' },
  { name: 'the food colors washed off a green candy shell into water', ask: 'You want to see the single colors next to each other. Which method separates them?', method: 'chromatography', alsoWorks: [], dissolved: true, why: 'Each color travels a different distance up the wet paper, so the colors spread out.' },
]

export interface Change {
  /** A full clause that can stand in a list: "sugar dissolves in hot tea". */
  text: string
  kind: 'physical' | 'chemical'
  /** One of the changes students often sort wrong. */
  missed?: true
  /** What the substance does when it only dissolves, melts or turns into a gas, as the start of a sentence. */
  state?: 'Dissolving' | 'Boiling' | 'Melting' | 'Turning into a gas'
  why: string
}

export const CHANGES: readonly Change[] = [
  { text: 'sugar dissolves in hot tea', kind: 'physical', missed: true, state: 'Dissolving', why: 'The sugar is still sugar. Let the tea dry up, and it is back.' },
  { text: 'table salt dissolves in water', kind: 'physical', missed: true, state: 'Dissolving', why: 'The salt is still salt. Let the water dry up, and it is back.' },
  { text: 'water boils in a kettle', kind: 'physical', missed: true, state: 'Boiling', why: 'Steam is still water, only as a gas.' },
  { text: 'butter melts in a pan', kind: 'physical', state: 'Melting', why: 'The butter is still butter, only as a liquid.' },
  { text: 'an ice cube melts in your hand', kind: 'physical', state: 'Melting', why: 'Ice and liquid water are the same substance.' },
  { text: 'dry ice turns into a gas', kind: 'physical', state: 'Turning into a gas', why: 'Dry ice is solid carbon dioxide, and the gas is carbon dioxide too.' },
  { text: 'a log is cut into boards', kind: 'physical', missed: true, why: 'The boards are the same wood in another shape.' },
  { text: 'a glass bottle shatters', kind: 'physical', why: 'The pieces are the same glass in another shape.' },
  { text: 'gold is hammered into a thin sheet', kind: 'physical', why: 'The sheet is the same gold in another shape.' },
  { text: 'an iron gate rusts', kind: 'chemical', missed: true, why: 'Iron joins with oxygen from the air and becomes rust, which is not iron any more.' },
  { text: 'a silver spoon tarnishes', kind: 'chemical', missed: true, why: 'Silver joins with sulfur from the air, and the dark layer is not silver any more.' },
  { text: 'an egg is fried', kind: 'chemical', missed: true, why: 'The heat turns the proteins of the egg into something else, and cooling does not bring the raw egg back.' },
  { text: 'milk turns sour', kind: 'chemical', why: 'Bacteria turn the sugar in the milk into an acid.' },
  { text: 'a sheet of paper burns', kind: 'chemical', why: 'The paper joins with oxygen and leaves ash, water vapor and carbon dioxide.' },
  { text: 'an apple slice turns brown', kind: 'chemical', why: 'Something in the apple joins with oxygen and forms a brown substance that was not there before.' },
  { text: 'zinc fizzes in an acid until it is gone', kind: 'chemical', why: 'The bubbles are hydrogen, a gas that was not there before, and the zinc is no longer a metal.' },
  { text: 'an antacid tablet fizzes in water', kind: 'chemical', why: 'The bubbles are carbon dioxide, which forms while the tablet reacts.' },
  { text: 'leaves rot on a compost heap', kind: 'chemical', why: 'Living things break the leaves down into other substances.' },
]

export type PropertyKind = 'extensive' | 'intensive' | 'chemical'

export interface Property {
  /** "the density of copper". */
  text: string
  kind: PropertyKind
  why: string
}

/** Every kind has some that begin with "how" and some that begin with "the", so that the wording tells nothing. */
export const PROPERTIES: readonly Property[] = [
  { text: 'the mass of a gold ring', kind: 'extensive', why: 'Half of the ring has half of the mass, so it depends on how much there is.' },
  { text: 'how much space the milk in a glass takes up', kind: 'extensive', why: 'Half of the milk takes up half of the space, so it depends on how much there is.' },
  { text: 'the length of a copper wire', kind: 'extensive', why: 'Half of the wire is half as long, so it depends on how much there is.' },
  { text: 'how much a brick weighs', kind: 'extensive', why: 'Half of the brick weighs half as much, so it depends on how much there is.' },
  { text: 'the energy it takes to melt a block of ice', kind: 'extensive', why: 'Half of the block takes half of the energy, so it depends on how much there is.' },
  { text: 'the density of a copper pipe', kind: 'intensive', why: 'Half of the pipe has the same density, and measuring it leaves copper as copper.' },
  { text: 'the color of a lump of sulfur', kind: 'intensive', why: 'Half of the lump is the same color, and looking at it leaves sulfur as sulfur.' },
  { text: 'the melting point of lead', kind: 'intensive', why: 'A crumb of lead melts at the same temperature as a whole bar, and melted lead is still lead.' },
  { text: 'the boiling point of ethanol', kind: 'intensive', why: 'A drop of ethanol boils at the same temperature as a liter, and its vapor is still ethanol.' },
  { text: 'how hard a diamond is', kind: 'intensive', why: 'A splinter of the diamond is just as hard, and a scratch test leaves it a diamond.' },
  { text: 'how easily gasoline burns', kind: 'chemical', why: 'You only see it when the gasoline turns into other substances.' },
  { text: 'the tendency of iron to rust', kind: 'chemical', why: 'You only see it when the iron turns into rust, another substance.' },
  { text: 'how strongly magnesium reacts with an acid', kind: 'chemical', why: 'You only see it when the magnesium turns into another substance.' },
  { text: 'the ability of silver to tarnish', kind: 'chemical', why: 'You only see it when the silver turns into another substance.' },
  { text: 'how easily milk turns sour', kind: 'chemical', why: 'You only see it when something in the milk turns into another substance.' },
]
