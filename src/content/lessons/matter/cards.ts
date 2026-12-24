import type { RuleCard } from '@/content/types'

/** Every line names all the choices of a part or none of them, so a card never points at one. */
export const CARDS: RuleCard[] = [
  {
    id: 'mt-matter',
    title: 'Sorting matter',
    body: 'A pure substance has one kind of particle all through. It is an element when there is one kind of atom in it, so that a single symbol names it, and a compound when several elements are joined in a fixed ratio. A mixture has two or more substances side by side: a homogeneous mixture when no parts can be seen, and a heterogeneous mixture when they can.',
    example: 'a pure substance is an element or a compound; a mixture is homogeneous or heterogeneous',
  },
  {
    id: 'mt-separate',
    title: 'Using a difference',
    body: 'Substances that are only stirred together keep their own properties, and a difference between them pulls them apart. Filtration holds back solid bits that did not dissolve. Evaporation lets the liquid go and leaves the dissolved solid. Distillation boils one part off, cools the vapor and collects the liquid. A magnet picks out iron and steel. Chromatography lets dissolved substances travel different distances up wet paper.',
    example: 'ask first what you want to keep: the solid, the liquid or both',
  },
  {
    id: 'mt-change',
    title: 'Physical or chemical change',
    body: 'Ask whether the substance afterwards is still the same substance. If it is, the change is physical, however different it looks. If a new substance has formed, the change is chemical. A new color, a gas, heat or a new solid are clues for that, but they are not proof.',
    example: 'same substance, new shape or state: physical; new substance: chemical',
  },
  {
    id: 'mt-property',
    title: 'Kinds of properties',
    body: 'A physical property can be seen or measured while the substance stays what it is. An extensive physical property depends on how much of the substance there is, and an intensive physical property does not. A chemical property tells how a substance turns into another one, so it only shows during a reaction.',
    example: 'half the sample: an extensive one is halved, an intensive one stays the same',
  },
]
