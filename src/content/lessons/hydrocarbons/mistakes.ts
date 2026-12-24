import type { LessonMistake } from '@/content/parts/types'

/** The Name Mangler's family. */
const species = 'naming'

/**
 * In this order they join the species, so only ever add to the end. A student reads these texts while later parts are still
 * open: each names all the choices of a part or none of them.
 */
export const MISTAKES: Record<string, LessonMistake> = {
  hc_family_formula: { title: 'Each kind of bond has its own hydrogen count', lesson: 'When two carbons share one more bond, each of them has one place less for hydrogen. A double bond costs the chain two hydrogens, and a triple bond costs it four.', example: 'n carbons with one triple bond: 2n ✗ → 2n − 2', species, card: 'hc-hydrogen' },
  hc_stem_off_by_one: { title: 'Every stem is a number of carbons', lesson: 'The stems have a fixed order. The first four have to be learned by heart. From pent- on they are number words that you know from shapes such as the pentagon and the octagon.', example: 'nine carbons: oct- ✗ → non-', species, card: 'hc-stem' },
  hc_ending_wrong: { title: 'The ending tells the kind of bond', lesson: 'Look between the carbons before you choose the ending: -ane when every bond is single, -ene when one is double, -yne when one is triple.', example: 'one triple bond in the chain: -ene ✗ → -yne', species, card: 'hc-stem' },
  hc_numbered_from_far_end: { title: 'Count from the nearer end', lesson: 'A chain can be read from either side. Its carbons are numbered from the side that gives the double or triple bond the smaller number.', example: 'nine carbons, a double bond near one end: 6-nonene ✗ → 3-nonene', species, card: 'hc-number' },
  hc_alcohol_acid: { title: 'What else is on the carbon with the OH?', lesson: 'An OH group on its own makes an alcohol. When the carbon that holds the OH also has a C=O, the two together make a carboxylic acid.', example: 'COOH read as nothing but OH ✗ → a C=O and an OH on one carbon', species, card: 'hc-groups' },
  hc_aldehyde_ketone: { title: 'End of the chain or inside it?', lesson: 'An aldehyde and a ketone both have a C=O. In an aldehyde its carbon is at the end and holds a hydrogen. In a ketone it has a carbon on each side.', example: 'the C=O is found, its neighbors are not looked at ✗ → look on both sides of that carbon', species, card: 'hc-groups' },
  hc_ether_ester: { title: 'One oxygen or two?', lesson: 'An ether and an ester both have an oxygen between two carbons. In an ester one of those carbons also has a C=O, so an ester has two oxygens.', example: 'an oxygen between two carbons, and no more questions ✗ → also look for a C=O beside it', species, card: 'hc-groups' },
  hc_second_carbon_number: { title: 'A bond is named by its first carbon', lesson: 'A double or triple bond joins two carbons that are next to each other. The name takes the smaller of their two numbers.', example: 'between the third and the fourth of nine carbons: 4-nonene ✗ → 3-nonene', species, card: 'hc-number' },
  hc_neighbors_forgotten: { title: 'Carbons hold on to each other, too', lesson: 'A carbon makes four bonds in all. In a chain it needs some of them for the carbons beside it, and only the rest can hold hydrogen.', example: 'n carbons in a chain: 4n hydrogens ✗ → fewer, because the carbons are joined', species, card: 'hc-hydrogen' },
  hc_acid_ester: { title: 'What is on the second oxygen?', lesson: 'A carboxylic acid and an ester both have a C=O with a second oxygen on the same carbon. In the acid a hydrogen follows that oxygen, and in the ester another carbon does.', example: 'COO is found, and the end is not read ✗ → look at what comes after the second oxygen', species, card: 'hc-groups' },
  hc_second_oxygen_missed: { title: 'Count the oxygens on that carbon', lesson: 'A C=O is only half of the answer. A second oxygen on the same carbon changes the family, so look for it before you decide.', example: 'COO read as CO ✗ → a C=O and one more oxygen', species, card: 'hc-groups' },
  hc_carbonyl_misread: { title: 'Where a C=O hides', lesson: 'A condensed formula does not draw the double bond. CO inside a chain, CHO at its end and COO all hold a C=O. A carbon that already has four single bonds cannot have one.', example: 'CO inside a chain read as C–O–C ✗ → a carbon that holds its oxygen with two bonds', species, card: 'hc-groups' },
  hc_alcohol_ether: { title: 'Both sides of the oxygen', lesson: 'An alcohol and an ether both have an oxygen with single bonds only. In an alcohol a hydrogen is on one side of it, and in an ether there is a carbon on both.', example: 'an oxygen is found, one side is read ✗ → read both sides', species, card: 'hc-groups' },
}
