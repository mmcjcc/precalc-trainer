import type { GeometryQuestion } from '@/content/types'

/**
 * Every geometry question uses the same screen and the same tutor description.
 * A new question has to be listed here or this fails to compile.
 */
export function assertGeometryQuestion(question: GeometryQuestion): void {
  switch (question) {
    case 'addition':
    case 'midpoint':
    case 'coord':
    case 'angleAddition':
    case 'bisector':
    case 'pairs':
    case 'words':
    case 'related':
    case 'truth':
    case 'laws':
    case 'reason':
    case 'algebraic':
    case 'twocolumn':
    case 'transversalPairs':
    case 'parallelSolve':
    case 'parallelConverse':
    case 'lineSlopes':
    case 'triangleAngles':
    case 'polygonAngles':
    case 'congruentParts':
    case 'congruentWhich':
    case 'congruentSolve':
    case 'isoscelesSolve':
    case 'triangleProof':
    case 'laterProof':
    case 'parallelogramProps':
    case 'parallelogramProve':
    case 'parallelogramCoords':
    case 'specialQuadProps':
    case 'quadClassify':
    case 'midsegment':
    case 'trapezoidKite':
    case 'proportion':
    case 'similarPolygons':
    case 'similarProve':
    case 'similarSolve':
    case 'splitter':
    case 'angleBisector':
    case 'geometricMean':
    case 'rightAltitude':
    case 'pythagorean':
    case 'pythagoreanConverse':
    case 'pythagoreanWords':
    case 'specialRight':
    case 'trigRatio':
    case 'trigSide':
    case 'trigAngle':
    case 'elevationStory':
    case 'elevationTwo':
    case 'tangent':
    case 'circleArcs':
    case 'chords':
    case 'inscribed':
    case 'insideAngle':
    case 'outsideAngle':
    case 'segmentLengths':
    case 'circleEquation':
    case 'polygonArea':
    case 'specialArea':
    case 'regularArea':
    case 'circleArea':
    case 'arcSector':
    case 'circleSegment':
    case 'areaRatio':
    case 'shadedRegion':
    case 'geoProbability':
    case 'coordPartition':
    case 'coordVector':
    case 'coordFigure':
    case 'coordQuad':
    case 'imagePoint':
    case 'solidArea':
    case 'solidVolume':
      return
    default: {
      const unexpected: never = question
      throw new Error(`unknown geometry question ${String(unexpected)}`)
    }
  }
}
