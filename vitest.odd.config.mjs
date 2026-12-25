// Opt-in: does anything a student can do break a page? Two sweeps on the real screens, with the settings of the app's own tests:
//   src/pages/flows/oddInput.sweep.tsx   about 110 odd inputs, and answers key by key, into every box of every problem type
//   src/App.randomTaps.sweep.tsx         random taps, typing, keys and waiting, on every problem type and on the whole app
// `ODD=fa.gcf npm run test:odd` for one type or module (or run: app-37), `ODD_PART=1/8` for a part, `ODD_ROUND=2` for other
// taps, `npm run test:odd -- randomTaps` for one of the two. By hand on GitHub:
//   gh workflow run ci --ref <branch> -f odd_input=true [-f odd_round=2]
import base from './vite.config.ts'

export default async (env) => {
  const app = typeof base === 'function' ? await base(env) : base
  return { ...app, test: { ...app.test, include: ['src/pages/flows/oddInput.sweep.tsx', 'src/App.randomTaps.sweep.tsx'] } }
}
