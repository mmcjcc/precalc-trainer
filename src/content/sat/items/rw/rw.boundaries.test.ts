import { testSatFrames, testSatItems } from '../../testkit'
import reviews from './review/rw.boundaries.frames.json'
import { BOUNDARY_FRAMES } from './rw.boundaries.frames'
import def from './rw.boundaries.items'

testSatItems(def, { distinct: { 'rw.boundaries.end': 2 } })
// Red until readers have passed every sentence.
testSatFrames(def.skill, BOUNDARY_FRAMES, reviews)
