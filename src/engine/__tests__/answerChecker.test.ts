import { describe, expect, it } from 'vitest';
import { checkEngineeringAnswer } from '../answerChecker';

describe('checkEngineeringAnswer', () => {
  it('accepts equivalent units within tolerance', () => {
    const res = checkEngineeringAnswer('0.45 MPa', 450, 'kPa', 1.5);
    expect(res.passed).toBe(true);
    expect(res.relativeErrorPct).toBeCloseTo(0, 3);
  });

  it('accepts plain numeric values assumed to be in target unit', () => {
    const res = checkEngineeringAnswer('453', 450, 'kPa', 1.5);
    expect(res.passed).toBe(true);
  });

  it('detects unit incompatibility', () => {
    const res = checkEngineeringAnswer('450 ft', 450, 'kPa');
    expect(res.passed).toBe(false);
    expect(res.errorCategory).toBe('unit');
  });

  it('detects classic ft-in (12x) and in²-ft² (144x) traps', () => {
    const r12 = checkEngineeringAnswer('120', 10, 'ft');
    expect(r12.passed).toBe(false);
    expect(r12.errorCategory).toBe('unit');
    expect(r12.hint).toMatch(/12/);

    const r144 = checkEngineeringAnswer('1440', 10, 'psi');
    expect(r144.passed).toBe(false);
    expect(r144.hint).toMatch(/144/);
  });

  it('detects diameter-vs-radius power slips and sign flips', () => {
    const rSign = checkEngineeringAnswer('-25', 25, 'ksi');
    expect(rSign.hint).toMatch(/Sign flip/i);

    const r4 = checkEngineeringAnswer('40', 10, 'ksi');
    expect(r4.hint).toMatch(/4/);
  });
});
