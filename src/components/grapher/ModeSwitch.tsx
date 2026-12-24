import { useGraphStore } from './graphStore'

/** RADIAN or DEGREE, as on the calculator she uses in class. */
export function ModeSwitch() {
  const mode = useGraphStore((s) => s.mode)
  const setMode = useGraphStore((s) => s.setMode)
  const button = (value: 'rad' | 'deg', label: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      className={`min-h-11 rounded-lg px-2.5 text-xs font-bold tracking-wide ${mode === value ? 'bg-navy text-white' : 'bg-navy-50 text-navy hover:bg-navy-100'}`}
    >
      {label}
    </button>
  )
  return (
    <div role="group" aria-label="Angle mode" className="flex gap-1">
      {button('rad', 'RADIAN')}
      {button('deg', 'DEGREE')}
    </div>
  )
}
