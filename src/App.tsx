import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FolderOpen, Layers, PenLine } from 'lucide-react';
import { CONCEPT_TAGS, EXAM_SPECS, getSubtopicById, type ConceptTag, type ExamId } from './data/nceesTaxonomy';
import {
  computeAdaptiveDecision,
  recordSubtopicOutcome,
  type AutoAdaptMode,
  type ScaffoldLevel,
  type SubtopicMastery,
} from './engine/adaptiveEvaluator';
import { checkEngineeringAnswer, type AnswerCheckResult } from './engine/answerChecker';
import type { ParsedProblemDraft } from './engine/pdfProblemParser';
import { ALL_PROBLEM_TEMPLATES, instantiateProblem } from './problems';
import type { GeneratedProblemInstance, ProblemGiven } from './problems/types';
import {
  DEFAULT_USER_SETTINGS,
  type AttemptRecord,
  type CustomProblemRecord,
  type DraftWorkspace,
  type ThemePreference,
  type UserSettings,
} from './storage/adapter';
import { createStorageAdapter } from './storage/cloudStub';
import { CustomProblemModal } from './components/library/CustomProblemModal';
import { LibraryView } from './components/library/LibraryView';
import { ExamHeader, type AppView } from './components/navigation/ExamHeader';
import { SubsetStrip } from './components/navigation/SubsetStrip';
import { ProblemCard } from './components/problem/ProblemCard';
import { ReferenceContent, type ReferenceTab } from './components/reference/ReferenceDrawer';
import { TopicExplorer } from './components/topics/TopicExplorer';
import { HybridWorkbench } from './components/workbench/HybridWorkbench';

function customRecordToInstance(rec: CustomProblemRecord): GeneratedProblemInstance {
  return {
    instanceKey: `custom:${rec.id}`,
    templateId: rec.id,
    seed: 0,
    isCustom: true,
    examId: rec.examId,
    knowledgeAreaId: rec.knowledgeAreaId,
    subtopicId: rec.subtopicId,
    subtopicCode: rec.subtopicCode,
    conceptTags: rec.conceptTags,
    unitSystem: rec.examId === 'HVACR' ? 'USCS' : 'USCS',
    difficulty: 'Standard',
    title: rec.title,
    sourceTag: rec.sourceTag,
    prompt: rec.prompt,
    findLabel: rec.findLabel,
    findSymbol: rec.findLabel,
    targetValue: rec.targetValue ?? 0,
    targetUnit: rec.targetUnit,
    tolerancePct: 1.5,
    givens: rec.givens.map((g) => ({
      symbol: g.symbol,
      label: g.label || g.symbol,
      value: g.value,
      unit: g.unit,
      seedExpr: `${g.value} ${g.unit}`.trim(),
    })),
    formulaOptions: [],
    steps: [],
    solutionLines: rec.solutionNotes ? rec.solutionNotes.split('\n') : [],
    solutionSummaryLatex: '',
    coachedNotes: rec.sourceTag ? [`Source: ${rec.sourceTag}`] : [],
    diagramKind: 'custom',
    diagramParams: {},
    customFigureDataUrl: rec.figureDataUrl,
    choices: rec.choices,
    hasAnswerKey: rec.targetValue !== undefined && Number.isFinite(rec.targetValue),
  };
}

export function App() {
  const storageRef = useRef(createStorageAdapter());
  const drawerRef = useRef<HTMLDialogElement | null>(null);

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [activeView, setActiveView] = useState<AppView>('study');
  const [mobilePane, setMobilePane] = useState<'problem' | 'workbench'>('problem');
  const [activeAreaId, setActiveAreaId] = useState<string | null>(null);
  const [activeConceptTag, setActiveConceptTag] = useState<ConceptTag | null>(null);
  const [activeProblemId, setActiveProblemId] = useState<string>(ALL_PROBLEM_TEMPLATES[0].id);
  const [seeds, setSeeds] = useState<Record<string, number>>({});

  const [customProblems, setCustomProblems] = useState<CustomProblemRecord[]>([]);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [masteryMap, setMasteryMap] = useState<Record<string, SubtopicMastery>>({});
  const [draftsMap, setDraftsMap] = useState<Record<string, DraftWorkspace>>({});
  const [lastCheck, setLastCheck] = useState<AnswerCheckResult | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  // Reference drawer & modal state
  const [refTab, setRefTab] = useState<ReferenceTab>('equations');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [pendingPdfDraft, setPendingPdfDraft] = useState<{
    parsed: ParsedProblemDraft;
    figureDataUrl?: string;
    sourceName?: string;
  } | null>(null);

  // Hydrate persisted state from local storage adapter
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const store = storageRef.current;
        await store.init();
        const [loadedSettings, loadedAttempts, loadedMastery, loadedDrafts, loadedCustom] =
          await Promise.all([
            store.getSettings(),
            store.listAttempts(200),
            store.listTopicMastery(),
            store.listDrafts(),
            store.listCustomProblems(),
          ]);
        if (!active) return;
        setSettings(loadedSettings);
        setAttempts(loadedAttempts);
        setMasteryMap(Object.fromEntries(loadedMastery.map((m) => [m.subtopicId, m])));
        setDraftsMap(Object.fromEntries(loadedDrafts.map((d) => [d.problemInstanceKey, d])));
        setCustomProblems(loadedCustom);
        const firstForExam = ALL_PROBLEM_TEMPLATES.find((t) => t.examId === loadedSettings.activeExamId);
        if (firstForExam) setActiveProblemId(firstForExam.id);
      } catch (err) {
        console.error('Storage initialization warning:', err);
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Apply explicit theme override on :root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', settings.theme);
    }
  }, [settings.theme]);

  // Native <dialog> open/close synchronization for slide-over Reference Drawer
  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  // Combine parameterized + custom problems under active exam/subset/concept filter
  const visibleProblems = useMemo(() => {
    const builtIns = ALL_PROBLEM_TEMPLATES.map((t) => instantiateProblem(t, seeds[t.id] ?? 101));
    const customs = customProblems.map(customRecordToInstance);
    const pool = [...customs, ...builtIns];

    const filtered = pool.filter((p) => {
      if (activeConceptTag) return p.conceptTags.includes(activeConceptTag);
      if (p.examId !== settings.activeExamId) return false;
      if (activeAreaId && p.knowledgeAreaId !== activeAreaId) return false;
      return true;
    });
    return filtered.length > 0 ? filtered : builtIns.filter((p) => p.examId === settings.activeExamId);
  }, [settings.activeExamId, activeAreaId, activeConceptTag, customProblems, seeds]);

  const activeProblemIndex = Math.max(
    0,
    visibleProblems.findIndex((p) => p.templateId === activeProblemId)
  );
  const activeProblem = visibleProblems[activeProblemIndex] ?? visibleProblems[0];

  const activeDraft: DraftWorkspace = draftsMap[activeProblem.instanceKey] ?? {
    problemInstanceKey: activeProblem.instanceKey,
    examId: activeProblem.examId,
    scratchpadText: '',
    stepInputs: {},
    finalAnswerInput: '',
    wrongAttempts: 0,
    elapsedSeconds: 0,
    updatedAt: Date.now(),
  };

  // Timer tick when actively studying
  useEffect(() => {
    if (!timerRunning || activeView !== 'study') return;
    const id = window.setInterval(() => {
      setDraftsMap((prev) => {
        const cur = prev[activeProblem.instanceKey] ?? activeDraft;
        return {
          ...prev,
          [activeProblem.instanceKey]: {
            ...cur,
            elapsedSeconds: cur.elapsedSeconds + 1,
            updatedAt: Date.now(),
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning, activeView, activeProblem.instanceKey]);

  const persistDraft = useCallback((draft: DraftWorkspace) => {
    setDraftsMap((prev) => ({ ...prev, [draft.problemInstanceKey]: draft }));
    void storageRef.current.saveDraft(draft);
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next: UserSettings = { ...prev, ...patch, updatedAt: Date.now() };
      void storageRef.current.saveSettings(next);
      return next;
    });
  }, []);

  const selectExam = useCallback(
    (examId: ExamId) => {
      setActiveAreaId(null);
      setActiveConceptTag(null);
      setLastCheck(null);
      updateSettings({
        activeExamId: examId,
        preferredUnits: examId === 'HVACR' ? 'USCS' : settings.preferredUnits,
      });
      const first = ALL_PROBLEM_TEMPLATES.find((t) => t.examId === examId);
      if (first) setActiveProblemId(first.id);
    },
    [settings.preferredUnits, updateSettings]
  );

  // Desktop keyboard shortcuts (Alt+1/2/3 to flip exams, / to search equations)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.altKey && e.key === '1') {
        e.preventDefault();
        selectExam('MDM');
      } else if (e.altKey && e.key === '2') {
        e.preventDefault();
        selectExam('TFS');
      } else if (e.altKey && e.key === '3') {
        e.preventDefault();
        selectExam('HVACR');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectExam]);

  const subtopicMeta = getSubtopicById(activeProblem.subtopicId);
  const subtopicMastery = masteryMap[activeProblem.subtopicId];

  const adaptiveDecision = useMemo(
    () =>
      computeAdaptiveDecision({
        subtopicLabel: subtopicMeta?.subtopic.title ?? activeProblem.subtopicCode,
        mastery: subtopicMastery,
        problemWrongAttempts: activeDraft.wrongAttempts,
        baseLevel: settings.baseScaffoldLevel,
        manualOverride: activeDraft.manualLevelOverride,
        autoAdaptMode: settings.autoAdaptMode,
      }),
    [
      subtopicMeta,
      activeProblem.subtopicCode,
      subtopicMastery,
      activeDraft.wrongAttempts,
      activeDraft.manualLevelOverride,
      settings.baseScaffoldLevel,
      settings.autoAdaptMode,
    ]
  );

  function handleCycleTheme() {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const idx = order.indexOf(settings.theme);
    updateSettings({ theme: order[(idx + 1) % order.length] });
  }

  function handleInsertGiven(g: ProblemGiven) {
    const cur = activeDraft.scratchpadText;
    const next = cur ? `${cur}${cur.endsWith(' ') || cur.endsWith('\n') ? '' : ' '}${g.symbol}` : `${g.symbol}`;
    persistDraft({ ...activeDraft, scratchpadText: next });
    if (window.innerWidth < 960) setMobilePane('workbench');
  }

  function handleInsertFormula(template: string) {
    const cur = activeDraft.scratchpadText.trim();
    const next = cur ? `${cur}\n${template}` : template;
    persistDraft({ ...activeDraft, scratchpadText: next });
    setDrawerOpen(false);
    setActiveView('study');
    if (window.innerWidth < 960) setMobilePane('workbench');
  }

  function handleNewNumbers() {
    const nextSeed = Math.floor(Math.random() * 9000) + 100;
    setSeeds((prev) => ({ ...prev, [activeProblem.templateId]: nextSeed }));
    setLastCheck(null);
  }

  function recordOutcomeAndAttempt(
    passed: boolean,
    submittedAnswer: string,
    errorCategory?: AttemptRecord['errorCategory']
  ) {
    const now = Date.now();
    const attemptsUsed = activeDraft.wrongAttempts + 1;
    const updatedMastery = recordSubtopicOutcome(
      masteryMap[activeProblem.subtopicId],
      activeProblem.subtopicId,
      {
        timestamp: now,
        passed,
        attemptsUsed,
        errorCategory,
        scaffoldUsed: adaptiveDecision.effectiveLevel,
      }
    );
    setMasteryMap((prev) => ({ ...prev, [updatedMastery.subtopicId]: updatedMastery }));
    void storageRef.current.saveTopicMastery(updatedMastery);

    const attempt: AttemptRecord = {
      id: `att-${now}-${Math.random().toString(36).slice(2, 6)}`,
      problemInstanceKey: activeProblem.instanceKey,
      templateId: activeProblem.templateId,
      examId: activeProblem.examId,
      knowledgeAreaId: activeProblem.knowledgeAreaId,
      subtopicId: activeProblem.subtopicId,
      title: activeProblem.title,
      passed,
      attemptsUsed,
      scaffoldUsed: adaptiveDecision.effectiveLevel,
      errorCategory,
      submittedAnswer,
      targetFormatted: `${Number(activeProblem.targetValue.toPrecision(4))} ${activeProblem.targetUnit}`,
      timestamp: now,
      updatedAt: now,
    };
    setAttempts((prev) => [attempt, ...prev].slice(0, 200));
    void storageRef.current.saveAttempt(attempt);
  }

  function handleSubmitFinalAnswer() {
    const result = checkEngineeringAnswer(
      activeDraft.finalAnswerInput,
      activeProblem.targetValue,
      activeProblem.targetUnit,
      activeProblem.tolerancePct
    );
    setLastCheck(result);

    if (result.passed) {
      setTimerRunning(false);
      recordOutcomeAndAttempt(true, activeDraft.finalAnswerInput);
    } else {
      const nextWrong = activeDraft.wrongAttempts + 1;
      const shouldClearOverride = settings.autoAdaptMode === 'auto' && nextWrong >= 2;
      persistDraft({
        ...activeDraft,
        wrongAttempts: nextWrong,
        manualLevelOverride: shouldClearOverride ? undefined : activeDraft.manualLevelOverride,
      });
      recordOutcomeAndAttempt(false, activeDraft.finalAnswerInput, result.errorCategory);
    }
  }

  function handleSelfReview(passed: boolean) {
    setLastCheck({
      passed,
      feedbackTitle: passed ? 'Marked Solved' : 'Marked for Review',
      feedbackMessage: passed
        ? 'Logged toward your subtopic progress.'
        : 'Guidance level adjusted if needed on the next attempt.',
    });
    if (!passed) {
      persistDraft({ ...activeDraft, wrongAttempts: activeDraft.wrongAttempts + 1 });
    }
    recordOutcomeAndAttempt(passed, passed ? 'Self-verified' : 'Review needed');
  }

  async function handleSaveCustomProblem(rec: CustomProblemRecord) {
    await storageRef.current.saveCustomProblem(rec);
    setCustomProblems((prev) => [rec, ...prev.filter((p) => p.id !== rec.id)]);
    setSettings((prev) => {
      const next = { ...prev, activeExamId: rec.examId };
      void storageRef.current.saveSettings(next);
      return next;
    });
    setActiveAreaId(null);
    setActiveConceptTag(null);
    setActiveProblemId(rec.id);
    setActiveView('study');
    setLastCheck(null);
  }

  async function handleDeleteCustomProblem(id: string) {
    await storageRef.current.deleteCustomProblem(id);
    setCustomProblems((prev) => prev.filter((p) => p.id !== id));
  }

  async function handleExportBackup() {
    const payload = await storageRef.current.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mechpe-bench-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportBackup(file: File): Promise<string> {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const { importedCounts } = await storageRef.current.importBackup(parsed);
    const [s, a, m, d, c] = await Promise.all([
      storageRef.current.getSettings(),
      storageRef.current.listAttempts(200),
      storageRef.current.listTopicMastery(),
      storageRef.current.listDrafts(),
      storageRef.current.listCustomProblems(),
    ]);
    setSettings(s);
    setAttempts(a);
    setMasteryMap(Object.fromEntries(m.map((item) => [item.subtopicId, item])));
    setDraftsMap(Object.fromEntries(d.map((item) => [item.problemInstanceKey, item])));
    setCustomProblems(c);
    return `Imported ${importedCounts.attempts} attempts and ${importedCounts.customProblems} custom problems.`;
  }

  const activeExam = EXAM_SPECS[settings.activeExamId];

  if (!ready) {
    return (
      <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Opening MechPE Bench…
        </p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <ExamHeader
        activeExamId={settings.activeExamId}
        activeView={activeView}
        theme={settings.theme}
        onSelectExam={selectExam}
        onSelectView={(view) => {
          if (view === 'equations') {
            setRefTab('equations');
            setDrawerOpen(true);
            return;
          }
          setActiveView(view);
        }}
        onCycleTheme={handleCycleTheme}
        onOpenReference={() => setDrawerOpen(true)}
      />

      {activeView === 'study' && (
        <SubsetStrip
          activeExamId={settings.activeExamId}
          activeAreaId={activeAreaId}
          activeConceptTag={activeConceptTag}
          onSelectArea={(id) => {
            setActiveAreaId(id);
            setLastCheck(null);
          }}
          onSelectConceptTag={(tag) => {
            setActiveConceptTag(tag);
            setLastCheck(null);
          }}
        />
      )}

      <div className="workspace-frame">
        {/* Desktop left NCEES exam & concept sidebar */}
        <aside className="desktop-sidebar" aria-label="NCEES exam navigation">
          <div className="sidebar-section">
            <div className="sidebar-heading">{activeExam.shortName} Subsets</div>
            <button
              type="button"
              className={`sidebar-link ${!activeAreaId && !activeConceptTag ? 'is-active' : ''}`}
              onClick={() => {
                setActiveAreaId(null);
                setActiveConceptTag(null);
                setActiveView('study');
              }}
            >
              <span>All Knowledge Areas</span>
              <span className="sidebar-count">
                {ALL_PROBLEM_TEMPLATES.filter((t) => t.examId === activeExam.id).length +
                  customProblems.filter((c) => c.examId === activeExam.id).length}
              </span>
            </button>
            {activeExam.knowledgeAreas.map((ka) => {
              const count =
                ALL_PROBLEM_TEMPLATES.filter((t) => t.knowledgeAreaId === ka.id).length +
                customProblems.filter((c) => c.knowledgeAreaId === ka.id).length;
              return (
                <button
                  key={ka.id}
                  type="button"
                  className={`sidebar-link ${activeAreaId === ka.id && !activeConceptTag ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveConceptTag(null);
                    setActiveAreaId(ka.id);
                    setActiveView('study');
                    setLastCheck(null);
                  }}
                >
                  <span>
                    {ka.romanNumeral}. {ka.shortTitle}
                  </span>
                  <span className="sidebar-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="sidebar-section">
            <div className="sidebar-heading">Cross-Exam Domains</div>
            {CONCEPT_TAGS.filter((t) => t.id !== 'supportive').map((tag) => (
              <button
                key={tag.id}
                type="button"
                className={`sidebar-link ${activeConceptTag === tag.id ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveAreaId(null);
                  setActiveConceptTag(activeConceptTag === tag.id ? null : tag.id);
                  setActiveView('study');
                  setLastCheck(null);
                }}
              >
                <span>{tag.shortLabel}</span>
                <span className="sidebar-count">
                  {ALL_PROBLEM_TEMPLATES.filter((t) => t.conceptTags.includes(tag.id)).length +
                    customProblems.filter((c) => c.conceptTags.includes(tag.id)).length}
                </span>
              </button>
            ))}
          </div>

          <div className="sidebar-section">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setPendingPdfDraft(null);
                setCustomModalOpen(true);
              }}
            >
              + Add Custom Problem
            </button>
            <button
              type="button"
              className="btn-ghost"
              style={{ justifyContent: 'center' }}
              onClick={() => {
                setRefTab('pdfs');
                setDrawerOpen(true);
              }}
            >
              Open Local PDF Handbook
            </button>
          </div>
        </aside>

        {/* Main view area */}
        <main className="main-stage">
          {activeView === 'study' && (
            <>
              <div className="mobile-pane-tabs" style={{ marginBottom: 'var(--space-3)' }}>
                <button
                  type="button"
                  className={`pane-tab ${mobilePane === 'problem' ? 'is-active' : ''}`}
                  onClick={() => setMobilePane('problem')}
                >
                  Problem
                </button>
                <button
                  type="button"
                  className={`pane-tab ${mobilePane === 'workbench' ? 'is-active' : ''}`}
                  onClick={() => setMobilePane('workbench')}
                >
                  Calculate
                </button>
              </div>

              <div className="study-layout">
                <div className={`problem-column ${mobilePane !== 'problem' ? 'mobile-hidden' : ''}`}>
                  <ProblemCard
                    problem={activeProblem}
                    problemIndex={activeProblemIndex}
                    totalProblems={visibleProblems.length}
                    problemList={visibleProblems.map((p) => ({
                      key: p.templateId,
                      label: `${p.subtopicCode} · ${p.title}`,
                    }))}
                    elapsedSeconds={activeDraft.elapsedSeconds}
                    timerRunning={timerRunning}
                    showGivenChips={adaptiveDecision.effectiveLevel >= 1}
                    onSelectProblem={(id) => {
                      setActiveProblemId(id);
                      setLastCheck(null);
                    }}
                    onPrev={() => {
                      const prevIdx =
                        (activeProblemIndex - 1 + visibleProblems.length) % visibleProblems.length;
                      setActiveProblemId(visibleProblems[prevIdx].templateId);
                      setLastCheck(null);
                    }}
                    onNext={() => {
                      const nextIdx = (activeProblemIndex + 1) % visibleProblems.length;
                      setActiveProblemId(visibleProblems[nextIdx].templateId);
                      setLastCheck(null);
                    }}
                    onNewNumbers={handleNewNumbers}
                    onToggleTimer={() => setTimerRunning((r) => !r)}
                    onInsertGiven={handleInsertGiven}
                  />
                </div>

                <div className={`workbench-column ${mobilePane !== 'workbench' ? 'mobile-hidden' : ''}`}>
                  <HybridWorkbench
                    problem={activeProblem}
                    decision={adaptiveDecision}
                    autoAdaptMode={settings.autoAdaptMode}
                    scratchpadText={activeDraft.scratchpadText}
                    selectedFormulaId={activeDraft.selectedFormulaId}
                    stepInputs={activeDraft.stepInputs}
                    finalAnswerInput={activeDraft.finalAnswerInput}
                    lastCheck={lastCheck}
                    onChangeLevel={(level: ScaffoldLevel) => {
                      persistDraft({ ...activeDraft, manualLevelOverride: level });
                      updateSettings({ baseScaffoldLevel: level });
                    }}
                    onChangeMode={(mode: AutoAdaptMode) => updateSettings({ autoAdaptMode: mode })}
                    onAcceptSuggestion={(level: ScaffoldLevel) => {
                      persistDraft({ ...activeDraft, manualLevelOverride: level });
                    }}
                    onChangeScratchpad={(val) =>
                      persistDraft({ ...activeDraft, scratchpadText: val })
                    }
                    onSelectFormula={(id) =>
                      persistDraft({ ...activeDraft, selectedFormulaId: id })
                    }
                    onChangeStepInput={(stepId, val) =>
                      persistDraft({
                        ...activeDraft,
                        stepInputs: { ...activeDraft.stepInputs, [stepId]: val },
                      })
                    }
                    onChangeFinalAnswer={(val) =>
                      persistDraft({ ...activeDraft, finalAnswerInput: val })
                    }
                    onSubmitFinalAnswer={handleSubmitFinalAnswer}
                    onMarkSelfReviewed={handleSelfReview}
                  />
                </div>
              </div>
            </>
          )}

          {activeView === 'topics' && (
            <TopicExplorer
              activeExamId={settings.activeExamId}
              masteryMap={masteryMap}
              onDrillArea={(exId, areaId) => {
                updateSettings({ activeExamId: exId });
                setActiveAreaId(areaId);
                setActiveConceptTag(null);
                setActiveView('study');
                const first = ALL_PROBLEM_TEMPLATES.find((t) => t.knowledgeAreaId === areaId);
                if (first) setActiveProblemId(first.id);
              }}
              onDrillSubtopic={(exId, areaId, subId) => {
                updateSettings({ activeExamId: exId });
                setActiveAreaId(areaId);
                setActiveConceptTag(null);
                setActiveView('study');
                const first = ALL_PROBLEM_TEMPLATES.find((t) => t.subtopicId === subId);
                if (first) setActiveProblemId(first.id);
              }}
            />
          )}

          {activeView === 'library' && (
            <LibraryView
              customProblems={customProblems}
              attempts={attempts}
              onOpenNewProblem={() => {
                setPendingPdfDraft(null);
                setCustomModalOpen(true);
              }}
              onOpenCustomProblem={(rec) => {
                updateSettings({ activeExamId: rec.examId });
                setActiveAreaId(null);
                setActiveConceptTag(null);
                setActiveProblemId(rec.id);
                setActiveView('study');
                setLastCheck(null);
              }}
              onDeleteCustomProblem={(id) => void handleDeleteCustomProblem(id)}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>

        {/* Docked right reference panel on wide desktop screens */}
        <aside className="desktop-ref-dock" aria-label="Docked reference tools">
          <ReferenceContent
            activeExamId={settings.activeExamId}
            activeTab={refTab}
            onChangeTab={setRefTab}
            onInsertFormula={handleInsertFormula}
            onImportFromPdf={(parsed, figureDataUrl, sourceName) => {
              setPendingPdfDraft({ parsed, figureDataUrl, sourceName });
              setCustomModalOpen(true);
            }}
          />
        </aside>
      </div>

      {/* Mobile bottom thumb-zone navigation */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`nav-item ${activeView === 'study' ? 'is-active' : ''}`}
          onClick={() => setActiveView('study')}
        >
          <PenLine size={18} aria-hidden="true" />
          Study
        </button>
        <button
          type="button"
          className={`nav-item ${activeView === 'topics' ? 'is-active' : ''}`}
          onClick={() => setActiveView('topics')}
        >
          <Layers size={18} aria-hidden="true" />
          Topics
        </button>
        <button
          type="button"
          className={`nav-item ${drawerOpen ? 'is-active' : ''}`}
          onClick={() => {
            setRefTab('equations');
            setDrawerOpen(true);
          }}
        >
          <BookOpen size={18} aria-hidden="true" />
          Reference
        </button>
        <button
          type="button"
          className={`nav-item ${activeView === 'library' ? 'is-active' : ''}`}
          onClick={() => setActiveView('library')}
        >
          <FolderOpen size={18} aria-hidden="true" />
          Library
        </button>
      </nav>

      {/* Slide-over native dialog Reference Drawer */}
      <dialog
        ref={drawerRef}
        className="drawer-dialog"
        aria-label="Reference Equations, Unit Converter, and PDF Handbooks"
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false);
        }}
      >
        <ReferenceContent
          activeExamId={settings.activeExamId}
          activeTab={refTab}
          onChangeTab={setRefTab}
          onInsertFormula={handleInsertFormula}
          onImportFromPdf={(parsed, figureDataUrl, sourceName) => {
            setDrawerOpen(false);
            setPendingPdfDraft({ parsed, figureDataUrl, sourceName });
            setCustomModalOpen(true);
          }}
          onClose={() => setDrawerOpen(false)}
        />
      </dialog>

      <CustomProblemModal
        open={customModalOpen}
        defaultExamId={settings.activeExamId}
        initialDraft={pendingPdfDraft}
        onClose={() => setCustomModalOpen(false)}
        onSave={(rec) => void handleSaveCustomProblem(rec)}
      />
    </div>
  );
}
export default App;
