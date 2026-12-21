import { describe, expect, it } from 'vitest';
import { ALL_PROBLEM_TEMPLATES, instantiateProblem } from '../index';

describe('parameterized problem bank (24 templates × 5 seeds)', () => {
  it('contains 8 templates each for MDM, TFS, and HVACR', () => {
    expect(ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === 'MDM')).toHaveLength(8);
    expect(ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === 'TFS')).toHaveLength(8);
    expect(ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === 'HVACR')).toHaveLength(8);
    expect(ALL_PROBLEM_TEMPLATES).toHaveLength(24);
  });

  it('enforces USCS units across all HVACR templates', () => {
    for (const tmpl of ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === 'HVACR')) {
      expect(tmpl.unitSystem).toBe('USCS');
    }
  });

  it('generates finite, physically valid answers and step checkpoints across 5 seeds each', () => {
    const seeds = [1, 17, 101, 404, 999];
    for (const tmpl of ALL_PROBLEM_TEMPLATES) {
      for (const seed of seeds) {
        const instance = instantiateProblem(tmpl, seed);
        expect(Number.isFinite(instance.targetValue)).toBe(true);
        expect(instance.targetValue).toBeGreaterThan(0);
        expect(instance.formulaOptions.some((f) => f.isCorrect)).toBe(true);
        expect(instance.steps.length).toBeGreaterThan(0);
        for (const step of instance.steps) {
          expect(Number.isFinite(step.expectedValue)).toBe(true);
        }
      }
    }
  });
});
