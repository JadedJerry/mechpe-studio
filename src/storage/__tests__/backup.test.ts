import { describe, expect, it } from 'vitest';
import { DEFAULT_USER_SETTINGS, validateBackupPayload, type MechPEBackupV1 } from '../adapter';

describe('validateBackupPayload', () => {
  it('accepts a valid MechPE v1 backup payload', () => {
    const valid: MechPEBackupV1 = {
      schemaVersion: 1,
      exportedAt: 1734800000000,
      app: 'mechpe-bench',
      data: {
        attempts: [],
        topicMastery: [],
        drafts: [],
        customProblems: [],
        settings: DEFAULT_USER_SETTINGS,
      },
    };
    const parsed = validateBackupPayload(JSON.parse(JSON.stringify(valid)));
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.app).toBe('mechpe-bench');
    expect(parsed.data.settings.activeExamId).toBe('MDM');
  });

  it('rejects malformed or wrong-version payloads', () => {
    expect(() => validateBackupPayload(null)).toThrow();
    expect(() => validateBackupPayload({ schemaVersion: 2, app: 'mechpe-bench' })).toThrow();
    expect(() =>
      validateBackupPayload({
        schemaVersion: 1,
        app: 'mechpe-bench',
        data: { attempts: 'bad' },
      })
    ).toThrow();
  });
});
