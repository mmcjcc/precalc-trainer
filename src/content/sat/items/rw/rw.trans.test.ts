import { testSatFrames, testSatItems } from '../../testkit'
import reviews from './review/rw.trans.frames.json'
import { TRANSITION_FRAMES } from './rw.trans.frames'
import def from './rw.trans.items'

testSatItems(def)
// Red until readers have passed every sentence.
testSatFrames(def.skill, TRANSITION_FRAMES, reviews)
