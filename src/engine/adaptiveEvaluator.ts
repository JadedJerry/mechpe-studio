import type { ErrorCategory } from './answerChecker';

export type ScaffoldLevel = 0 | 1 | 2 | 3;
export type AutoAdaptMode = 'auto' | 'suggest' | 'manual';

export interface ScaffoldLevelMeta {
  level: ScaffoldLevel;
  label: string;
  shortLabel: string;
  description: string;
}

export const SCAFFOLD_LEVELS: ScaffoldLevelMeta[] = [
  {
    level: 0,
    label: 'Exam (Cold)',
    shortLabel: 'Exam',
    description: 'Pure freeform scratchpad only — simulates CBT exam conditions.',
  },
  {
    level: 1,
    label: 'Assisted',
    shortLabel: 'Assisted',
    description: 'Freeform scratchpad with one-tap Given chips and live dimension checks.',
  },
  {
    level: 2,
    label: 'Guided',
    shortLabel: 'Guided',
    description: 'Step cards for Given → Equation Picker → chained intermediate checks.',
  },
  {
    level: 3,
    label: 'Coached',
    shortLabel: 'Coached',
    description: 'Pre-selected formula, unit-conversion nudges, and progressive worked hints.',
  },
];

export interface AttemptOutcome {
  timestamp: number;
  passed: boolean;
  attemptsUsed: number;
  errorCategory?: ErrorCategory;
  scaffoldUsed: ScaffoldLevel;
}

export interface SubtopicMastery {
  subtopicId: string;
  recentOutcomes: AttemptOutcome[];
  consecutiveMisses: number;
  consecutiveCleanPasses: number;
  recommendedLevel: ScaffoldLevel;
  totalAttempts: number;
  totalPassed: number;
  updatedAt: number;
  ownerId?: string;
}

export interface AdaptiveDecision {
  effectiveLevel: ScaffoldLevel;
  recommendedLevel: ScaffoldLevel;
  autoAdjusted: boolean;
  direction?: 'escalated' | 'stepped_down';
  reason?: string;
  suggestedLevel?: ScaffoldLevel;
}

export function createInitialMastery(subtopicId: string): SubtopicMastery {
  return {
    subtopicId,
    recentOutcomes: [],
    consecutiveMisses: 0,
    consecutiveCleanPasses: 0,
    recommendedLevel: 1,
    totalAttempts: 0,
    totalPassed: 0,
    updatedAt: Date.now(),
  };
}

/**
 * Updates persisted mastery statistics after a problem attempt finishes (either solved or marked missed).
 */
export function recordSubtopicOutcome(
  current: SubtopicMastery | undefined,
  subtopicId: string,
  outcome: AttemptOutcome
): SubtopicMastery {
  const base = current ?? createInitialMastery(subtopicId);
  const recentOutcomes = [...base.recentOutcomes, outcome].slice(-12);

  const isCleanPass = outcome.passed && outcome.attemptsUsed === 1;
  const consecutiveMisses = outcome.passed ? 0 : base.consecutiveMisses + 1;
  const consecutiveCleanPasses = isCleanPass ? base.consecutiveCleanPasses + 1 : 0;

  let recommendedLevel: ScaffoldLevel = base.recommendedLevel;

  // Escalate baseline after 2 consecutive misses or <50% accuracy over >= 3 recent problems
  const window5 = recentOutcomes.slice(-5);
  const windowAccuracy =
    window5.length > 0 ? window5.filter((o) => o.passed).length / window5.length : 1;

  if (consecutiveMisses >= 2 || (window5.length >= 3 && windowAccuracy < 0.5 && !outcome.passed)) {
    recommendedLevel = Math.min(3, recommendedLevel + 1) as ScaffoldLevel;
  } else if (consecutiveCleanPasses >= 3 && recommendedLevel > 0) {
    recommendedLevel = Math.max(0, recommendedLevel - 1) as ScaffoldLevel;
  }

  return {
    ...base,
    recentOutcomes,
    consecutiveMisses,
    consecutiveCleanPasses,
    recommendedLevel,
    totalAttempts: base.totalAttempts + 1,
    totalPassed: base.totalPassed + (outcome.passed ? 1 : 0),
    updatedAt: outcome.timestamp,
  };
}

export interface AdaptiveDecisionParams {
  subtopicLabel: string;
  mastery?: SubtopicMastery;
  problemWrongAttempts: number;
  baseLevel: ScaffoldLevel;
  manualOverride?: ScaffoldLevel;
  autoAdaptMode: AutoAdaptMode;
}

/**
 * Computes the active scaffolding level and any adaptive nudge message for the UI.
 */
export function computeAdaptiveDecision({
  subtopicLabel,
  mastery,
  problemWrongAttempts,
  baseLevel,
  manualOverride,
  autoAdaptMode,
}: AdaptiveDecisionParams): AdaptiveDecision {
  const historyLevel = mastery?.recommendedLevel ?? baseLevel;

  // In-problem escalation from wrong attempts on the active problem
  // Base boost off baseLevel (not historyLevel) so bumping subtopic mastery on the 2nd miss does not double-escalate to Coached
  let targetLevel = historyLevel;
  let reason: string | undefined;

  if (problemWrongAttempts >= 3) {
    targetLevel = 3;
    reason = `Coached mode suggested after ${problemWrongAttempts} missed attempts on this problem.`;
  } else if (problemWrongAttempts >= 2) {
    const oneStepFromBase = Math.min(3, baseLevel + 1) as ScaffoldLevel;
    targetLevel = Math.max(historyLevel, oneStepFromBase) as ScaffoldLevel;
    reason = `More guided steps opened after 2 misses on this problem.`;
  } else if (mastery && mastery.consecutiveMisses >= 2) {
    targetLevel = Math.max(baseLevel, historyLevel) as ScaffoldLevel;
    reason = `Extra guidance active after ${mastery.consecutiveMisses} consecutive misses in ${subtopicLabel}.`;
  }

  // Manual lock always wins cleanly
  if (autoAdaptMode === 'manual') {
    return {
      effectiveLevel: manualOverride ?? baseLevel,
      recommendedLevel: targetLevel,
      autoAdjusted: false,
    };
  }

  // Explicit per-problem manual slide always wins immediately so the slider never fights the user
  if (manualOverride !== undefined) {
    const needsBoost = targetLevel > manualOverride;
    return {
      effectiveLevel: manualOverride,
      recommendedLevel: targetLevel,
      autoAdjusted: false,
      suggestedLevel: needsBoost ? targetLevel : undefined,
      reason: needsBoost ? reason : undefined,
    };
  }

  if (autoAdaptMode === 'suggest') {
    const active = baseLevel;
    if (targetLevel > active) {
      return {
        effectiveLevel: active,
        recommendedLevel: targetLevel,
        autoAdjusted: false,
        direction: 'escalated',
        suggestedLevel: targetLevel,
        reason,
      };
    }
    if (mastery && mastery.consecutiveCleanPasses >= 3 && active > 0) {
      const next = (active - 1) as ScaffoldLevel;
      return {
        effectiveLevel: active,
        recommendedLevel: next,
        autoAdjusted: false,
        direction: 'stepped_down',
        suggestedLevel: next,
        reason: `${mastery.consecutiveCleanPasses} clean passes in ${subtopicLabel} — ready for less guidance?`,
      };
    }
    return {
      effectiveLevel: active,
      recommendedLevel: historyLevel,
      autoAdjusted: false,
    };
  }

  // autoAdaptMode === 'auto' (no manual override active)
  if (problemWrongAttempts >= 2 && targetLevel > baseLevel) {
    return {
      effectiveLevel: targetLevel,
      recommendedLevel: targetLevel,
      autoAdjusted: true,
      direction: 'escalated',
      reason:
        problemWrongAttempts >= 3
          ? `Auto-switched to Coached after ${problemWrongAttempts} misses on this problem.`
          : `Auto-switched to ${SCAFFOLD_LEVELS[targetLevel].shortLabel} after 2 misses on this problem.`,
    };
  }

  if (mastery && mastery.consecutiveMisses >= 2 && historyLevel > baseLevel) {
    return {
      effectiveLevel: historyLevel,
      recommendedLevel: historyLevel,
      autoAdjusted: true,
      direction: 'escalated',
      reason: `Auto-set to ${SCAFFOLD_LEVELS[historyLevel].shortLabel} based on recent misses in ${subtopicLabel}.`,
    };
  }

  if (mastery && mastery.consecutiveCleanPasses >= 3 && historyLevel < baseLevel) {
    return {
      effectiveLevel: historyLevel,
      recommendedLevel: historyLevel,
      autoAdjusted: true,
      direction: 'stepped_down',
      reason: `${mastery.consecutiveCleanPasses} clean solves in ${subtopicLabel} — dial down?`,
      suggestedLevel: historyLevel,
    };
  }

  return {
    effectiveLevel: baseLevel,
    recommendedLevel: historyLevel,
    autoAdjusted: false,
  };
}
