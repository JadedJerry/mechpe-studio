import { BookOpen, FolderOpen, Layers, Moon, PenLine, Sun } from 'lucide-react';
import { EXAM_LIST, EXAM_SPECS, type ExamId } from '../../data/nceesTaxonomy';
import type { ThemePreference } from '../../storage/adapter';

export type AppView = 'study' | 'topics' | 'equations' | 'library';

interface ExamHeaderProps {
  activeExamId: ExamId;
  activeView: AppView;
  theme: ThemePreference;
  onSelectExam: (examId: ExamId) => void;
  onSelectView: (view: AppView) => void;
  onCycleTheme: () => void;
  onOpenReference: () => void;
}

export function ExamHeader({
  activeExamId,
  activeView,
  theme,
  onSelectExam,
  onSelectView,
  onCycleTheme,
  onOpenReference,
}: ExamHeaderProps) {
  const activeExam = EXAM_SPECS[activeExamId];

  const themeIcon =
    theme === 'dark' ? (
      <Moon size={17} aria-hidden="true" />
    ) : (
      <Sun size={17} aria-hidden="true" />
    );

  return (
    <header className="top-header">
      <div className="brand-group">
        <img
          src="./favicon.svg"
          alt=""
          className="brand-mark"
          width={28}
          height={28}
        />
        <div>
          <div className="brand-title">MechPE Bench</div>
        </div>
        <span className="brand-sub">Oct 2025 NCEES</span>
      </div>

      <div className="exam-switcher" role="tablist" aria-label="PE Mechanical Exam Discipline">
        {EXAM_LIST.map((exam) => (
          <button
            key={exam.id}
            type="button"
            role="tab"
            aria-selected={activeExamId === exam.id}
            className={`exam-pill ${activeExamId === exam.id ? 'is-active' : ''}`}
            onClick={() => onSelectExam(exam.id)}
            title={`${exam.name} (Alt+${exam.id === 'MDM' ? 1 : exam.id === 'TFS' ? 2 : 3})`}
          >
            {exam.id}
          </button>
        ))}
      </div>

      <nav className="desktop-nav-tabs" aria-label="Primary views">
        <button
          type="button"
          className={`btn-ghost ${activeView === 'study' ? 'is-active' : ''}`}
          onClick={() => onSelectView('study')}
        >
          <PenLine size={15} aria-hidden="true" />
          Study
        </button>
        <button
          type="button"
          className={`btn-ghost ${activeView === 'topics' ? 'is-active' : ''}`}
          onClick={() => onSelectView('topics')}
        >
          <Layers size={15} aria-hidden="true" />
          Topics
        </button>
        <button
          type="button"
          className={`btn-ghost ${activeView === 'library' ? 'is-active' : ''}`}
          onClick={() => onSelectView('library')}
        >
          <FolderOpen size={15} aria-hidden="true" />
          Library
        </button>
      </nav>

      <div className="header-actions">
        <span
          className={`unit-policy-badge ${activeExam.unitPolicy === 'USCS_ONLY' ? 'is-uscs-only' : ''}`}
          title={
            activeExam.unitPolicy === 'USCS_ONLY'
              ? 'HVAC & Refrigeration uses USCS units exclusively per October 2025 NCEES spec'
              : 'Exam uses both SI and USCS units'
          }
        >
          {activeExam.unitPolicy === 'USCS_ONLY' ? 'USCS' : 'SI/US'}
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={onCycleTheme}
          aria-label={`Theme: ${theme}. Click to switch theme`}
          title={`Theme: ${theme}`}
        >
          {themeIcon}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenReference}
          aria-label="Open formula reference, unit converter, and PDF handbooks"
          title="Reference & PDFs"
        >
          <BookOpen size={18} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
