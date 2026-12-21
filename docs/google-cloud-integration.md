# Future Google Cloud Integration Guide

MechPE Bench is architected so all structured study persistence goes through a single async interface (`StudyStorageAdapter` in `src/storage/adapter.ts`), while large personal study PDFs remain strictly device-local in `src/storage/pdfStore.ts`.

## How to Enable Cross-Device Sync & Cloud Run Hosting Later

When you are ready to integrate Google Cloud (Starter Tier or a standard GCP project):

1. **Storage Adapter Swap (`src/storage/firestoreAdapter.ts`):**
   - Implement `StudyStorageAdapter` backed by Cloud Firestore Enterprise (`getFirestore(app, firebaseConfig.firestoreDatabaseId)`) with `persistentLocalCache()` so offline mobile study keeps working seamlessly.
   - Every entity in `src/storage/adapter.ts` (`AttemptRecord`, `SubtopicMastery`, `DraftWorkspace`, `CustomProblem`, `UserSettings`) already uses flat schemas with string IDs, `updatedAt` timestamps, and an optional `ownerId?: string` field matching flat top-level Firestore collections (`/attempts`, `/topicMastery`, `/drafts`, `/customProblems`, `/userSettings`).
   - Keep `src/storage/pdfStore.ts` strictly local in browser IndexedDB so personal NCEES handbooks and study PDFs are never uploaded to cloud storage.

2. **Authentication (`Firebase Auth — Google Sign-In`):**
   - Keep the app usable immediately on launch without a login wall.
   - Trigger `signInWithPopup(auth, new GoogleAuthProvider())` on first cloud save or when tapping **Sign In to Sync**, tagging all Firestore writes with `ownerId: auth.currentUser.uid`.
   - Deploy audited `firestore.rules` restricting reads and writes to `request.auth.uid == resource.data.ownerId`.

3. **Cloud Run Hosting (`server.js`):**
   - Add a minimal Node.js static server (`server.js` serving `dist/` on `process.env.PORT || 8080`, binding to `0.0.0.0` when `process.env.K_SERVICE` is set) and `"start": "node server.js"` in `package.json`.
   - Deploy from source to Cloud Run and authorize the deployed `.run.app` (and optional `.cloud.run`) domain in Firebase Auth.
