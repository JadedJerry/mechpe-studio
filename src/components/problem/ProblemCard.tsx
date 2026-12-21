import { ChevronLeft, ChevronRight, Pause, Play, RefreshCw, Target } from 'lucide-react';
import type { GeneratedProblemInstance, ProblemGiven } from '../../problems/types';
import { EngineeringDiagram } from '../diagrams/EngineeringDiagram';

interface ProblemCardProps {
  problem: GeneratedProblemInstance;
  problemIndex: number;
  totalProblems: number;
  problemList: Array<{ key: string; label: string }>;
  elapsedSeconds: number;
  timerRunning: boolean;
  showGivenChips: boolean;
  onSelectProblem: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onNewNumbers: () => void;
  onToggleTimer: () => void;
  onInsertGiven: (given: ProblemGiven) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ProblemCard({
  problem,
  problemIndex,
  totalProblems,
  problemList,
  elapsedSeconds,
  timerRunning,
  showGivenChips,
  onSelectProblem,
  onPrev,
  onNext,
  onNewNumbers,
  onToggleTimer,
  onInsertGiven,
}: ProblemCardProps) {
  const overTarget = elapsedSeconds > 360;

  return (
    <article className="card problem-surface" aria-labelledby="active-problem-title">
      <div className="problem-nav-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onPrev}
            disabled={totalProblems <= 1}
            aria-label="Previous problem"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            {problemIndex + 1}/{totalProblems}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onNext}
            disabled={totalProblems <= 1}
            aria-label="Next problem"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <select
          className="problem-select"
          aria-label="Select problem"
          value={problem.templateId}
          onChange={(e) => onSelectProblem(e.target.value)}
        >
          {problemList.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>

        {!problem.isCustom && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onNewNumbers}
            title="Generate fresh randomized engineering parameters"
          >
            <RefreshCw size={14} aria-hidden="true" />
            New Numbers
          </button>
        )}
      </div>

      <div className="problem-meta-row">
        <div className="problem-badges">
          <span className="badge badge-primary">
            {problem.examId} · {problem.subtopicCode}
          </span>
          <span className="badge">{problem.difficulty}</span>
          <span className={`badge ${problem.examId === 'HVACR' ? 'badge-accent' : ''}`}>
            {problem.unitSystem}
          </span>
          {problem.sourceTag && <span className="badge">{problem.sourceTag}</span>}
        </div>

        <button
          type="button"
          className={`timer-pill ${overTarget ? 'is-over' : ''}`}
          onClick={onToggleTimer}
          title="6:00 avg PE exam pace target (click to pause/resume)"
          aria-label={`Elapsed time ${formatClock(elapsedSeconds)}. Click to ${timerRunning ? 'pause' : 'resume'}`}
        >
          {timerRunning ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
          {formatClock(elapsedSeconds)} / 6:00
        </button>
      </div>

      <h1 id="active-problem-title" className="problem-title">
        {problem.title}
      </h1>

      <p className="problem-prompt">{problem.prompt}</p>

      {problem.customFigureDataUrl ? (
        <figure className="diagram-frame">
          <img
            src={problem.customFigureDataUrl}
            alt={`Cropped figure for ${problem.title}`}
            className="custom-figure-img"
          />
        </figure>
      ) : problem.diagramKind !== 'custom' ? (
        <EngineeringDiagram
          kind={problem.diagramKind}
          params={problem.diagramParams}
          title={problem.title}
        />
      ) : null}

      <div className="problem-find-bar">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
          <Target size={15} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
          Find: {problem.findLabel}
        </span>
        <span className="mono" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
          {problem.findSymbol}
          {problem.targetUnit ? ` (${problem.targetUnit.replaceAll('Btuhr', 'Btu/hr')})` : ''}
        </span>
      </div>

      {showGivenChips && problem.givens.length > 0 && (
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--color-text-muted)',
              marginBottom: '0.4rem',
            }}
          >
            Extracted Givens (tap to insert)
          </div>
          <div className="givens-grid">
            {problem.givens.map((g) => (
              <button
                key={g.symbol}
                type="button"
                className="given-chip"
                onClick={() => onInsertGiven(g)}
                title={`${g.label} — tap to insert ${g.symbol}`}
              >
                <span className="given-sym">{g.symbol}</span>
                <span className="given-val">
                  {g.value} {g.unit.replaceAll('Btuhr', 'Btu/hr')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {problem.choices && problem.choices.length > 0 && (
        <details className="disclosure">
          <summary>Show Multiple-Choice Options ({problem.choices.length})</summary>
          <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {problem.choices.map((c) => (
              <li key={c.label}>
                <strong>({c.label})</strong> {c.text}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
