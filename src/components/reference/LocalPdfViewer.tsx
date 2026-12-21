import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Crop,
  FilePlus2,
  ScanText,
  Search,
  Trash2,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { parsePdfProblemText, type ParsedProblemDraft } from '../../engine/pdfProblemParser';
import {
  addPdfBookmark,
  deleteLocalPdf,
  getLocalPdf,
  listLocalPdfsMeta,
  removePdfBookmark,
  saveLocalPdf,
  type LocalPdfMeta,
  type LocalPdfRecord,
} from '../../storage/pdfStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface LocalPdfViewerProps {
  onImportFromPdf: (draft: ParsedProblemDraft, figureDataUrl?: string, sourceName?: string) => void;
}

export function LocalPdfViewer({ onImportFromPdf }: LocalPdfViewerProps) {
  const [pdfs, setPdfs] = useState<LocalPdfMeta[]>([]);
  const [activePdf, setActivePdf] = useState<LocalPdfRecord | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<number[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cropMode, setCropMode] = useState(false);
  const [cropStart, setCropStart] = useState<{ x: number; y: number } | null>(null);
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const [scanResults, setScanResults] = useState<ParsedProblemDraft[]>([]);
  const [pendingFigureUrl, setPendingFigureUrl] = useState<string | undefined>();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const refreshList = useCallback(async () => {
    const list = await listLocalPdfsMeta();
    setPdfs(list);
  }, []);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const renderPage = useCallback(async (doc: pdfjsLib.PDFDocumentProxy, pageNumber: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.4 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    await page.render({ canvasContext: ctx, viewport }).promise;
  }, []);

  const openPdfRecord = useCallback(
    async (id: string) => {
      try {
        setStatusMsg('Loading PDF locally…');
        const rec = await getLocalPdf(id);
        if (!rec) return;
        const buf = await rec.blob.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        docRef.current = doc;
        setActivePdf(rec);
        setPageNum(1);
        setSearchHits([]);
        setScanResults([]);
        setCropRect(null);
        await renderPage(doc, 1);
        setStatusMsg(null);
      } catch (err) {
        setStatusMsg(`Could not read PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    },
    [renderPage]
  );

  useEffect(() => {
    if (docRef.current && activePdf) {
      void renderPage(docRef.current, pageNum);
    }
  }, [activePdf, pageNum, renderPage]);

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    try {
      setStatusMsg('Indexing PDF pages on this device…');
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      const record: LocalPdfRecord = {
        id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        sizeBytes: file.size,
        pageCount: doc.numPages,
        addedAt: Date.now(),
        blob: file,
        bookmarks: [],
      };
      await saveLocalPdf(record);
      await refreshList();
      docRef.current = doc;
      setActivePdf(record);
      setPageNum(1);
      setSearchHits([]);
      await renderPage(doc, 1);
      setStatusMsg(`Loaded ${file.name} (${doc.numPages} pages) — stored locally on this device.`);
    } catch (err) {
      setStatusMsg(`Upload failed: ${err instanceof Error ? err.message : 'Invalid PDF'}`);
    }
  }

  async function handleDeletePdf(id: string) {
    await deleteLocalPdf(id);
    if (activePdf?.id === id) {
      setActivePdf(null);
      docRef.current = null;
    }
    await refreshList();
  }

  async function handleSearch() {
    const doc = docRef.current;
    const q = searchQuery.trim().toLowerCase();
    if (!doc || !q) return;
    setStatusMsg('Searching pages…');
    const hits: number[] = [];
    const maxPages = Math.min(doc.numPages, 650);
    for (let i = 1; i <= maxPages; i++) {
      const p = await doc.getPage(i);
      const tc = await p.getTextContent();
      const joined = tc.items
        .map((it) => ('str' in it ? it.str : ''))
        .join(' ')
        .toLowerCase();
      if (joined.includes(q)) hits.push(i);
      if (hits.length >= 25) break;
    }
    setSearchHits(hits);
    if (hits.length > 0) {
      setPageNum(hits[0]);
      setStatusMsg(`Found on ${hits.length}${hits.length >= 25 ? '+' : ''} page(s).`);
    } else {
      setStatusMsg(`No matches for "${searchQuery}".`);
    }
  }

  async function handleScanPage() {
    const doc = docRef.current;
    if (!doc) return;
    const p = await doc.getPage(pageNum);
    const tc = await p.getTextContent();
    const lines = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ');
    const parsed = parsePdfProblemText(lines);
    setScanResults(parsed);
    if (parsed.length === 0) {
      setStatusMsg(
        'No selectable text found (scanned page?). Enable Crop Figure to attach an image directly.'
      );
    } else {
      setStatusMsg(`Detected ${parsed.length} candidate problem block(s) on page ${pageNum}.`);
    }
  }

  async function handleAddBookmark() {
    if (!activePdf) return;
    const label = `p.${pageNum}${searchQuery ? ` — ${searchQuery}` : ''}`;
    const updated = await addPdfBookmark(activePdf.id, { pageNumber: pageNum, label });
    if (updated) {
      setActivePdf(updated);
      await refreshList();
    }
  }

  async function handleRemoveBookmark(bmId: string) {
    if (!activePdf) return;
    const updated = await removePdfBookmark(activePdf.id, bmId);
    if (updated) {
      setActivePdf(updated);
      await refreshList();
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!cropMode || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCropStart({ x, y });
    setCropRect({ x, y, w: 0, h: 0 });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!cropMode || !cropStart || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setCropRect({
      x: Math.min(cropStart.x, x),
      y: Math.min(cropStart.y, y),
      w: Math.abs(x - cropStart.x),
      h: Math.abs(y - cropStart.y),
    });
  }

  function handlePointerUp() {
    if (!cropMode || !cropRect || !canvasRef.current || cropRect.w < 12 || cropRect.h < 12) {
      setCropStart(null);
      return;
    }
    const canvas = canvasRef.current;
    const displayRect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / displayRect.width;
    const scaleY = canvas.height / displayRect.height;

    const out = document.createElement('canvas');
    out.width = Math.round(cropRect.w * scaleX);
    out.height = Math.round(cropRect.h * scaleY);
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.drawImage(
        canvas,
        cropRect.x * scaleX,
        cropRect.y * scaleY,
        out.width,
        out.height,
        0,
        0,
        out.width,
        out.height
      );
      const dataUrl = out.toDataURL('image/png');
      setPendingFigureUrl(dataUrl);
      setStatusMsg('Figure cropped! Tap "Create Problem with Crop" or attach to a scanned block.');
    }
    setCropStart(null);
    setCropMode(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
      <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
        Open your personal copy of the NCEES Reference Handbook or study guide PDFs. Files stay
        strictly on this device and are never uploaded.
      </p>

      <label
        className="btn-primary"
        style={{ width: '100%', cursor: 'pointer' }}
        htmlFor="local-pdf-upload"
      >
        <FilePlus2 size={16} aria-hidden="true" />
        Add Local PDF Study Guide
        <input
          id="local-pdf-upload"
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => {
            void handleFileUpload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>

      {statusMsg && (
        <div
          className="card-muted"
          style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}
          role="status"
        >
          {statusMsg}
        </div>
      )}

      {pdfs.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {pdfs.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.4rem',
                padding: '0.4rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${activePdf?.id === p.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                background: activePdf?.id === p.id ? 'var(--color-primary-soft)' : 'var(--color-inset)',
              }}
            >
              <button
                type="button"
                style={{ flex: 1, textAlign: 'left', padding: 0, fontSize: '0.8rem', fontWeight: 600, minBlockSize: 'auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                onClick={() => void openPdfRecord(p.id)}
              >
                {p.name} ({p.pageCount}p)
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${p.name}`}
                onClick={() => void handleDeletePdf(p.id)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {activePdf && (
        <>
          <form
            style={{ display: 'flex', gap: '0.35rem' }}
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearch();
            }}
          >
            <input
              type="search"
              className="search-input"
              placeholder="Search handbook text…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="btn-secondary" aria-label="Search PDF">
              <Search size={15} aria-hidden="true" />
            </button>
          </form>

          {searchHits.length > 0 && (
            <div className="token-strip" aria-label="Search hit pages">
              {searchHits.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip ${pageNum === p ? 'is-active' : ''}`}
                  onClick={() => setPageNum(p)}
                >
                  p.{p}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                className="icon-btn"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((n) => Math.max(1, n - 1))}
                aria-label="Previous PDF page"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <span className="mono" style={{ fontSize: '0.78rem' }}>
                {pageNum} / {activePdf.pageCount}
              </span>
              <button
                type="button"
                className="icon-btn"
                disabled={pageNum >= activePdf.pageCount}
                onClick={() => setPageNum((n) => Math.min(activePdf.pageCount, n + 1))}
                aria-label="Next PDF page"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                onClick={() => void handleAddBookmark()}
                title="Bookmark page"
              >
                <Bookmark size={13} aria-hidden="true" /> Save
              </button>
              <button
                type="button"
                className={`btn-secondary ${cropMode ? 'is-active' : ''}`}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.5rem',
                  borderColor: cropMode ? 'var(--color-accent)' : undefined,
                  color: cropMode ? 'var(--color-accent)' : undefined,
                }}
                onClick={() => {
                  setCropMode((c) => !c);
                  setCropRect(null);
                }}
              >
                <Crop size={13} aria-hidden="true" /> {cropMode ? 'Drag Box…' : 'Crop'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                onClick={() => void handleScanPage()}
              >
                <ScanText size={13} aria-hidden="true" /> Scan Page
              </button>
            </div>
          </div>

          <div
            className="pdf-stage"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <canvas ref={canvasRef} className="pdf-canvas" />
            {cropRect && (
              <div
                className="pdf-crop-rect"
                style={{
                  left: cropRect.x,
                  top: cropRect.y,
                  width: cropRect.w,
                  height: cropRect.h,
                }}
              />
            )}
          </div>

          {pendingFigureUrl && (
            <div className="card-muted" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <img src={pendingFigureUrl} alt="Cropped PDF region" className="custom-figure-img" />
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: '0.78rem' }}
                  onClick={() =>
                    onImportFromPdf(
                      {
                        title: `${activePdf.name} — p.${pageNum}`,
                        prompt: 'Enter or summarize the problem statement from the cropped figure above.',
                        choices: [],
                        givens: [],
                        guessedUnit: '',
                      },
                      pendingFigureUrl,
                      `${activePdf.name} p.${pageNum}`
                    )
                  }
                >
                  Create Problem with Crop
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setPendingFigureUrl(undefined)}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {scanResults.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <strong style={{ fontSize: '0.78rem' }}>Detected Problems on p.{pageNum}</strong>
              {scanResults.map((draft, idx) => (
                <div key={idx} className="formula-card">
                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{draft.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                    {draft.givens.length} given(s) · {draft.choices.length} choice(s)
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.76rem' }}
                    onClick={() =>
                      onImportFromPdf(draft, pendingFigureUrl, `${activePdf.name} p.${pageNum}`)
                    }
                  >
                    Import to Workbench
                  </button>
                </div>
              ))}
            </div>
          )}

          {activePdf.bookmarks.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <strong style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                Bookmarks
              </strong>
              <div className="givens-grid">
                {activePdf.bookmarks.map((bm) => (
                  <span key={bm.id} className="chip" style={{ gap: '0.25rem' }}>
                    <button
                      type="button"
                      style={{ padding: 0, minBlockSize: 'auto', fontSize: 'inherit' }}
                      onClick={() => setPageNum(bm.pageNumber)}
                    >
                      {bm.label}
                    </button>
                    <button
                      type="button"
                      style={{ padding: 0, minBlockSize: 'auto', fontSize: '0.7rem' }}
                      onClick={() => void handleRemoveBookmark(bm.id)}
                      aria-label={`Remove bookmark ${bm.label}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
