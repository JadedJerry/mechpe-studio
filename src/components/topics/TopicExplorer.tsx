import { EXAM_SPECS, type ExamId } from '../../data/nceesTaxonomy';
import { SCAFFOLD_LEVELS, type SubtopicMastery } from '../../engine/adaptiveEvaluator';
import { ALL_PROBLEM_TEMPLATES } from '../../problems';

interface TopicExplorerProps {
  activeExamId: ExamId;
  masteryMap: Record<string, SubtopicMastery>;
  onDrillArea: (examId: ExamId, areaId: string) => void;
  onDrillSubtopic: (examId: ExamId, areaId: string, subtopicId: string) => void;
}

export function TopicExplorer({
  activeExamId,
  masteryMap,
  onDrillArea,
  onDrillSubtopic,
}: TopicExplorerProps) {
  const exam = EXAM_SPECS[activeExamId];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <div className="card">
        <div className="problem-meta-row">
          <div>
            <h1 className="problem-title">{exam.name}</h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: '0.2rem' }}>
              {exam.effectiveDate} Specification · {exam.totalQuestions} questions · {exam.examHours} hr exam · {exam.defaultCondition}
            </p>
          </div>
          <span className={`unit-policy-badge ${exam.unitPolicy === 'USCS_ONLY' ? 'is-uscs-only' : ''}`}>
            {exam.unitPolicy === 'USCS_ONLY' ? 'USCS Only' : 'SI & USCS'}
          </span>
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>{exam.description}</p>
      </div>

      <div className="topics-grid">
        {exam.knowledgeAreas.map((area) => {
          const areaTemplates = ALL_PROBLEM_TEMPLATES.filter((t) => t.knowledgeAreaId === area.id);
          const subtopicStats = area.subtopics.map((s) => masteryMap[s.id]).filter(Boolean);
          const passed = subtopicStats.reduce((sum, m) => sum + m.totalPassed, 0);
          const total = subtopicStats.reduce((sum, m) => sum + m.totalAttempts, 0);
          const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

          return (
            <section key={area.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.5rem' }}>
                <div>
                  <span className="badge badge-primary">
                    {area.questionRange[0]}–{area.questionRange[1]} questions
                  </span>
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, marginTop: '0.35rem' }}>
                    {area.romanNumeral}. {area.title}
                  </h2>
                </div>
                {areaTemplates.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem' }}
                    onClick={() => onDrillArea(exam.id, area.id)}
                  >
                    Drill ({areaTemplates.length})
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                  <span>Accuracy</span>
                  <span className="mono">{total > 0 ? `${pct}% (${passed}/${total})` : 'Not started'}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {area.subtopics.map((sub) => {
                  const m = masteryMap[sub.id];
                  const hasTemplates = areaTemplates.some((t) => t.subtopicId === sub.id);
                  const levelLabel = m ? SCAFFOLD_LEVELS[m.recommendedLevel].shortLabel : 'Assisted';
                  return (
                    <li
                      key={sub.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.4rem',
                        fontSize: '0.8rem',
                        padding: '0.3rem 0.45rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--color-inset)',
                      }}
                    >
                      <span>
                        <strong className="mono" style={{ marginRight: '0.35rem', color: 'var(--color-primary)' }}>
                          {sub.code}
                        </strong>
                        {sub.title}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                        {m && (
                          <span className="badge" style={{ fontSize: '0.68rem' }}>
                            {levelLabel}
                          </span>
                        )}
                        {hasTemplates && (
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ fontSize: '0.72rem', padding: '0.15rem 0.4rem', minBlockSize: 'auto' }}
                            onClick={() => onDrillSubtopic(exam.id, area.id, sub.id)}
                          >
                            Open
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
