/**
 * What the app knows of its content before the first screen: the generated catalog, and no module. The tests get
 * modules/index.ts in its place (testing/twins.ts), so they find everything registered as soon as they
 * import '@/content'. A test of the real start mocks it back: see content/boot.test.ts.
 */
import './catalog'
