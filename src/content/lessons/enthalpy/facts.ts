/**
 * Standard heats of formation at 25 °C, in kJ/mol. The ONLY copy in the app: a later lesson that needs one imports it from here, so no
 * substance ever has two values. The ΔH of every equation this lesson prints is worked out from this list.
 */
export const FORMATION: Readonly<Record<string, string>> = {
  'CO2(g)': '-393.5',
  'CO(g)': '-110.5',
  'H2O(l)': '-285.8',
  'H2O(g)': '-241.8',
  'CH4(g)': '-74.8',
  'C2H2(g)': '227.4',
  'C2H4(g)': '52.4',
  'C2H6(g)': '-84.0',
  'C3H8(g)': '-103.8',
  'NH3(g)': '-45.9',
  'NO(g)': '90.3',
  'NO2(g)': '33.2',
  'SO2(g)': '-296.8',
  'SO3(g)': '-395.7',
  'CaO(s)': '-634.9',
  'CaCO3(s)': '-1207.6',
  'Fe2O3(s)': '-824.2',
  'Al2O3(s)': '-1675.7',
  'MgO(s)': '-601.6',
  'HCl(g)': '-92.3',
}

/** Elements in their usual form: 0 by definition. */
export const ELEMENTS: readonly string[] = ['H2(g)', 'O2(g)', 'N2(g)', 'Cl2(g)', 'C(s)', 'S(s)', 'Fe(s)', 'Al(s)', 'Mg(s)', 'Ca(s)']

/**
 * Heat of formation in tenths of a kilojoule per mole, as a whole number, so that every sum below is exact. Throws for a substance or a
 * state that is not in the list.
 */
export function tenths(formula: string, state: string | undefined): number {
  const key = `${formula}(${state})`
  if (ELEMENTS.includes(key)) return 0
  const text = FORMATION[key]
  if (text === undefined) throw new Error(`enthalpy: no heat of formation for ${key}`)
  return Math.round(Number(text) * 10)
}
export const isElement = (formula: string, state: string | undefined): boolean => ELEMENTS.includes(`${formula}(${state})`)
