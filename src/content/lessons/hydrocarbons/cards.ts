import type { RuleCard } from '@/content/types'

/** Every card names all the choices of a part or none of them, so a card never points at one. */
export const CARDS: RuleCard[] = [
  {
    id: 'hc-stem',
    title: 'Stem and ending',
    body: 'The stem counts the carbons. From one carbon to ten the stems are, in order: meth-, eth-, prop-, but-, pent-, hex-, hept-, oct-, non-, dec-. The ending tells you about the bonds between the carbons. An alkane ends in -ane and has only single bonds. An alkene ends in -ene and has one double bond. An alkyne ends in -yne and has one triple bond.',
    example: '3-nonene: non- for nine carbons, -ene for a double bond',
  },
  {
    id: 'hc-hydrogen',
    title: 'Counting the hydrogens',
    body: 'Every carbon makes four bonds, and the ones it does not need for its neighbors hold hydrogen. In a chain with only single bonds each carbon holds two hydrogens, and the two ends hold one more each. That makes 2n + 2 for n carbons. A double bond costs two of them, and a triple bond costs four.',
    example: 'n carbons: 2n + 2 with single bonds only, 2n with one double bond, 2n − 2 with one triple bond',
  },
  {
    id: 'hc-number',
    title: 'Where the bond goes',
    body: 'Number the carbons from the end that is nearer to the double or triple bond. The bond sits between two carbons, and the name takes the smaller of their two numbers. If the bond is in the middle, both ends give the same number. A chain with only two or three carbons has just one place for it, so its name needs no number, and neither does a chain with only single bonds.',
    example: 'nine carbons, a double bond after the third one from the nearer end: 3-nonene',
  },
  {
    id: 'hc-groups',
    title: 'Which atoms name the family',
    body: 'Look for the atoms that are not C or H, and at their neighbors. No C=O: an alcohol has OH on a carbon, and an ether has O between two carbons. With a C=O: an aldehyde has a hydrogen on that carbon (CHO), and a ketone has a carbon on each side of it (CO). With a C=O and a second oxygen on the same carbon: a carboxylic acid ends in COOH, and an ester goes on with another carbon after COO. No oxygen: an amine has N, and a halogen compound has F, Cl, Br or I.',
    example: 'CH₃CH₂CH₂CH₂CH₂OH: an alcohol; CH₃CH₂CH₂CH₂CH₂CHO: an aldehyde',
  },
]
