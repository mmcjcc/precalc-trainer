import { describe, expect, it } from 'vitest'
import { mathPieces, mathWords, soleTex, texWords } from './mathText'

const T = String.raw

describe('math strings', () => {
  it('splits words from formulas, and leaves money alone', () => {
    expect(mathPieces('Find $x$ now')).toEqual([{ tex: false, text: 'Find ' }, { tex: true, text: 'x' }, { tex: false, text: ' now' }])
    expect(mathWords(T`A ticket costs \$8 and $\$8x$ in all.`)).toBe('A ticket costs $8 and $8x in all.')
    expect(mathWords('No formulas here.')).toBe('No formulas here.')
  })

  it('finds a formula that stands alone', () => {
    expect(soleTex(' $x^2$ ')).toBe('x^2')
    expect(soleTex('so $x^2$')).toBeNull()
    expect(soleTex('$x$ and $y$')).toBeNull()
  })

  it.each([
    [T`\frac{3}{4}`, '3/4'],
    [T`-\frac{\sqrt{3}}{2}`, '−√3/2'],
    [T`\frac{x+1}{x-2}`, '(x+1)/(x−2)'],
    [T`\frac{\frac{1}{2}}{3}`, '(1/2)/3'],
    [T`\sqrt{x^2+1}`, '√(x²+1)'],
    [T`\sqrt[3]{8}`, '∛8'],
    [T`x^{2}-5x+6`, 'x²−5x+6'],
    [T`2^{x+1}`, '2^(x+1)'],
    [T`a_{n+1} = a_n + 3`, 'a_(n+1) = a_n + 3'],
    [T`a_1`, 'a₁'],
    [T`10^{-5}`, '10⁻⁵'],
    [T`\langle 3, -4 \rangle`, '⟨3, −4⟩'],
    [T`\left|\vec{v}\right|`, '|v|'],
    [T`\lVert \mathbf{v} \rVert = 5`, '‖v‖ = 5'],
    [T`150^{\circ}`, '150°'],
    [T`\sin 2\theta`, 'sin 2θ'],
    [T`\sin A\cos B`, 'sin A cos B'],
    [T`4r\sin\theta`, '4r sin θ'],
    [T`2\cos x\sin x`, '2cos x sin x'],
    [T`\begin{bmatrix}1 & 2\\[0.4em]3 & 4\end{bmatrix}`, '[1, 2; 3, 4]'],
    [T`\sin\left(\theta\right)`, 'sin(θ)'],
    [T`\begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}`, '[1, 2; 3, 4]'],
    [T`(-\infty, 2] \cup [5, \infty)`, '(−∞, 2] ∪ [5, ∞)'],
    [T`2\,\text{H}_2 + \text{O}_2 \rightarrow 2\,\text{H}_2\text{O}`, '2 H₂ + O₂ → 2 H₂O'],
    [T`x\le3`, 'x ≤ 3'],
    [T`\sum_{k=1}^{20}\,(3k+2)`, 'the sum from k = 1 to 20 of (3k+2)'],
    [T`\sum_{k=0}^{\infty}\,6\left(-\frac{2}{3}\right)^{k}`, 'the sum from k = 0 to ∞ of 6(−2/3)^k'],
    [T`S = \sum`, 'S = ∑'],
    [T`2\cdot 3 = 6`, '2 · 3 = 6'],
    [T`5\pi \approx 15.7`, '5π ≈ 15.7'],
    [T`x \le 3`, 'x ≤ 3'],
    [T`\lim_{x \to 2} f(x)`, 'lim_(x → 2) f(x)'],
    // A product on the bottom, and a fraction in front of something, keep their brackets.
    [T`\frac{1}{3\sqrt{26}}`, '1/(3√26)'],
    [T`\frac{5}{6\pi}`, '5/(6π)'],
    [T`\frac{x}{2y}`, 'x/(2y)'],
    [T`\frac{3\sqrt{11}}{2}`, '3√11/2'],
    [T`\frac{1}{2}\vec{u} - \frac{3}{4}\mathbf{v}`, '(1/2)u − (3/4)v'],
    [T`\frac{5}{6}\pi`, '(5/6)π'],
    [T`\frac{1}{5}\langle 3, -4 \rangle`, '(1/5)⟨3, −4⟩'],
    [T`\frac{1}{2}\sqrt{3}`, '(1/2)√3'],
    [T`\frac{1}{2} \cdot 6`, '1/2 · 6'],
    [T`\frac{1}{2}\text{ cm}`, '1/2 cm'],
    // Spaces around the signs.
    [T`90^\circ + \theta = 180^\circ - x`, '90° + θ = 180° − x'],
    [T`2\pi r`, '2πr'],
    [T`t<3`, 't < 3'],
    [T`0 < \theta < \pi`, '0 < θ < π'],
    // A fraction of words.
    [T`\tan^{-1}\left(\frac{\text{east}}{\text{north}}\right)`, 'tan⁻¹(east/north)'],
  ])('reads %s as words', (tex, words) => {
    expect(texWords(tex)).toBe(words)
  })
})
