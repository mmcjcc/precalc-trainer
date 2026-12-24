import { testSatFrames, testSatItems } from '../../testkit'
import reviews from './review/rw.form.frames.json'
import { FORM_FRAMES } from './rw.form.frames'
import def from './rw.form.items'

testSatItems(def, { distinct: { 'rw.form.parallel': 2 } })
// Red until readers have passed every sentence.
testSatFrames(def.skill, FORM_FRAMES, reviews)
