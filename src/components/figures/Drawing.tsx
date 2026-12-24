/**
 * Draws a laid-out figure (engine/plot) as SVG in the app's colours. It decides nothing about position: what the layout
 * checked is what appears. The picture is one image to a screen reader, named by the spec's own words.
 */
import type { Drawing as DrawingData, Ink, Shape } from '@/engine/plot'

const STROKE: Record<Ink, string> = {
  navy: 'var(--color-navy)',
  coral: 'var(--color-coral)',
  // The palette's gold is a background colour; lines and edges use the gold made for text.
  gold: 'var(--color-gold-text)',
  teal: '#0f766e',
  gray: '#6b7280',
  ink: 'var(--color-ink)',
  axis: 'color-mix(in srgb, var(--color-ink) 72%, white)',
  grid: '#d8dce8',
  white: '#ffffff',
}
const FILL: Record<Ink, string> = { ...STROKE, gold: 'var(--color-gold)' }
/** Coral is too light for words on white; its darker shade is the app's own for text. */
const TEXT: Record<Ink, string> = { ...STROKE, coral: 'var(--color-coral-700)' }

const n = (v: number) => Math.round(v * 100) / 100
const path = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')

export function Drawing({ drawing, ariaLabel, small = false }: { drawing: DrawingData; ariaLabel: string; small?: boolean }) {
  const { width, height, shapes, labels } = drawing
  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${width} ${height}`}
      className={`mx-auto block h-auto w-full rounded-xl bg-white ${small ? 'max-w-[240px]' : 'max-w-[460px]'}`}
    >
      {shapes.map((s, i) => (
        <OneShape key={i} s={s} />
      ))}
      {labels.map((l, i) => (
        <g key={`t${i}`}>
          {l.leader && <line data-figure="leader" x1={n(l.leader[0][0])} y1={n(l.leader[0][1])} x2={n(l.leader[1][0])} y2={n(l.leader[1][1])} stroke={TEXT[l.ink]} strokeWidth={1} strokeOpacity={0.7} />}
          {l.patch && <rect x={n(l.box.l + 1)} y={n(l.box.t)} width={n(l.box.r - l.box.l - 2)} height={n(l.box.b - l.box.t)} rx={2} fill="#ffffff" fillOpacity={0.9} />}
          <text
            data-figure={l.role}
            x={n(l.x)}
            y={n(l.y)}
            dy="0.35em"
            textAnchor={l.align ?? 'middle'}
            fontSize={l.size}
            fontWeight={l.bold ? 600 : 400}
            fill={TEXT[l.ink]}
            // A white edge keeps a letter readable where it crosses the grid or an axis.
            stroke="#ffffff"
            strokeWidth={3}
            strokeLinejoin="round"
            paintOrder="stroke"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {l.text}
          </text>
        </g>
      ))}
    </svg>
  )
}

function OneShape({ s }: { s: Shape }) {
  const paint = {
    'data-figure': s.role,
    fill: s.fill ? FILL[s.fill] : 'none',
    ...(s.stroke ? { stroke: STROKE[s.stroke], strokeWidth: s.width ?? 1 } : {}),
    ...(s.dashed ? { strokeDasharray: '6 4' } : {}),
    ...(s.opacity !== undefined ? (s.fill ? { fillOpacity: s.opacity } : { strokeOpacity: s.opacity }) : {}),
  }
  switch (s.shape) {
    case 'line':
      return <line x1={n(s.from[0])} y1={n(s.from[1])} x2={n(s.to[0])} y2={n(s.to[1])} strokeLinecap={s.dashed || s.role === 'grid' ? 'butt' : 'round'} {...paint} />
    case 'poly':
      return s.closed ? <polygon points={path(s.points)} {...paint} /> : <polyline points={path(s.points)} strokeLinejoin="round" strokeLinecap={s.dashed ? 'butt' : 'round'} {...paint} />
    case 'circle':
      return <circle cx={n(s.at[0])} cy={n(s.at[1])} r={n(s.r)} {...paint} />
    case 'rect':
      return <rect x={n(s.box.l)} y={n(s.box.t)} width={n(s.box.r - s.box.l)} height={n(s.box.b - s.box.t)} {...paint} />
  }
}
