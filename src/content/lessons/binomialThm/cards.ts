import type { RuleCard } from '@/content/types'

/** Letters only: a number on a card could be some problem's answer. */
export const CARDS: RuleCard[] = [
  { id: 'bn-row', title: 'Pascal’s triangle', body: 'Every row starts and ends with one, and each number inside is the sum of the two neighbors above it. The row for the nth power has n + 1 numbers, and its second number is n.', example: '… p, q … above gives p + q below' },
  { id: 'bn-theorem', title: 'The binomial theorem', body: 'Each term is a number from the row, times a power of the first part, times a power of the second part. The power of the first part goes down from n to zero, and the power of the second part goes up from zero to n. Raise each part as a whole, with its number and its minus sign.', example: '(p + q)ⁿ: each term is nCr · pⁿ⁻ʳ · qʳ' },
  { id: 'bn-term', title: 'One term by itself', body: 'In every term the two powers add up to n. The first term has power zero on the second part, so the power r on the second part is one less than the number of the term.', example: 'term number r + 1 is nCr · pⁿ⁻ʳ · qʳ' },
  { id: 'bn-choose', title: 'The number nCr', body: 'It is the number in Pascal’s triangle at place r of row n, counted from zero. The order does not matter, so the r! ways to arrange the same choice are divided out.', example: 'nCr = n!/(r!(n − r)!)' },
]
