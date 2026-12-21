import { useMemo, useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { evaluateWorksheet } from '../../engine/calculator';
import type { ProblemGiven } from '../../problems/types';

interface ScratchpadEditorProps {
  text: string;
  givens: ProblemGiven[];
  showQuickTokens: boolean;
  showDimensionChecks: boolean;
  targetUnitHint?: string;
  onChangeText: (next: string) => void;
  onCopyResultToAnswer?: (val: string) => void;
}

const QUICK_OPERATORS = [' = ', ' * ', ' / ', ' + ', ' - ', '^2', 'sqrt()', 'pi', ' to '];
const QUICK_UNITS = ['in', 'ft', 'mm', 'm', 'psi', 'ksi', 'kPa', 'MPa', 'lbf', 'kip', 'hp', 'kW', 'cfm', 'gpm', 'dF', 'dC'];

export function ScratchpadEditor({
  text,
  givens,
  showQuickTokens,
  showDimensionChecks,
  targetUnitHint,
  onChangeText,
  onCopyResultToAnswer,
}: ScratchpadEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const seedMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const g of givens) {
      map[g.symbol] = g.seedExpr;
    }
    return map;
  }, [givens]);

  const evaluation = useMemo(() => {
    const lines = text.split('\n');
    return evaluateWorksheet(lines, seedMap);
  }, [text, seedMap]);

  function insertToken(token: string) {
    const el = textareaRef.current;
    if (!el) {
      onChangeText(text ? `${text}${token}` : token);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const next = text.slice(0, start) + token + text.slice(end);
    onChangeText(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = token === 'sqrt()' ? start + 5 : start + token.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <label
          htmlFor="calc-scratchpad"
          style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-text-secondary)' }}
        >
          Unit-Aware Scratchpad
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          {targetUnitHint && (
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: '0.74rem' }}
              onClick={() => insertToken(` to ${targetUnitHint}`)}
            >
              + to {targetUnitHint.replaceAll('Btuhr', 'Btu/hr')}
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onChangeText('')}
            aria-label="Clear scratchpad"
            title="Clear scratchpad"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {showQuickTokens && (
        <div className="token-strip" aria-label="Quick insert variables and operators">
          {givens.map((g) => (
            <button
              key={g.symbol}
              type="button"
              className="token-btn is-given"
              onClick={() => insertToken(g.symbol)}
            >
              {g.symbol}
            </button>
          ))}
          {QUICK_OPERATORS.map((op) => (
            <button
              key={op}
              type="button"
              className="token-btn"
              onClick={() => insertToken(op)}
            >
              {op.trim() || op}
            </button>
          ))}
          {QUICK_UNITS.map((u) => (
            <button
              key={u}
              type="button"
              className="token-btn"
              onClick={() => insertToken(` ${u}`)}
            >
              {u}
            </button>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        id="calc-scratchpad"
        className="worksheet-editor"
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        placeholder={`# One expression per line, e.g.\nA_sec = b_w * h_d to in^2\nsigma = F_load / A_sec to ksi`}
        value={text}
        onChange={(e) => onChangeText(e.target.value)}
      />

      {evaluation.lines.some((l) => l.status === 'ok' || l.status === 'error') && (
        <div className="worksheet-results" aria-live="polite">
          {evaluation.lines
            .filter((l) => l.status === 'ok' || l.status === 'error')
            .map((line) => (
              <div
                key={line.lineNumber}
                className={`calc-row ${line.status === 'error' ? 'is-error' : ''}`}
              >
                {line.status === 'ok' ? (
                  <>
                    <span style={{ color: 'var(--color-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      L{line.lineNumber}: {line.variableName ? <strong>{line.variableName}</strong> : line.raw.trim()}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="calc-val"
                        style={{ padding: 0, minBlockSize: 'auto', fontSize: 'inherit' }}
                        onClick={() =>
                          line.formattedValue && onCopyResultToAnswer?.(line.formattedValue)
                        }
                        title="Tap to copy this value into Final Answer"
                      >
                        = {line.formattedValue}
                      </button>
                      {showDimensionChecks && line.dimensionLabel && (
                        <span className="calc-dim">{line.dimensionLabel}</span>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <span style={{ fontWeight: 600 }}>
                      Line {line.lineNumber}: {line.diagnostic?.message}
                    </span>
                    {line.diagnostic?.suggestion && (
                      <span className="calc-diag">{line.diagnostic.suggestion}</span>
                    )}
                  </>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
