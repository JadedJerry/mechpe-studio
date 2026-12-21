import type { ConceptTag, ExamId, UnitSystem } from '../data/nceesTaxonomy';
import type { AutoAdaptMode, ScaffoldLevel, SubtopicMastery } from '../engine/adaptiveEvaluator';
import type { ErrorCategory } from '../engine/answerChecker';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AttemptRecord {
  id: string;
  problemInstanceKey: string;
  templateId: string;
  examId: ExamId;
  knowledgeAreaId: string;
  subtopicId: string;
  title: string;
  passed: boolean;
  attemptsUsed: number;
  scaffoldUsed: ScaffoldLevel;
  errorCategory?: ErrorCategory;
  submittedAnswer: string;
  targetFormatted: string;
  timestamp: number;
  updatedAt: number;
  ownerId?: string;
}

export interface DraftWorkspace {
  problemInstanceKey: string;
  examId: ExamId;
  scratchpadText: string;
  selectedFormulaId?: string;
  stepInputs: Record<string, string>;
  finalAnswerInput: string;
  wrongAttempts: number;
  manualLevelOverride?: ScaffoldLevel;
  elapsedSeconds: number;
  updatedAt: number;
  ownerId?: string;
}

export interface CustomProblemRecord {
  id: string;
  examId: ExamId;
  knowledgeAreaId: string;
  subtopicId: string;
  subtopicCode: string;
  conceptTags: ConceptTag[];
  title: string;
  sourceTag: string;
  prompt: string;
  findLabel: string;
  targetValue?: number;
  targetUnit: string;
  givens: Array<{ symbol: string; label: string; value: string; unit: string }>;
  choices?: Array<{ label: string; text: string }>;
  solutionNotes?: string;
  figureDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  ownerId?: string;
}

export interface UserSettings {
  id: 'default';
  activeExamId: ExamId;
  preferredUnits: UnitSystem;
  theme: ThemePreference;
  autoAdaptMode: AutoAdaptMode;
  baseScaffoldLevel: ScaffoldLevel;
  showDesktopReference: boolean;
  updatedAt: number;
  ownerId?: string;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  id: 'default',
  activeExamId: 'MDM',
  preferredUnits: 'USCS',
  theme: 'system',
  autoAdaptMode: 'auto',
  baseScaffoldLevel: 1,
  showDesktopReference: true,
  updatedAt: Date.now(),
};

export interface MechPEBackupV1 {
  schemaVersion: 1;
  exportedAt: number;
  app: 'mechpe-bench';
  data: {
    attempts: AttemptRecord[];
    topicMastery: SubtopicMastery[];
    drafts: DraftWorkspace[];
    customProblems: CustomProblemRecord[];
    settings: UserSettings;
  };
}

/**
 * Storage contract isolating UI/state from persistence backend.
 * Currently backed by local IndexedDB; can be swapped cleanly for a future
 * cloud adapter (e.g., Firestore + Firebase Auth) without changing app logic.
 */
export interface StudyStorageAdapter {
  readonly mode: 'local-indexeddb' | 'cloud-sync';
  init(): Promise<void>;
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  listAttempts(limit?: number): Promise<AttemptRecord[]>;
  saveAttempt(attempt: AttemptRecord): Promise<void>;
  listTopicMastery(): Promise<SubtopicMastery[]>;
  saveTopicMastery(mastery: SubtopicMastery): Promise<void>;
  getDraft(problemInstanceKey: string): Promise<DraftWorkspace | undefined>;
  saveDraft(draft: DraftWorkspace): Promise<void>;
  listDrafts(): Promise<DraftWorkspace[]>;
  listCustomProblems(): Promise<CustomProblemRecord[]>;
  saveCustomProblem(problem: CustomProblemRecord): Promise<void>;
  deleteCustomProblem(id: string): Promise<void>;
  exportBackup(): Promise<MechPEBackupV1>;
  importBackup(raw: unknown): Promise<{ importedCounts: Record<string, number> }>;
}

/**
 * Validates an untrusted parsed JSON backup object before writing to storage.
 */
export function validateBackupPayload(raw: unknown): MechPEBackupV1 {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Backup file must be a valid JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1 || obj.app !== 'mechpe-bench') {
    throw new Error('Unsupported backup format or schema version.');
  }
  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') {
    throw new Error('Backup payload is missing its `data` section.');
  }
  const arrays = ['attempts', 'topicMastery', 'drafts', 'customProblems'] as const;
  for (const key of arrays) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Backup field \`data.${key}\` must be an array.`);
    }
  }
  const settings = data.settings as Partial<UserSettings> | undefined;
  if (!settings || typeof settings !== 'object' || !settings.activeExamId) {
    throw new Error('Backup field `data.settings` is invalid.');
  }

  return {
    schemaVersion: 1,
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
    app: 'mechpe-bench',
    data: {
      attempts: data.attempts as AttemptRecord[],
      topicMastery: data.topicMastery as SubtopicMastery[],
      drafts: data.drafts as DraftWorkspace[],
      customProblems: data.customProblems as CustomProblemRecord[],
      settings: {
        ...DEFAULT_USER_SETTINGS,
        ...settings,
        id: 'default',
      },
    },
  };
}
