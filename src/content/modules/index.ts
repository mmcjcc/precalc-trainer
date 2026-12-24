/**
 * Every module and every lesson at once: what the tests load (vite.config.ts puts this file in the place of
 * content/boot.ts). The app loads one pack when it is needed (content/packs.ts). A new module of this folder goes into
 * its pack; a new lesson (content/lessons) needs nothing here.
 */
import './packs/math'
import './packs/chemistry'
import './packs/geometry'
import './packs/readingWriting'
import '../lessons'
