import { useState } from 'react';
import { CheckCircle2, HelpCircle, PlayCircle } from 'lucide-react';
import { checkEngineeringAnswer } from '../../engine/answerChecker';
import type { ScaffoldLevel } from '../../engine/adaptiveEvaluator';
import type { GeneratedProblemInstance } from '../../problems/types';
import { MathFormula } from '../common/MathFormula';

interface GuidedStepBuilderProps {
  problem: GeneratedProblemInstance;
  scaffoldLevel: ScaffoldLevel;
  selectedFormulaId?: string;
  stepInputs: Record<string, string>;
  onSelectFormula: (id: string) => void;
  onChangeStepInput: (stepId: string, val: string) => void;
  onInsertTemplateIntoScratchpad: (line: string) => void;
}

export function GuidedStepBuilder({
  problem,
  scaffoldLevel,
  selectedFormulaId,
  stepInputs,
  onSelectFormula,
  onChangeStepInput,
  onInsertTemplateIntoScratchpad,
}: GuidedStepBuilderProps) {
  const [stepFeedback, setStepFeedback] = useState<
    Record<string, { passed: boolean; message: string; hint?: string }>
  >({});

  const isCoached = scaffoldLevel >= 3;
  const correctFormula = problem.formulaOptions.find((f) => f.isCorrect);
  const activeFormulaId = isCoached && correctFormula ? correctFormula.id : selectedFormulaId;

  function checkStep(stepId: string) {
    const step = problem.steps.find((s) => s.id === stepId);
    if (!step) return;
    const raw = stepInputs[stepId] ?? '';
    const res = checkEngineeringAnswer(raw, step.expectedValue, step.targetUnit, step.tolerancePct ?? 2.0);
    setStepFeedback((prev) => ({
      ...prev,
      [stepId]: {
        passed: res.passed,
        message: res.passed ? `Verified (${step.expectedFormatted})` : `${res.feedbackTitle}: ${res.feedbackMessage}`,
        hint: res.hint,
      },
    }));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      {/* Step 0: Equation Selection */}
      {problem.formulaOptions.length > 0 && (
        <div className="step-card">
          <div className="step-header">
            <span className="step-title">
              1. {isCoached ? 'Governing Equation (Pre-selected)' : 'Select Governing Equation'}
            </span>
            {activeFormulaId && (
              <span
                className={`badge ${
                  problem.formulaOptions.find((f) => f.id === activeFormulaId)?.isCorrect
                    ? 'badge-success'
                    : 'badge-danger'
                }`}
              >
                {problem.formulaOptions.find((f) => f.id === activeFormulaId)?.isCorrect
                  ? 'Correct Equation'
                  : 'Re-check Equation'}
              </span>
            )}
          </div>
          <div className="formula-choice-grid">
            {problem.formulaOptions.map((opt) => {
              const selected = activeFormulaId === opt.id;
              const cls = selected
                ? opt.isCorrect
                  ? 'is-correct'
                  : 'is-wrong'
                : '';
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`formula-choice-btn ${cls}`}
                  onClick={() => onSelectFormula(opt.id)}
                >
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                    {opt.label}
                  </span>
                  <MathFormula latex={opt.latex} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Chained intermediate step cards */}
      {problem.steps.map((step, idx) => {
        const fb = stepFeedback[step.id];
        return (
          <div
            key={step.id}
            className={`step-card ${fb?.passed ? 'is-passed' : ''}`}
          >
            <div className="step-header">
              <span className="step-title">
                {idx + 2}. {step.title}
              </span>
              {fb?.passed && (
                <span className="badge badge-success">
                  <CheckCircle2 size={12} aria-hidden="true" /> Done
                </span>
              )}
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
              {step.prompt}
            </p>

            {isCoached && (
              <div
                style={{
                  background: 'var(--color-surface)',
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <MathFormula latex={step.formulaLatex} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-accent)' }}>
                    Unit nudge: {step.unitHint}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: '0.74rem' }}
                    onClick={() => onInsertTemplateIntoScratchpad(step.templateExpr)}
                  >
                    <PlayCircle size={13} aria-hidden="true" /> Load line in scratchpad
                  </button>
                </div>
              </div>
            )}

            <div className="step-input-row">
              <input
                type="text"
                inputMode="decimal"
                className="step-input"
                aria-label={`${step.title} result`}
                placeholder={`Enter ${step.targetVar}${step.targetUnit ? ` (${step.targetUnit.replaceAll('Btuhr', 'Btu/hr')})` : ''}`}
                value={stepInputs[step.id] ?? ''}
                onChange={(e) => onChangeStepInput(step.id, e.target.value)}
              />
              <button
                type="button"
                className="btn-secondary"
                onClick={() => checkStep(step.id)}
              >
                Check Step
              </button>
            </div>

            {fb && (
              <div style={{ fontSize: '0.78rem', color: fb.passed ? 'var(--color-success)' : 'var(--color-danger)' }}>
                <strong>{fb.message}</strong>
                {fb.hint && <div>{fb.hint}</div>}
              </div>
            )}

            {isCoached && (
              <details className="disclosure">
                <summary>
                  <HelpCircle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} aria-hidden="true" />
                  Show step hint &amp; target
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span>{step.workedHint}</span>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--color-primary)' }}>
                    Checkpoint: {step.targetVar} ≈ {step.expectedFormatted}
                  </span>
                </div>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}
