import { useMemo, useState } from 'react';
import { ArrowRightLeft, Copy, X } from 'lucide-react';
import {
  ENGINEERING_CONSTANTS,
  FORMULA_LIBRARY,
  UNIT_CONVERTER_GROUPS,
} from '../../data/formulaLibrary';
import type { ExamId } from '../../data/nceesTaxonomy';
import type { ParsedProblemDraft } from '../../engine/pdfProblemParser';
import { convertUnit, formatEngineeringNumber } from '../../engine/units';
import { MathFormula } from '../common/MathFormula';
import { LocalPdfViewer } from './LocalPdfViewer';

export type ReferenceTab = 'equations' | 'converter' | 'pdfs';

interface ReferenceContentProps {
  activeExamId: ExamId;
  activeTab: ReferenceTab;
  onChangeTab: (tab: ReferenceTab) => void;
  onInsertFormula: (template: string) => void;
  onImportFromPdf: (draft: ParsedProblemDraft, figureDataUrl?: string, sourceName?: string) => void;
  onClose?: () => void;
}

export function ReferenceContent({
  activeExamId,
  activeTab,
  onChangeTab,
  onInsertFormula,
  onImportFromPdf,
  onClose,
}: ReferenceContentProps) {
  const [query, setQuery] = useState('');
  const [showAllExams, setShowAllExams] = useState(false);

  // Unit converter state
  const [groupId, setGroupId] = useState(UNIT_CONVERTER_GROUPS[0].id);
  const group = UNIT_CONVERTER_GROUPS.find((g) => g.id === groupId) ?? UNIT_CONVERTER_GROUPS[0];
  const [convVal, setConvVal] = useState(group.defaultValue);
  const [fromUnit, setFromUnit] = useState(group.defaultFrom);
  const [toUnit, setToUnit] = useState(group.defaultTo);

  const convertedText = useMemo(() => {
    const n = Number(convVal);
    if (!Number.isFinite(n)) return '—';
    try {
      const res = convertUnit(n, fromUnit, toUnit);
      return `${formatEngineeringNumber(res)} ${toUnit.replaceAll('Btu_hr', 'Btu/hr').replaceAll('ton_ref', 'ton ref.')}`;
    } catch {
      return 'Incompatible units';
    }
  }, [convVal, fromUnit, toUnit]);

  const filteredFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FORMULA_LIBRARY.filter((f) => {
      if (!showAllExams && !f.examIds.includes(activeExamId)) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.examTip.toLowerCase().includes(q)
      );
    });
  }, [activeExamId, query, showAllExams]);

  function selectGroup(nextId: string) {
    setGroupId(nextId);
    const next = UNIT_CONVERTER_GROUPS.find((g) => g.id === nextId);
    if (next) {
      setConvVal(next.defaultValue);
      setFromUnit(next.defaultFrom);
      setToUnit(next.defaultTo);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div className="dialog-header">
        <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>Reference &amp; Tools</div>
        {onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close reference panel">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="dialog-body">
        <div className="ref-tabs" role="tablist" aria-label="Reference tools">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'equations'}
            className={`pane-tab ${activeTab === 'equations' ? 'is-active' : ''}`}
            style={{ fontSize: '0.78rem', padding: '0.35rem' }}
            onClick={() => onChangeTab('equations')}
          >
            Equations
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'converter'}
            className={`pane-tab ${activeTab === 'converter' ? 'is-active' : ''}`}
            style={{ fontSize: '0.78rem', padding: '0.35rem' }}
            onClick={() => onChangeTab('converter')}
          >
            Units
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pdfs'}
            className={`pane-tab ${activeTab === 'pdfs' ? 'is-active' : ''}`}
            style={{ fontSize: '0.78rem', padding: '0.35rem' }}
            onClick={() => onChangeTab('pdfs')}
          >
            My PDFs
          </button>
        </div>

        {activeTab === 'equations' && (
          <>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <input
                type="search"
                className="search-input"
                placeholder={`Search ${showAllExams ? 'all' : activeExamId} equations…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                className={`chip ${showAllExams ? 'is-active' : ''}`}
                onClick={() => setShowAllExams((v) => !v)}
              >
                {showAllExams ? 'All' : activeExamId}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {filteredFormulas.map((f) => (
                <div key={f.id} className="formula-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.4rem' }}>
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{f.title}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                        {f.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: '0.72rem', padding: '0.2rem 0.45rem' }}
                      onClick={() => onInsertFormula(f.scratchpadTemplate)}
                      title="Insert into scratchpad"
                    >
                      <Copy size={12} aria-hidden="true" /> Insert
                    </button>
                  </div>
                  <MathFormula latex={f.latex} displayMode />
                  <p style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                    {f.examTip}
                  </p>
                </div>
              ))}
              {filteredFormulas.length === 0 && (
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  No equations matched &ldquo;{query}&rdquo;.
                </p>
              )}
            </div>
          </>
        )}

        {activeTab === 'converter' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="formula-card">
              <div className="form-field">
                <label htmlFor="conv-group">Quantity</label>
                <select
                  id="conv-group"
                  className="select-input"
                  value={groupId}
                  onChange={(e) => selectGroup(e.target.value)}
                >
                  {UNIT_CONVERTER_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="conv-val">Value</label>
                <input
                  id="conv-val"
                  type="text"
                  inputMode="decimal"
                  className="text-input mono"
                  value={convVal}
                  onChange={(e) => setConvVal(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="conv-from">From</label>
                  <select
                    id="conv-from"
                    className="select-input"
                    value={fromUnit}
                    onChange={(e) => setFromUnit(e.target.value)}
                  >
                    {group.units.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="conv-to">To</label>
                  <select
                    id="conv-to"
                    className="select-input"
                    value={toUnit}
                    onChange={(e) => setToUnit(e.target.value)}
                  >
                    {group.units.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    const tmp = fromUnit;
                    setFromUnit(toUnit);
                    setToUnit(tmp);
                  }}
                >
                  <ArrowRightLeft size={13} aria-hidden="true" /> Swap
                </button>
                <span
                  className="mono"
                  style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--color-primary)' }}
                >
                  {convertedText}
                </span>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                Quick Constants
              </h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Const</th>
                    <th>SI</th>
                    <th>USCS</th>
                  </tr>
                </thead>
                <tbody>
                  {ENGINEERING_CONSTANTS.map((c) => (
                    <tr key={c.name}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.symbol}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                          {c.name}
                        </div>
                      </td>
                      <td className="mono">{c.siValue}</td>
                      <td className="mono">{c.uscsValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'pdfs' && (
          <LocalPdfViewer onImportFromPdf={onImportFromPdf} />
        )}
      </div>
    </div>
  );
}
