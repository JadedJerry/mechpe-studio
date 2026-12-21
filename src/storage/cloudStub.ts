import type { StudyStorageAdapter } from './adapter';
import { IndexedDbStorageAdapter } from './indexedDbAdapter';

/**
 * Future Google Cloud / Firestore adapter plug-in point.
 *
 * When cloud sync is approved and configured, implement a `FirestoreStorageAdapter`
 * satisfying `StudyStorageAdapter` and select it here when cloud configuration is present.
 * See `docs/google-cloud-integration.md` for details.
 */
export const CLOUD_SYNC_CONFIGURED = false;

export function createStorageAdapter(): StudyStorageAdapter {
  return new IndexedDbStorageAdapter();
}
