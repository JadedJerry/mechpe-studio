import { describe, expect, it } from 'vitest';
import {
  computeAdaptiveDecision,
  createInitialMastery,
  recordSubtopicOutcome,
  type SubtopicMastery,
} from '../adaptiveEvaluator';

describe('adaptiveEvaluator', () => {
  it('escalates subtopic baseline after 2 consecutive missed problems', () => {
    let m = createInitialMastery('TFS-II-B');
    m = recordSubtopicOutcome(m, 'TFS-II-B', {
      timestamp: 1,
      passed: false,
      attemptsUsed: 2,
      scaffoldUsed: 1,
    });
    expect(m.recommendedLevel).toBe(1);
    m = recordSubtopicOutcome(m, 'TFS-II-B', {
      timestamp: 2,
      passed: false,
      attemptsUsed: 3,
      scaffoldUsed: 1,
    });
    expect(m.recommendedLevel).toBe(2);
    expect(m.consecutiveMisses).toBe(2);
  });

  it('steps down subtopic baseline after 3 consecutive clean first-attempt passes', () => {
    let m: SubtopicMastery = { ...createInitialMastery('MDM-II-F'), recommendedLevel: 2 };
    for (let i = 0; i < 3; i++) {
      m = recordSubtopicOutcome(m, 'MDM-II-F', {
        timestamp: i + 1,
        passed: true,
        attemptsUsed: 1,
        scaffoldUsed: 2,
      });
    }
    expect(m.recommendedLevel).toBe(1);
  });

  it('auto-escalates active problem scaffolding after 2 misses in auto mode', () => {
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Pipe Flow',
      problemWrongAttempts: 2,
      baseLevel: 1,
      autoAdaptMode: 'auto',
    });
    expect(d.effectiveLevel).toBe(2);
    expect(d.autoAdjusted).toBe(true);
    expect(d.direction).toBe('escalated');
  });

  it('escalates to Coached (3) after 3 misses in auto mode', () => {
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Pipe Flow',
      problemWrongAttempts: 3,
      baseLevel: 0,
      autoAdaptMode: 'auto',
    });
    expect(d.effectiveLevel).toBe(3);
  });

  it('respects manual lock even after multiple misses', () => {
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Pipe Flow',
      problemWrongAttempts: 4,
      baseLevel: 0,
      manualOverride: 0,
      autoAdaptMode: 'manual',
    });
    expect(d.effectiveLevel).toBe(0);
    expect(d.autoAdjusted).toBe(false);
  });

  it('suggests without auto-switching in suggest mode', () => {
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Pipe Flow',
      problemWrongAttempts: 2,
      baseLevel: 1,
      autoAdaptMode: 'suggest',
    });
    expect(d.effectiveLevel).toBe(1);
    expect(d.suggestedLevel).toBe(2);
    expect(d.autoAdjusted).toBe(false);
  });

  it('does not double-escalate from Assisted (1) to Coached (3) on the 2nd miss', () => {
    const masteryAfter2Misses: SubtopicMastery = {
      ...createInitialMastery('MDM-II-F'),
      consecutiveMisses: 2,
      recommendedLevel: 2,
    };
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Combined Loading',
      mastery: masteryAfter2Misses,
      problemWrongAttempts: 2,
      baseLevel: 1,
      autoAdaptMode: 'auto',
    });
    expect(d.effectiveLevel).toBe(2);
  });

  it('honors manual slider override even when autoAdaptMode is auto', () => {
    const d = computeAdaptiveDecision({
      subtopicLabel: 'Combined Loading',
      problemWrongAttempts: 2,
      baseLevel: 1,
      manualOverride: 0,
      autoAdaptMode: 'auto',
    });
    expect(d.effectiveLevel).toBe(0);
    expect(d.suggestedLevel).toBe(2);
  });
});
