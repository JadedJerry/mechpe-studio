import {
  formatEngineeringNumber,
  isUnitObject,
  mechMath,
  normalizeEngineeringExpr,
  normalizeUnitString,
} from './units';

export type ErrorCategory = 'unit' | 'formula' | 'arithmetic' | 'concept';

export interface AnswerCheckResult {
  passed: boolean;
  parsedValue?: number;
  parsedUnit?: string;
  convertedValue?: number;
  relativeErrorPct?: number;
  errorCategory?: ErrorCategory;
  feedbackTitle: string;
  feedbackMessage: string;
  hint?: string;
}

interface TrapPattern {
  ratio: number;
  hint: string;
  category: ErrorCategory;
}

const PE_TRAP_PATTERNS: TrapPattern[] = [
  { ratio: -1, category: 'concept', hint: 'Sign flip detected — double-check tension vs. compression or flow/heat direction.' },
  { ratio: 12, category: 'unit', hint: 'Off by a factor of ~12 — check ft ↔ in conversion.' },
  { ratio: 1 / 12, category: 'unit', hint: 'Off by a factor of ~1/12 — check in ↔ ft conversion.' },
  { ratio: 144, category: 'unit', hint: 'Off by a factor of ~144 — check ft² ↔ in² (psi vs. psf) conversion.' },
  { ratio: 1 / 144, category: 'unit', hint: 'Off by a factor of ~1/144 — check in² ↔ ft² (psf vs. psi) conversion.' },
  { ratio: 1728, category: 'unit', hint: 'Off by a factor of ~1,728 — check ft³ ↔ in³ conversion.' },
  { ratio: 1 / 1728, category: 'unit', hint: 'Off by a factor of ~1/1,728 — check in³ ↔ ft³ conversion.' },
  { ratio: 1000, category: 'unit', hint: 'Off by a factor of ~1,000 — check SI/USCS prefix (kPa/Pa, MPa/kPa, psi/ksi, W/kW).' },
  { ratio: 1 / 1000, category: 'unit', hint: 'Off by a factor of ~1/1,000 — check prefix scaling (psi/ksi, kW/W, Btu/MBH).' },
  { ratio: 1e6, category: 'unit', hint: 'Off by a factor of 10⁶ — check Pa ↔ MPa or ksi ↔ psi.' },
  { ratio: 1e-6, category: 'unit', hint: 'Off by a factor of 10⁻⁶ — check MPa ↔ Pa or psi ↔ ksi.' },
  { ratio: 60, category: 'unit', hint: 'Off by a factor of ~60 — check seconds ↔ minutes (or minutes ↔ hours).' },
  { ratio: 1 / 60, category: 'unit', hint: 'Off by a factor of ~1/60 — check minutes ↔ seconds (or hours ↔ minutes).' },
  { ratio: 2 * Math.PI, category: 'unit', hint: 'Off by ~2π — check rad/s ↔ Hz or revolutions vs. radians.' },
  { ratio: 1 / (2 * Math.PI), category: 'unit', hint: 'Off by ~1/(2π) — check Hz ↔ rad/s or radians vs. revolutions.' },
  { ratio: (2 * Math.PI) / 60, category: 'unit', hint: 'Off by ~2π/60 — check rpm ↔ rad/s conversion.' },
  { ratio: 60 / (2 * Math.PI), category: 'unit', hint: 'Off by ~60/(2π) — check rad/s ↔ rpm conversion.' },
  { ratio: 32.174, category: 'unit', hint: 'Off by ~32.174 (g_c / g) — check lbm vs. lbf or weight vs. mass.' },
  { ratio: 1 / 32.174, category: 'unit', hint: 'Off by ~1/32.174 (g_c / g) — check lbf vs. lbm or slug conversion.' },
  { ratio: 12000, category: 'unit', hint: 'Off by ~12,000 — check Btu/hr ↔ tons of refrigeration.' },
  { ratio: 1 / 12000, category: 'unit', hint: 'Off by ~1/12,000 — check tons of refrigeration ↔ Btu/hr.' },
  { ratio: 2, category: 'formula', hint: 'Off by a factor of ~2 — check diameter vs. radius (or hoop vs. axial stress, or safety factor).' },
  { ratio: 0.5, category: 'formula', hint: 'Off by a factor of ~1/2 — check radius vs. diameter (or missing 1/2 in equation).' },
  { ratio: 4, category: 'formula', hint: 'Off by a factor of ~4 — check (D/2)² vs. D² in area or buckling inertia.' },
  { ratio: 0.25, category: 'formula', hint: 'Off by a factor of ~1/4 — check (D/2)² vs. D² in circular cross-section formulas.' },
  { ratio: 8, category: 'formula', hint: 'Off by a factor of ~8 — check radius vs. diameter cubed (r³ vs. d³).' },
  { ratio: 0.125, category: 'formula', hint: 'Off by a factor of ~1/8 — check diameter vs. radius cubed.' },
  { ratio: 16, category: 'formula', hint: 'Off by a factor of ~16 — check radius vs. diameter to the 4th power (r⁴ vs. d⁴ in J or I).' },
  { ratio: 0.0625, category: 'formula', hint: 'Off by a factor of ~1/16 — check diameter vs. radius to the 4th power.' },
];

function detectTrap(actual: number, target: number): TrapPattern | null {
  if (target === 0 || actual === 0) return null;
  const ratio = actual / target;
  for (const trap of PE_TRAP_PATTERNS) {
    const relDiff = Math.abs(ratio - trap.ratio) / Math.abs(trap.ratio);
    if (relDiff <= 0.06) {
      return trap;
    }
  }
  return null;
}

/**
 * Checks a student's numerical answer (optionally including units) against the target value & unit.
 * Automatically converts compatible units (e.g. `0.45 MPa` vs `450 kPa`).
 */
export function checkEngineeringAnswer(
  userInput: string,
  targetValue: number,
  targetUnit: string,
  tolerancePct = 1.5
): AnswerCheckResult {
  const cleaned = userInput.trim().replaceAll(',', '');
  if (!cleaned) {
    return {
      passed: false,
      errorCategory: 'arithmetic',
      feedbackTitle: 'Enter an answer',
      feedbackMessage: `Provide a numeric result${targetUnit ? ` (target unit: ${targetUnit})` : ''}.`,
    };
  }

  let parsedValue: number;
  let parsedUnit = '';
  let convertedValue: number;

  const normTargetUnit = normalizeUnitString(targetUnit);

  try {
    const normalizedInput = normalizeEngineeringExpr(cleaned);
    const val = mechMath.evaluate(normalizedInput, {});

    if (isUnitObject(val)) {
      parsedUnit = val.formatUnits();
      parsedValue = val.toNumber(parsedUnit);
      if (!normTargetUnit) {
        return {
          passed: false,
          parsedValue,
          parsedUnit,
          errorCategory: 'unit',
          feedbackTitle: 'Unit mismatch',
          feedbackMessage: 'Expected a dimensionless value, but a unit was provided.',
          hint: 'Check that all units cancel out in your final ratio or factor.',
        };
      }
      mechMath.unit(normTargetUnit);
      convertedValue = val.toNumber(normTargetUnit);
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      parsedValue = val;
      parsedUnit = targetUnit;
      convertedValue = val;
    } else {
      throw new Error('Not a number');
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/do not match|cannot convert/i.test(msg)) {
      return {
        passed: false,
        errorCategory: 'unit',
        feedbackTitle: 'Incompatible units',
        feedbackMessage: `Your entered unit does not match the target dimension (${targetUnit}).`,
        hint: 'Double-check your formula dimensions and whether ΔT uses `dF`/`dC`.',
      };
    }
    return {
      passed: false,
      errorCategory: 'arithmetic',
      feedbackTitle: 'Could not read answer',
      feedbackMessage: `Enter a valid number or value with unit (example: \`${formatEngineeringNumber(targetValue * 0.9)} ${targetUnit}\`).`,
    };
  }

  const denom = Math.max(Math.abs(targetValue), 1e-9);
  const relativeErrorPct = (Math.abs(convertedValue - targetValue) / denom) * 100;

  if (relativeErrorPct <= tolerancePct || (targetValue === 0 && Math.abs(convertedValue) <= 1e-4)) {
    return {
      passed: true,
      parsedValue,
      parsedUnit,
      convertedValue,
      relativeErrorPct,
      feedbackTitle: 'Verified',
      feedbackMessage: `Matches target within ±${tolerancePct}% tolerance (${relativeErrorPct.toFixed(2)}% difference).`,
    };
  }

  const trap = detectTrap(convertedValue, targetValue);
  if (trap) {
    return {
      passed: false,
      parsedValue,
      parsedUnit,
      convertedValue,
      relativeErrorPct,
      errorCategory: trap.category,
      feedbackTitle: trap.category === 'unit' ? 'Likely unit conversion slip' : 'Check formula setup',
      feedbackMessage: `Off by ${relativeErrorPct.toFixed(1)}% from the expected result.`,
      hint: trap.hint,
    };
  }

  const direction = convertedValue > targetValue ? 'high' : 'low';
  return {
    passed: false,
    parsedValue,
    parsedUnit,
    convertedValue,
    relativeErrorPct,
    errorCategory: relativeErrorPct > 25 ? 'formula' : 'arithmetic',
    feedbackTitle: `Answer is too ${direction}`,
    feedbackMessage: `Your value is ${relativeErrorPct.toFixed(1)}% ${direction === 'high' ? 'above' : 'below'} the expected result.`,
    hint: 'Review intermediate steps, check whether all givens are in consistent units, or slide Comfort up for guided steps.',
  };
}
