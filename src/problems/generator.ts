import { evaluateWorksheet } from '../engine/calculator';
import type {
  GeneratedProblemInstance,
  GuidedStepSpec,
  ParameterizedProblemTemplate,
  ProblemGiven,
} from './types';

/**
 * Deterministic seeded PRNG (mulberry32) so any seed reproduces identical numbers.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickInt(rng: () => number, min: number, max: number, step = 1): number {
  const count = Math.floor((max - min) / step) + 1;
  return min + Math.floor(rng() * count) * step;
}

export function pickDecimal(
  rng: () => number,
  min: number,
  max: number,
  step: number,
  decimals = 2
): number {
  const val = pickInt(rng, 0, Math.round((max - min) / step), 1) * step + min;
  return Number(val.toFixed(decimals));
}

export function pickChoice<T>(rng: () => number, options: readonly T[]): T {
  return options[Math.floor(rng() * options.length)];
}

/**
 * Evaluates a problem's canonical solution lines through the real unit-aware calculator
 * so every intermediate checkpoint and final answer is mathematically guaranteed to match.
 */
export function solveTemplateSpec(
  givens: ProblemGiven[],
  solutionLines: string[],
  steps: GuidedStepSpec[],
  finalVar: string,
  targetUnit: string
): {
  targetValue: number;
  resolvedSteps: Array<
    GuidedStepSpec & { expectedValue: number; expectedFormatted: string }
  >;
} {
  const seedVariables: Record<string, string> = {};
  for (const g of givens) {
    seedVariables[g.symbol] = g.seedExpr;
  }

  const evalResult = evaluateWorksheet(solutionLines, seedVariables);
  const errors = evalResult.lines.filter((l) => l.status === 'error');
  if (errors.length > 0) {
    throw new Error(
      `Problem template evaluation error on line ${errors[0].lineNumber}: "${errors[0].raw}" -> ${errors[0].diagnostic?.message}`
    );
  }

  const finalRes = evalResult.namedResults[finalVar];
  if (!finalRes || !Number.isFinite(finalRes.numericValue)) {
    throw new Error(`Missing final variable "${finalVar}" (targetUnit: ${targetUnit})`);
  }

  const resolvedSteps = steps.map((step) => {
    const r = evalResult.namedResults[step.targetVar];
    if (!r || !Number.isFinite(r.numericValue)) {
      throw new Error(`Missing step variable "${step.targetVar}" in template solution`);
    }
    return {
      ...step,
      expectedValue: r.numericValue,
      expectedFormatted: r.formatted,
    };
  });

  return {
    targetValue: finalRes.numericValue,
    resolvedSteps,
  };
}

export function instantiateProblem(
  template: ParameterizedProblemTemplate,
  seed = 101
): GeneratedProblemInstance {
  const built = template.build(seed);
  return {
    instanceKey: `${template.id}#${seed}`,
    templateId: template.id,
    seed,
    isCustom: false,
    examId: template.examId,
    knowledgeAreaId: template.knowledgeAreaId,
    subtopicId: template.subtopicId,
    subtopicCode: template.subtopicCode,
    conceptTags: template.conceptTags,
    unitSystem: template.unitSystem,
    difficulty: template.difficulty,
    title: template.title,
    diagramKind: template.diagramKind,
    hasAnswerKey: true,
    ...built,
  };
}
