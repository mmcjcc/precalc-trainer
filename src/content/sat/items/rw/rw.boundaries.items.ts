/** Boundaries: where one part of a sentence ends and what mark stands there. The sentences are in rw.boundaries.frames.ts. */
import { defineSatItems } from '../../define'
import type { SatLevel } from '../../types'
import { languageTemplate } from './language'
import { BOUNDARY_FRAMES as frames } from './rw.boundaries.frames'

const template = (id: string, title: string, levels: SatLevel[], version = 1) => languageTemplate({ id: `rw.boundaries.${id}`, version, title, levels, frames })

export default defineSatItems({
  skill: 'rw.boundaries',
  templates: [
    template('join', 'Between two sentences', [1, 2], 2),
    template('inside', 'Commas around a name or a description', [1, 2], 2),
    template('depend', 'A part that cannot stand alone', [1, 2, 3]),
    template('tail', 'An added -ing part', [1, 2, 3]),
    template('colon', 'A colon before a list or an explanation', [2, 3]),
    template('pair', 'Closing extra information', [2, 3]),
    template('list', 'A list whose items hold commas', [1, 2, 3]),
    template('none', 'Where no mark belongs', [2, 3]),
    template('link', 'Which sentence owns "however"', [2, 3]),
    template('end', 'Period or question mark', [2, 3]),
  ],
})
