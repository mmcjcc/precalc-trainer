import type { ReactNode } from 'react'
import { Katex } from '@/components/Katex'

/** One small drawing: lines in the text's own colour, so every theme reads. */
function Draw({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 120 84" role="img" aria-label={label} className="h-24 w-full max-w-36 text-navy" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
      {children}
    </svg>
  )
}

/** A letter on a drawing. */
function L({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={13} fontStyle={/^[a-z]$/.test(children) ? 'italic' : undefined} fill="currentColor" stroke="none">
      {children}
    </text>
  )
}

const HIDDEN = { strokeDasharray: '3 3', strokeWidth: 1.2 }

const FLAT: { name: string; tex: string[]; draw: ReactNode }[] = [
  {
    name: 'Circle',
    tex: ['A = \\pi r^2', 'C = 2\\pi r'],
    draw: (
      <Draw label="A circle with its radius r">
        <circle cx={60} cy={42} r={32} />
        <path d="M60 42H92" />
        <circle cx={60} cy={42} r={1.6} fill="currentColor" />
        <L x={76} y={37}>r</L>
      </Draw>
    ),
  },
  {
    name: 'Rectangle',
    tex: ['A = \\ell w'],
    draw: (
      <Draw label="A rectangle, length ℓ and width w">
        <rect x={18} y={18} width={76} height={42} />
        <L x={56} y={76}>ℓ</L>
        <L x={106} y={43}>w</L>
      </Draw>
    ),
  },
  {
    name: 'Triangle',
    tex: ['A = \\tfrac{1}{2}bh'],
    draw: (
      <Draw label="A triangle, base b and height h at a right angle to it">
        <path d="M14 64H104L70 12Z" />
        <path d="M70 12V64" {...HIDDEN} />
        <path d="M70 57H77V64" strokeWidth={1.2} />
        <L x={59} y={79}>b</L>
        <L x={61} y={45}>h</L>
      </Draw>
    ),
  },
  {
    name: 'Right triangle',
    tex: ['a^2 + b^2 = c^2'],
    draw: (
      <Draw label="A right triangle, legs a and b, longest side c">
        <path d="M22 64H98L22 14Z" />
        <path d="M22 56H30V64" strokeWidth={1.2} />
        <L x={12} y={43}>a</L>
        <L x={60} y={79}>b</L>
        <L x={68} y={34}>c</L>
      </Draw>
    ),
  },
  {
    name: '45°, 45°, 90°',
    tex: ['s,\\ s,\\ s\\sqrt{2}'],
    draw: (
      <Draw label="A right triangle with two 45 degree angles, legs s, longest side s times the square root of 2">
        <path d="M32 66H86L32 12Z" />
        <path d="M32 58H40V66" strokeWidth={1.2} />
        <L x={22} y={43}>s</L>
        <L x={59} y={81}>s</L>
        <L x={77} y={36}>s√2</L>
        <L x={66} y={62}>45°</L>
      </Draw>
    ),
  },
  {
    name: '30°, 60°, 90°',
    tex: ['x,\\ x\\sqrt{3},\\ 2x'],
    draw: (
      <Draw label="A right triangle with angles of 30 and 60 degrees: x across from 30 degrees, x times the square root of 3 across from 60 degrees, longest side 2x">
        <path d="M18 64H104L18 14Z" />
        <path d="M18 56H26V64" strokeWidth={1.2} />
        <L x={9} y={43}>x</L>
        <L x={60} y={80}>x√3</L>
        <L x={70} y={32}>2x</L>
        <L x={77} y={61}>30°</L>
        <L x={34} y={36}>60°</L>
      </Draw>
    ),
  },
]

const SOLID: { name: string; tex: string[]; draw: ReactNode }[] = [
  {
    name: 'Box',
    tex: ['V = \\ell wh'],
    draw: (
      <Draw label="A box, length ℓ, width w, height h">
        <path d="M14 28H78V66H14ZM14 28L34 12H98L78 28M98 12V50L78 66" />
        <L x={46} y={80}>ℓ</L>
        <L x={96} y={67}>w</L>
        <L x={106} y={35}>h</L>
      </Draw>
    ),
  },
  {
    name: 'Cylinder',
    tex: ['V = \\pi r^2 h'],
    draw: (
      <Draw label="A cylinder, radius r, height h">
        <ellipse cx={56} cy={18} rx={30} ry={9} />
        <path d="M26 18V66M86 18V66" />
        <path d="M26 66A30 9 0 0 0 86 66" />
        <path d="M26 66A30 9 0 0 1 86 66" {...HIDDEN} />
        <path d="M56 18H86" strokeWidth={1.2} />
        <L x={70} y={16}>r</L>
        <L x={98} y={47}>h</L>
      </Draw>
    ),
  },
  {
    name: 'Sphere',
    tex: ['V = \\tfrac{4}{3}\\pi r^3'],
    draw: (
      <Draw label="A sphere, radius r">
        <circle cx={60} cy={42} r={33} />
        <path d="M27 42A33 10 0 0 0 93 42" />
        <path d="M27 42A33 10 0 0 1 93 42" {...HIDDEN} />
        <path d="M60 42H93" strokeWidth={1.2} />
        <L x={76} y={40}>r</L>
      </Draw>
    ),
  },
  {
    name: 'Cone',
    tex: ['V = \\tfrac{1}{3}\\pi r^2 h'],
    draw: (
      <Draw label="A cone, radius r, height h">
        <path d="M28 64L60 10L92 64" />
        <path d="M28 64A32 9 0 0 0 92 64" />
        <path d="M28 64A32 9 0 0 1 92 64" {...HIDDEN} />
        <path d="M60 10V64H92" {...HIDDEN} />
        <L x={53} y={46}>h</L>
        <L x={75} y={61}>r</L>
      </Draw>
    ),
  },
  {
    name: 'Pyramid',
    tex: ['V = \\tfrac{1}{3}\\ell wh'],
    draw: (
      <Draw label="A pyramid on a rectangle, length ℓ, width w, height h">
        <path d="M14 66H74L100 48L57 8ZM74 66L57 8" />
        <path d="M14 66L40 48H100M40 48L57 8" {...HIDDEN} />
        <path d="M57 8V57" {...HIDDEN} />
        <L x={44} y={81}>ℓ</L>
        <L x={96} y={67}>w</L>
        <L x={51} y={45}>h</L>
      </Draw>
    ),
  },
]

function Cards({ of }: { of: typeof FLAT }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {of.map((f) => (
        <li key={f.name} className="flex flex-col items-center rounded-xl border border-navy-100 p-2 text-center text-ink">
          <span className="text-sm font-semibold text-navy">{f.name}</span>
          {f.draw}
          {f.tex.map((t) => (
            <Katex key={t} tex={t} />
          ))}
        </li>
      ))}
    </ul>
  )
}

/** The formulas the math section gives her on test day, in our own drawings and words. */
export function ReferenceSheet() {
  return (
    <div className="space-y-4" data-sat-formulas="">
      <p className="text-navy/80">The math section gives you a page of formulas like these, so there is no need to learn them by heart.</p>
      <Cards of={FLAT} />
      <Cards of={SOLID} />
      <ul className="list-disc space-y-1 pl-5 text-ink">
        <li>All the way around a circle is 360 degrees.</li>
        <li>
          All the way around a circle is <Katex tex="2\pi" /> radians.
        </li>
        <li>The three angles of a triangle add up to 180 degrees.</li>
      </ul>
    </div>
  )
}
