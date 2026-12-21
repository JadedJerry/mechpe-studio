import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface PdfBookmark {
  id: string;
  pageNumber: number;
  label: string;
  knowledgeAreaId?: string;
  createdAt: number;
}

export interface LocalPdfRecord {
  id: string;
  name: string;
  sizeBytes: number;
  pageCount: number;
  addedAt: number;
  blob: Blob;
  bookmarks: PdfBookmark[];
}

export type LocalPdfMeta = Omit<LocalPdfRecord, 'blob'>;

interface LocalPdfDbSchema extends DBSchema {
  pdfs: {
    key: string;
    value: LocalPdfRecord;
  };
}

// Strictly device-local store so copyrighted study guide PDFs never enter cloud sync or Git
const PDF_DB_NAME = 'mechpe-local-pdfs-v1';
const PDF_DB_VERSION = 1;

let pdfDbPromise: Promise<IDBPDatabase<LocalPdfDbSchema>> | null = null;

function getPdfDb(): Promise<IDBPDatabase<LocalPdfDbSchema>> {
  if (!pdfDbPromise) {
    pdfDbPromise = openDB<LocalPdfDbSchema>(PDF_DB_NAME, PDF_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('pdfs')) {
          db.createObjectStore('pdfs', { keyPath: 'id' });
        }
      },
    });
  }
  return pdfDbPromise;
}

export async function listLocalPdfsMeta(): Promise<LocalPdfMeta[]> {
  const db = await getPdfDb();
  const records = await db.getAll('pdfs');
  return records
    .map(({ blob: _blob, ...meta }) => meta)
    .sort((a, b) => b.addedAt - a.addedAt);
}

export async function getLocalPdf(id: string): Promise<LocalPdfRecord | undefined> {
  const db = await getPdfDb();
  return db.get('pdfs', id);
}

export async function saveLocalPdf(record: LocalPdfRecord): Promise<void> {
  const db = await getPdfDb();
  await db.put('pdfs', record);
}

export async function deleteLocalPdf(id: string): Promise<void> {
  const db = await getPdfDb();
  await db.delete('pdfs', id);
}

export async function addPdfBookmark(
  pdfId: string,
  bookmark: Omit<PdfBookmark, 'id' | 'createdAt'>
): Promise<LocalPdfRecord | undefined> {
  const db = await getPdfDb();
  const rec = await db.get('pdfs', pdfId);
  if (!rec) return undefined;
  const updated: LocalPdfRecord = {
    ...rec,
    bookmarks: [
      ...rec.bookmarks,
      {
        ...bookmark,
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      },
    ].sort((a, b) => a.pageNumber - b.pageNumber),
  };
  await db.put('pdfs', updated);
  return updated;
}

export async function removePdfBookmark(
  pdfId: string,
  bookmarkId: string
): Promise<LocalPdfRecord | undefined> {
  const db = await getPdfDb();
  const rec = await db.get('pdfs', pdfId);
  if (!rec) return undefined;
  const updated: LocalPdfRecord = {
    ...rec,
    bookmarks: rec.bookmarks.filter((b) => b.id !== bookmarkId),
  };
  await db.put('pdfs', updated);
  return updated;
}
