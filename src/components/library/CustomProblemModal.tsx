import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { EXAM_LIST, EXAM_SPECS, type ExamId } from '../../data/nceesTaxonomy';
import type { ParsedProblemDraft } from '../../engine/pdfProblemParser';
import type { CustomProblemRecord } from '../../storage/adapter';

interface CustomProblemModalProps {
  open: boolean;
  defaultExamId: ExamId;
  initialDraft?: {
    parsed: ParsedProblemDraft;
    figureDataUrl?: string;
    sourceName?: string;
  } | null;
  onClose: () => void;
  onSave: (record: CustomProblemRecord) => void;
}

export function CustomProblemModal({
  open,
  defaultExamId,
  initialDraft,
  onClose,
  onSave,
}: CustomProblemModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [examId, setExamId] = useState<ExamId>(defaultExamId);
  const [areaId, setAreaId] = useState(EXAM_SPECS[defaultExamId].knowledgeAreas[0].id);
  const [title, setTitle] = useState('');
  const [sourceTag, setSourceTag] = useState('');
  const [prompt, setPrompt] = useState('');
  const [findLabel, setFindLabel] = useState('Required Value');
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('');
  const [solutionNotes, setSolutionNotes] = useState('');
  const [figureDataUrl, setFigureDataUrl] = useState<string | undefined>();
  const [givens, setGivens] = useState<Array<{ symbol: string; label: string; value: string; unit: string }>>([]);
  const [choices, setChoices] = useState<Array<{ label: string; text: string }>>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (initialDraft) {
        setTitle(initialDraft.parsed.title);
        setPrompt(initialDraft.parsed.prompt);
        setGivens(initialDraft.parsed.givens);
        setChoices(initialDraft.parsed.choices);
        setTargetUnit(initialDraft.parsed.guessedUnit);
        setSourceTag(initialDraft.sourceName ?? 'Imported PDF');
        setFigureDataUrl(initialDraft.figureDataUrl);
      } else {
        setExamId(defaultExamId);
        setAreaId(EXAM_SPECS[defaultExamId].knowledgeAreas[0].id);
        setTitle('');
        setSourceTag('');
        setPrompt('');
        setFindLabel('Required Value');
        setTargetValue('');
        setTargetUnit('');
        setSolutionNotes('');
        setFigureDataUrl(undefined);
        setGivens([{ symbol: 'F_1', label: 'Load', value: '', unit: 'lbf' }]);
        setChoices([]);
      }
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialDraft, defaultExamId]);

  const exam = EXAM_SPECS[examId];
  const area = exam.knowledgeAreas.find((a) => a.id === areaId) ?? exam.knowledgeAreas[0];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    const numericTarget = targetValue.trim() ? Number(targetValue.replaceAll(',', '')) : undefined;
    const sub = area.subtopics[0];
    const now = Date.now();
    onSave({
      id: `custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
      examId,
      knowledgeAreaId: area.id,
      subtopicId: sub.id,
      subtopicCode: sub.code,
      conceptTags: area.conceptTags,
      title: title.trim(),
      sourceTag: sourceTag.trim() || 'Custom Entry',
      prompt: prompt.trim(),
      findLabel: findLabel.trim() || 'Result',
      targetValue: numericTarget !== undefined && Number.isFinite(numericTarget) ? numericTarget : undefined,
      targetUnit: targetUnit.trim(),
      givens: givens.filter((g) => g.symbol.trim() && g.value.trim()),
      choices,
      solutionNotes: solutionNotes.trim() || undefined,
      figureDataUrl,
      createdAt: now,
      updatedAt: now,
    });
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-label="Add Custom PE Problem"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>
          {initialDraft ? 'Review Imported Problem' : 'New Custom Study Problem'}
        </h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form className="dialog-body" onSubmit={handleSubmit}>
        {figureDataUrl && (
          <img src={figureDataUrl} alt="Attached figure" className="custom-figure-img" />
        )}

        <div className="form-row-2">
          <label className="form-field">
            Exam
            <select
              className="select-input"
              value={examId}
              onChange={(e) => {
                const next = e.target.value as ExamId;
                setExamId(next);
                setAreaId(EXAM_SPECS[next].knowledgeAreas[0].id);
              }}
            >
              {EXAM_LIST.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.id} — {ex.shortName}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Knowledge Area
            <select
              className="select-input"
              value={area.id}
              onChange={(e) => setAreaId(e.target.value)}
            >
              {exam.knowledgeAreas.map((ka) => (
                <option key={ka.id} value={ka.id}>
                  {ka.romanNumeral}. {ka.shortTitle}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row-2">
          <label className="form-field">
            Problem Title
            <input
              type="text"
              required
              className="text-input"
              placeholder="e.g. Chiller Condenser Flow"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="form-field">
            Source Reference
            <input
              type="text"
              className="text-input"
              placeholder="e.g. NCEES Practice #14"
              value={sourceTag}
              onChange={(e) => setSourceTag(e.target.value)}
            />
          </label>
        </div>

        <label className="form-field">
          Problem Statement
          <textarea
            required
            rows={4}
            className="text-area"
            placeholder="Paste or type the problem statement…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </label>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Givens (Variable Chips)</span>
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: '0.76rem' }}
              onClick={() =>
                setGivens((prev) => [
                  ...prev,
                  { symbol: `x_${prev.length + 1}`, label: '', value: '', unit: '' },
                ])
              }
            >
              <Plus size={13} aria-hidden="true" /> Add Given
            </button>
          </div>
          {givens.map((g, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '88px 1fr 78px auto', gap: '0.35rem', alignItems: 'center' }}>
              <input
                className="text-input mono"
                placeholder="Sym"
                value={g.symbol}
                onChange={(e) =>
                  setGivens((prev) => prev.map((row, idx) => (idx === i ? { ...row, symbol: e.target.value } : row)))
                }
              />
              <input
                className="text-input mono"
                placeholder="Value"
                value={g.value}
                onChange={(e) =>
                  setGivens((prev) => prev.map((row, idx) => (idx === i ? { ...row, value: e.target.value } : row)))
                }
              />
              <input
                className="text-input mono"
                placeholder="Unit"
                value={g.unit}
                onChange={(e) =>
                  setGivens((prev) => prev.map((row, idx) => (idx === i ? { ...row, unit: e.target.value } : row)))
                }
              />
              <button
                type="button"
                className="icon-btn"
                aria-label="Remove given"
                onClick={() => setGivens((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="form-row-2">
          <label className="form-field">
            Expected Answer (optional)
            <input
              type="text"
              inputMode="decimal"
              className="text-input mono"
              placeholder="e.g. 42.5"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
            />
          </label>
          <label className="form-field">
            Target Unit (optional)
            <input
              type="text"
              className="text-input mono"
              placeholder="e.g. ksi, gpm, hp"
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value)}
            />
          </label>
        </div>

        <label className="form-field">
          Solution Notes / Key Equations (optional)
          <textarea
            rows={2}
            className="text-area mono"
            placeholder="Optional equation lines or book solution page notes…"
            value={solutionNotes}
            onChange={(e) => setSolutionNotes(e.target.value)}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Save Problem
          </button>
        </div>
      </form>
    </dialog>
  );
}
