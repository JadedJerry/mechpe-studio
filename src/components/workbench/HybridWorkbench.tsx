import { CheckCircle2, XCircle } from 'lucide-react';
import type { AnswerCheckResult } from '../../engine/answerChecker';
import type { AdaptiveDecision, AutoAdaptMode, ScaffoldLevel } from '../../engine/adaptiveEvaluator';
import type { GeneratedProblemInstance } from '../../problems/types';
import { MathFormula } from '../common/MathFormula';
import { GuidedStepBuilder } from './GuidedStepBuilder';
import { ScaffoldingSlider } from './ScaffoldingSlider';
import { ScratchpadEditor } from './ScratchpadEditor';

interface HybridWorkbenchProps {
  problem: GeneratedProblemInstance;
  decision: AdaptiveDecision;
  autoAdaptMode: AutoAdaptMode;
  scratchpadText: string;
  selectedFormulaId?: string;
  stepInputs: Record<string, string>;
  finalAnswerInput: string;
  lastCheck: AnswerCheckResult | null;
  onChangeLevel: (level: ScaffoldLevel) => void;
  onChangeMode: (mode: AutoAdaptMode) => void;
  onAcceptSuggestion: (level: ScaffoldLevel) => void;
  onChangeScratchpad: (val: string) => void;
  onSelectFormula: (id: string) => void;
  onChangeStepInput: (stepId: string, val: string) => void;
  onChangeFinalAnswer: (val: string) => void;
  onSubmitFinalAnswer: () => void;
  onMarkSelfReviewed: (passed: boolean) => void;
}

export function HybridWorkbench({
  problem,
  decision,
  autoAdaptMode,
  scratchpadText,
  selectedFormulaId,
  stepInputs,
  finalAnswerInput,
  lastCheck,
  onChangeLevel,
  onChangeMode,
  onAcceptSuggestion,
  onChangeScratchpad,
  onSelectFormula,
  onChangeStepInput,
  onChangeFinalAnswer,
  onSubmitFinalAnswer,
  onMarkSelfReviewed,
}: HybridWorkbenchProps) {
  const level = decision.effectiveLevel;

  function appendLine(line: string) {
    const trimmed = scratchpadText.trim();
    onChangeScratchpad(trimmed ? `${trimmed}\n${line}` : line);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <ScaffoldingSlider
        decision={decision}
        autoAdaptMode={autoAdaptMode}
        onChangeLevel={onChangeLevel}
        onChangeMode={onChangeMode}
        onAcceptSuggestion={onAcceptSuggestion}
      />

      <section className="card" aria-label="Engineering calculation workbench">
        {level >= 2 && problem.steps.length > 0 && (
          <GuidedStepBuilder
            problem={problem}
            scaffoldLevel={level}
            selectedFormulaId={selectedFormulaId}
            stepInputs={stepInputs}
            onSelectFormula={onSelectFormula}
            onChangeStepInput={onChangeStepInput}
            onInsertTemplateIntoScratchpad={appendLine}
          />
        )}

        <ScratchpadEditor
          text={scratchpadText}
          givens={problem.givens}
          showQuickTokens={level >= 1}
          showDimensionChecks={level >= 1}
          targetUnitHint={problem.targetUnit}
          onChangeText={onChangeScratchpad}
          onCopyResultToAnswer={onChangeFinalAnswer}
        />

        <div className="answer-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem' }}>
            <label htmlFor="final-answer-input" style={{ fontSize: '0.86rem', fontWeight: 700 }}>
              Final Answer — {problem.findSymbol}
            </label>
            {problem.targetUnit && (
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                Target unit: {problem.targetUnit.replaceAll('Btuhr', 'Btu/hr')}
              </span>
            )}
          </div>

          {problem.hasAnswerKey ? (
            <form
              className="answer-row"
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitFinalAnswer();
              }}
            >
              <input
                id="final-answer-input"
                type="text"
                inputMode="decimal"
                className="answer-input"
                placeholder={`Value${problem.targetUnit ? ` or value + ${problem.targetUnit.replaceAll('Btuhr', 'Btu/hr')}` : ''}`}
                value={finalAnswerInput}
                onChange={(e) => onChangeFinalAnswer(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Check Answer
              </button>
            </form>
          ) : (
            <div className="answer-row">
              <button type="button" className="btn-primary" onClick={() => onMarkSelfReviewed(true)}>
                Mark Solved
              </button>
              <button type="button" className="btn-secondary" onClick={() => onMarkSelfReviewed(false)}>
                Mark Missed / Review
              </button>
            </div>
          )}

          {lastCheck && (
            <div
              className={`feedback-box ${lastCheck.passed ? 'is-pass' : 'is-fail'}`}
              role="status"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                {lastCheck.passed ? (
                  <CheckCircle2 size={16} style={{ color: 'var(--color-success)' }} aria-hidden="true" />
                ) : (
                  <XCircle size={16} style={{ color: 'var(--color-danger)' }} aria-hidden="true" />
                )}
                <span>{lastCheck.feedbackTitle}</span>
              </div>
              <span>{lastCheck.feedbackMessage}</span>
              {lastCheck.hint && (
                <span style={{ color: 'var(--color-text-secondary)' }}>{lastCheck.hint}</span>
              )}
            </div>
          )}

          {(problem.solutionSummaryLatex || problem.solutionLines.length > 0 || problem.coachedNotes.length > 0) && (
            <details className="disclosure">
              <summary>Worked Solution &amp; Notes</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {problem.solutionSummaryLatex && (
                  <MathFormula latex={problem.solutionSummaryLatex} displayMode />
                )}
                {problem.solutionLines.length > 0 && (
                  <pre
                    className="mono"
                    style={{
                      margin: 0,
                      padding: '0.55rem 0.7rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.78rem',
                      overflowX: 'auto',
                    }}
                  >
                    {problem.solutionLines.join('\n')}
                  </pre>
                )}
                {problem.coachedNotes.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                    {problem.coachedNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                )}
                {problem.hasAnswerKey && (
                  <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                    Expected: {Number(problem.targetValue.toPrecision(4))} {problem.targetUnit.replaceAll('Btuhr', 'Btu/hr')}
                  </span>
                )}
              </div>
            </details>
          )}
        </div>
      </section>
    </div>
  );
}
