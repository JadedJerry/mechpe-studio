import { Sparkles } from 'lucide-react';
import {
  SCAFFOLD_LEVELS,
  type AdaptiveDecision,
  type AutoAdaptMode,
  type ScaffoldLevel,
} from '../../engine/adaptiveEvaluator';

interface ScaffoldingSliderProps {
  decision: AdaptiveDecision;
  autoAdaptMode: AutoAdaptMode;
  onChangeLevel: (level: ScaffoldLevel) => void;
  onChangeMode: (mode: AutoAdaptMode) => void;
  onAcceptSuggestion: (level: ScaffoldLevel) => void;
}

export function ScaffoldingSlider({
  decision,
  autoAdaptMode,
  onChangeLevel,
  onChangeMode,
  onAcceptSuggestion,
}: ScaffoldingSliderProps) {
  const activeMeta = SCAFFOLD_LEVELS[decision.effectiveLevel];

  return (
    <section className="scaffold-panel" aria-label="Study comfort and guidance slider">
      <div className="scaffold-header">
        <div className="scaffold-title">
          <Sparkles size={15} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
          <span>Support Level:</span>
          <span className="badge badge-primary">{activeMeta.label}</span>
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>Adaptive:</span>
          <select
            className="scaffold-mode-select"
            value={autoAdaptMode}
            onChange={(e) => onChangeMode(e.target.value as AutoAdaptMode)}
            aria-label="Adaptive guidance mode"
          >
            <option value="auto">Auto</option>
            <option value="suggest">Suggest</option>
            <option value="manual">Manual Lock</option>
          </select>
        </label>
      </div>

      <label htmlFor="scaffolding-range" className="sr-only">
        Adjust guidance level from Exam Cold to Coached
      </label>
      <input
        id="scaffolding-range"
        type="range"
        min={0}
        max={3}
        step={1}
        value={decision.effectiveLevel}
        onChange={(e) => onChangeLevel(Number(e.target.value) as ScaffoldLevel)}
        className="scaffold-range"
        aria-valuetext={activeMeta.label}
      />

      <div className="scaffold-stops" role="group" aria-label="Quick select support tier">
        {SCAFFOLD_LEVELS.map((tier) => (
          <button
            key={tier.level}
            type="button"
            className={`scaffold-stop ${decision.effectiveLevel === tier.level ? 'is-active' : ''}`}
            onClick={() => onChangeLevel(tier.level)}
          >
            {tier.shortLabel}
          </button>
        ))}
      </div>

      <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
        {activeMeta.description}
      </p>

      {decision.reason && (
        <div className="scaffold-banner" role="status">
          <span>{decision.reason}</span>
          {decision.suggestedLevel !== undefined && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.55rem' }}
              onClick={() => onAcceptSuggestion(decision.suggestedLevel!)}
            >
              Switch to {SCAFFOLD_LEVELS[decision.suggestedLevel].shortLabel}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
