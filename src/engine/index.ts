/**
 * Engine public API (BUILD_GUIDE §4). Layers above import from here (`@/engine`).
 */
export type { Relation, Statement } from './types'
export type { Detection, DeferReason } from './transforms'
export type { OneToOneResult } from './oneToOne'
export type { ParityRow } from './parity'

export { bareNumber, dropApproxSign, dropFullStop, normalizeInput, parseStatement, parseExpression, statementToPlain } from './parse'
export { compileExpr, evaluateExpr, exprEquivalent, substituteNegX, negateExpr, verifyRewrite } from './expressions'
export { verifyStep, verifyStatements as verifyStatementsWithContext } from './step'
export { classifyRewrite } from './rewriteClassifier'
export { checkParitySeeded as checkParity, checkParity as checkParityWithK, evalExpr } from './parity'
export { isOneToOne } from './oneToOne'
export { statementHolds, niceNumber, DEFAULT_SEED } from './samples'
export { detectMove } from './transforms'
export { runMatchers } from './matchers'
export { ERROR_PATTERNS, patternHit } from './matchers/catalog'
export { lessonPatterns, onLessonPatterns, registerLessonPatterns } from './matchers/lessonPatterns'
export type { LessonPattern, LessonPatternDef } from './matchers/lessonPatterns'

// Difference quotient (precalculus Unit 1 Day 5): f(x + h) lines, DQ lines, the simplified test.
export {
  appText,
  checkDqLine,
  checkFxhLine,
  definedAtHZero,
  differenceQuotient,
  dqMistake,
  dqSamplePoints,
  dqStartLine,
  dqStatus,
  DQ_VARS,
  fOfXPlusH,
  fxhMistake,
  LEFT_TO_DO,
  polynomialCoefficients,
  stripFxhLabel,
  substituteX,
} from './diffQuotient'
export type { DqLineResult, DqSpec } from './diffQuotient'

// Functions (precalculus Unit 1): domain and range, composition. Exact sets; API in docs/progress/functions-core.md.
export {
  checkDecomposition,
  compositeAtText,
  compositeDomain,
  compositeDomainMistakes,
  compositeValue,
  compositeValueMistakes,
  compositionMistakes,
  composeText,
  describeSetText,
  domainMistakes,
  domainOf,
  FUNCTION_MISTAKE_KINDS,
  gradeComposition,
  gradeCompositeDomain,
  gradeCompositeValue,
  gradeDomain,
  gradeRange,
  parseSetAnswer,
  parseValueAnswer,
  rangeMistakes,
  rangeOf,
  setToBuilderText,
  substituteFunctionText,
  surdToText,
} from './functions'
export type {
  CompositeDomainResult,
  CompositeValue,
  CompositionText,
  DecompositionResult,
  DomainRestriction,
  DomainResult,
  ExactNumber,
  ExpressionMistakeCandidate,
  FunctionGrade,
  FunctionMistakeKind,
  RangeFamily,
  RangeResult,
  RestrictionKind,
  SetAnswerParse,
  SetMistakeCandidate,
  Surd,
  ValueAnswerParse,
  ValueMistakeCandidate,
} from './functions'

// Transformations (precalculus Unit 1): g(x) = a·f(b(x − h)) + k, piecewise evaluation, average rate of change.
// Exact arithmetic; API in docs/progress/transformations-core.md.
export {
  averageRateMistakes,
  averageRateOfChange,
  describeAsInputs,
  describeTransform,
  equationMistakes,
  evaluatePiecewise,
  explicitFormula,
  fNotation,
  gradeAverageRate,
  gradeDescription,
  gradeEquation,
  gradeMappedPoint,
  gradePiecewiseValue,
  graphWindow,
  hasUnfactoredForm,
  insideText,
  isSameFunction,
  keyFeatures,
  makeTransform,
  mappedPointMistakes,
  mapPoint,
  PARENT_NAMES,
  PARENTS,
  parentFormula,
  parsePointAnswer,
  pieceConditionText,
  piecewiseProblem,
  plainPoint,
  sameGraph,
  specDomain,
  specProblem,
  specRange,
  stepSentence,
  toRational,
  transformValueAt,
  TRANSFORM_MISTAKE_KINDS,
  unfactoredConstant,
} from './transformations'
export type {
  AverageRate,
  DescribedStep,
  DescriptionGrade,
  EquationMistakeCandidate,
  ExactPoint,
  KeyFeatures,
  ParentInfo,
  ParentName,
  PiecewisePiece,
  PiecewiseValue,
  PointAnswerParse,
  PointLike,
  PointMistakeCandidate,
  RateMistakeCandidate,
  RatLike,
  StatementForm,
  StepCheck,
  StepInput,
  StepSlot,
  TransformGrade,
  TransformMistakeKind,
  TransformParams,
  TransformSpec,
  TransformStep,
} from './transformations'

// Significant figures (chemistry). Exact digit-string / BigInt arithmetic; types live in @/shared/types.
export * from './sigfigs'

// Atomic structure (chemistry): particle counts, nuclear notation, isotope averages. Exact arithmetic.
export * from './atoms'

// Legacy exports (first-spike UI). Prefer the context-taking `verifyStep` above.
export { verifyStep as verifyStepLegacy, verifyStatements } from './verify'
export { statementsEquivalent } from './equiv'
export { CHIPS } from './types'
export type { VerifyResult, PatternHit, ChipId } from './types'

// Electron configurations (chemistry, CK-12 ch. 5): H to Kr and their taught ions, noble-gas shorthand,
// valence electrons, orbital diagrams, unpaired electrons. API in docs/progress/econfig-core.md.
export {
  configurationDisplay,
  configurationLatex,
  configurationMistakes,
  configurationText,
  diagramProblem,
  ECONFIG_MAX_Z,
  ECONFIG_MISTAKE_KINDS,
  econfigAtoms,
  econfigIons,
  econfigProblem,
  econfigSpecies,
  electronConfiguration,
  electronCount,
  EXCEPTION_ELEMENTS,
  explainConfiguration,
  explainIdentify,
  explainOrbitalDiagram,
  explainUnpaired,
  explainValence,
  FILLING_ORDER,
  gradeConfiguration,
  gradeFullConfiguration,
  gradeIdentifySpecies,
  gradeOrbitalDiagram,
  gradeShorthandConfiguration,
  gradeUnpairedElectrons,
  gradeValenceElectrons,
  hundDiagram,
  identifyMistakes,
  lastSubshell,
  NOBLE_GAS_CORES,
  nobleGasShorthand,
  orbitalDiagram,
  orbitalDiagramDisplay,
  orbitalDiagramLatex,
  orbitalDiagramMistakes,
  orbitalDiagramText,
  parseConfiguration,
  parseOrbitalDiagram,
  parseSpeciesAnswer,
  resolveSpecies,
  shellOrder,
  speciesDisplay,
  speciesLatex,
  speciesOfConfiguration,
  speciesProblem,
  speciesText,
  SUBSHELL_CAPACITY,
  SUBSHELL_ORBITALS,
  subshellName,
  termsDisplay,
  termsLatex,
  termsText,
  unpairedElectrons,
  unpairedInDiagram,
  unpairedMistakes,
  valenceElectrons,
  valenceMistakes,
  valenceProblem,
} from './econfig'
export type {
  ConfigurationGradeOptions,
  ConfigurationMistakeCandidate,
  ConfigurationParse,
  ConfigurationReading,
  CountMistakeCandidate,
  DiagramGradeOptions,
  DiagramMistakeCandidate,
  EconfigForm,
  EconfigGrade,
  EconfigMistakeKind,
  EconfigOrder,
  EconfigQuestion,
  EconfigRenderOptions,
  EconfigSpecies,
  EconfigSpeciesLike,
  ElectronConfiguration,
  IdentifyOptions,
  NobleGasCore,
  NobleGasShorthand,
  OrbitalBox,
  OrbitalDiagram,
  OrbitalDiagramInfo,
  OrbitalDiagramParse,
  ParsedConfiguration,
  ParsedCore,
  ParsedTerm,
  SpeciesAnswer,
  SpeciesAnswerParse,
  Spin,
  Subshell,
  SubshellCount,
  SubshellLetter,
  SubshellLike,
  UnpairedGradeOptions,
} from './econfig'

// Polynomials (precalculus Unit 2): completing the square, synthetic division, zeros and end behavior, rational
// root candidates. Exact arithmetic; API in docs/progress/polynomials-core.md.
export * from './polynomials'

// Exponentials and logarithms (precalculus): log/ln semantics, log properties and exponent rules line by
// line, exponential and log equations with the extraneous check, exact values. API in docs/progress/explog-core.md.
export * from './logs'

// Chemical nomenclature (chemistry, CK-12 ch. 7): ions, ionic and binary molecular compounds, acids and hydrates,
// formula to name and back, nm_ named mistakes. API in docs/progress/nomenclature-core.md.
export * from './nomenclature'
