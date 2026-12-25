// Opt-in: odd input into every box of every problem type, on the real screens. `ODD=fa.gcf npm run test:odd` for one type
// or module, `ODD_PART=1/8` for a part of them. By hand on GitHub: `gh workflow run ci --ref <branch> -f odd_input=true`.
import base from './vite.config.ts'

export default async (env) => {
  const app = typeof base === 'function' ? await base(env) : base
  return { ...app, test: { ...app.test, include: ['src/pages/flows/oddInput.sweep.tsx'] } }
}
