import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { SubtopicMastery } from '../engine/adaptiveEvaluator';
import {
  DEFAULT_USER_SETTINGS,
  validateBackupPayload,
  type AttemptRecord,
  type CustomProblemRecord,
  type DraftWorkspace,
  type MechPEBackupV1,
  type StudyStorageAdapter,
  type UserSettings,
} from './adapter';

interface MechPEDbSchema extends DBSchema {
  attempts: {
    key: string;
    value: AttemptRecord;
    indexes: { 'by-timestamp': number; 'by-exam': string; 'by-subtopic': string };
  };
  topicMastery: {
    key: string;
    value: SubtopicMastery;
  };
  drafts: {
    key: string;
    value: DraftWorkspace;
  };
  customProblems: {
    key: string;
    value: CustomProblemRecord;
    indexes: { 'by-exam': string };
  };
  settings: {
    key: string;
    value: UserSettings;
  };
}

const DB_NAME = 'mechpe-bench-v1';
const DB_VERSION = 1;

export class IndexedDbStorageAdapter implements StudyStorageAdapter {
  readonly mode = 'local-indexeddb' as const;
  private dbPromise: Promise<IDBPDatabase<MechPEDbSchema>> | null = null;

  private getDb(): Promise<IDBPDatabase<MechPEDbSchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<MechPEDbSchema>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('attempts')) {
            const store = db.createObjectStore('attempts', { keyPath: 'id' });
            store.createIndex('by-timestamp', 'timestamp');
            store.createIndex('by-exam', 'examId');
            store.createIndex('by-subtopic', 'subtopicId');
          }
          if (!db.objectStoreNames.contains('topicMastery')) {
            db.createObjectStore('topicMastery', { keyPath: 'subtopicId' });
          }
          if (!db.objectStoreNames.contains('drafts')) {
            db.createObjectStore('drafts', { keyPath: 'problemInstanceKey' });
          }
          if (!db.objectStoreNames.contains('customProblems')) {
            const store = db.createObjectStore('customProblems', { keyPath: 'id' });
            store.createIndex('by-exam', 'examId');
          }
          if (!db.objectStoreNames.contains('settings')) {
            db.createObjectStore('settings', { keyPath: 'id' });
          }
        },
      });
    }
    return this.dbPromise;
  }

  async init(): Promise<void> {
    await this.getDb();
  }

  async getSettings(): Promise<UserSettings> {
    const db = await this.getDb();
    const existing = await db.get('settings', 'default');
    return existing ? { ...DEFAULT_USER_SETTINGS, ...existing } : { ...DEFAULT_USER_SETTINGS };
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDb();
    await db.put('settings', { ...settings, id: 'default', updatedAt: Date.now() });
  }

  async listAttempts(limit = 200): Promise<AttemptRecord[]> {
    const db = await this.getDb();
    const all = await db.getAll('attempts');
    return all.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
  }

  async saveAttempt(attempt: AttemptRecord): Promise<void> {
    const db = await this.getDb();
    await db.put('attempts', { ...attempt, updatedAt: Date.now() });
  }

  async listTopicMastery(): Promise<SubtopicMastery[]> {
    const db = await this.getDb();
    return db.getAll('topicMastery');
  }

  async saveTopicMastery(mastery: SubtopicMastery): Promise<void> {
    const db = await this.getDb();
    await db.put('topicMastery', { ...mastery, updatedAt: Date.now() });
  }

  async getDraft(problemInstanceKey: string): Promise<DraftWorkspace | undefined> {
    const db = await this.getDb();
    return db.get('drafts', problemInstanceKey);
  }

  async saveDraft(draft: DraftWorkspace): Promise<void> {
    const db = await this.getDb();
    await db.put('drafts', { ...draft, updatedAt: Date.now() });
  }

  async listDrafts(): Promise<DraftWorkspace[]> {
    const db = await this.getDb();
    return db.getAll('drafts');
  }

  async listCustomProblems(): Promise<CustomProblemRecord[]> {
    const db = await this.getDb();
    const all = await db.getAll('customProblems');
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async saveCustomProblem(problem: CustomProblemRecord): Promise<void> {
    const db = await this.getDb();
    await db.put('customProblems', { ...problem, updatedAt: Date.now() });
  }

  async deleteCustomProblem(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete('customProblems', id);
  }

  async exportBackup(): Promise<MechPEBackupV1> {
    const [attempts, topicMastery, drafts, customProblems, settings] = await Promise.all([
      this.listAttempts(2000),
      this.listTopicMastery(),
      this.listDrafts(),
      this.listCustomProblems(),
      this.getSettings(),
    ]);
    return {
      schemaVersion: 1,
      exportedAt: Date.now(),
      app: 'mechpe-bench',
      data: {
        attempts,
        topicMastery,
        drafts,
        customProblems,
        settings,
      },
    };
  }

  async importBackup(raw: unknown): Promise<{ importedCounts: Record<string, number> }> {
    const validated = validateBackupPayload(raw);
    const db = await this.getDb();
    const tx = db.transaction(
      ['attempts', 'topicMastery', 'drafts', 'customProblems', 'settings'],
      'readwrite'
    );

    await Promise.all(validated.data.attempts.map((r) => tx.objectStore('attempts').put(r)));
    await Promise.all(validated.data.topicMastery.map((r) => tx.objectStore('topicMastery').put(r)));
    await Promise.all(validated.data.drafts.map((r) => tx.objectStore('drafts').put(r)));
    await Promise.all(
      validated.data.customProblems.map((r) => tx.objectStore('customProblems').put(r))
    );
    await tx.objectStore('settings').put(validated.data.settings);
    await tx.done;

    return {
      importedCounts: {
        attempts: validated.data.attempts.length,
        topicMastery: validated.data.topicMastery.length,
        drafts: validated.data.drafts.length,
        customProblems: validated.data.customProblems.length,
      },
    };
  }
}
