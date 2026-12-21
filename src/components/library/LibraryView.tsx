import { useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import type { AttemptRecord, CustomProblemRecord } from '../../storage/adapter';

interface LibraryViewProps {
  customProblems: CustomProblemRecord[];
  attempts: AttemptRecord[];
  onOpenNewProblem: () => void;
  onOpenCustomProblem: (rec: CustomProblemRecord) => void;
  onDeleteCustomProblem: (id: string) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<string>;
}

export function LibraryView({
  customProblems,
  attempts,
  onOpenNewProblem,
  onOpenCustomProblem,
  onDeleteCustomProblem,
  onExportBackup,
  onImportBackup,
}: LibraryViewProps) {
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <div className="card">
        <div className="problem-meta-row">
          <div>
            <h1 className="problem-title">Study Library &amp; Backup</h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              Manage custom problems, review recent attempts, and transfer study progress across devices.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={onOpenNewProblem}>
            <Plus size={15} aria-hidden="true" />
            New Problem
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="btn-secondary" onClick={() => void onExportBackup()}>
            <Download size={14} aria-hidden="true" />
            Export Study Backup (JSON)
          </button>
          <label className="btn-secondary" style={{ cursor: 'pointer' }} htmlFor="backup-import">
            <Upload size={14} aria-hidden="true" />
            Import Backup
            <input
              id="backup-import"
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void onImportBackup(file)
                  .then((msg) => setBackupStatus(msg))
                  .catch((err) => setBackupStatus(`Import failed: ${err instanceof Error ? err.message : 'Invalid file'}`));
                e.target.value = '';
              }}
            />
          </label>
          {backupStatus && (
            <span style={{ fontSize: '0.8rem', color: 'var(--color-success)' }}>{backupStatus}</span>
          )}
        </div>
      </div>

      <div className="library-grid">
        <section className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>
            Custom Problems ({customProblems.length})
          </h2>
          {customProblems.length === 0 ? (
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              No custom problems saved yet. Add one manually or scan a page from your local PDF handbook inside the Reference panel.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {customProblems.map((rec) => (
                <div key={rec.id} className="formula-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.5rem' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.2rem' }}>
                        <span className="badge badge-primary">
                          {rec.examId} · {rec.subtopicCode}
                        </span>
                        <span className="badge">{rec.sourceTag}</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{rec.title}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '0.78rem' }}
                        onClick={() => onOpenCustomProblem(rec)}
                      >
                        Solve
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Delete ${rec.title}`}
                        onClick={() => onDeleteCustomProblem(rec.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>
            Recent Attempts ({attempts.length})
          </h2>
          {attempts.length === 0 ? (
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
              Completed checks appear here to track accuracy and spot recurring unit slips.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Result</th>
                    <th>Answer</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.slice(0, 15).map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{a.title}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                          {a.examId} · {new Date(a.timestamp).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${a.passed ? 'badge-success' : 'badge-danger'}`}>
                          {a.passed ? 'Pass' : a.errorCategory ?? 'Miss'}
                        </span>
                      </td>
                      <td className="mono">{a.submittedAnswer || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
