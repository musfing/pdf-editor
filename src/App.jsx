import { useState, useCallback, useRef, useEffect } from 'react';
import { useDocumentState } from './hooks/useDocumentState.js';
import { loadPdfSource, exportPdf, downloadBytes } from './lib/pdfUtils.js';
import { CorruptError } from './lib/errors.js';
import { measureText, LINE_HEIGHT, BASELINE } from './lib/textMetrics.js';
import { resizeKeepTopLeft } from './lib/coordinates.js';
import { usePageGeometry } from './hooks/usePageGeometry.js';
import AnnotationInspector from './components/AnnotationInspector.jsx';
import UploadDropzone from './components/UploadDropzone.jsx';
import SidebarThumbnails from './components/SidebarThumbnails.jsx';
import PdfCanvasViewer from './components/PdfCanvasViewer.jsx';
import ToolbarActions from './components/ToolbarActions.jsx';
import LoadingOverlay from './components/LoadingOverlay.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';

export default function App() {
  const [doc, dispatch] = useDocumentState();
  const [busy, setBusy] = useState(null); // { label, progress } | null
  const [error, setError] = useState(null);
  const [scale, setScale] = useState(1.2);
  const reopenRef = useRef(null);
  const mergeRef = useRef(null);
  const imageRef = useRef(null);
  const [editText, setEditText] = useState(true);
  const [editingId, setEditingId] = useState(null);

  const openFile = useCallback(async (file) => {
    setError(null);
    setBusy({ label: 'Membuka PDF…', progress: 'File besar mungkin butuh beberapa detik' });
    try {
      const source = await loadPdfSource(file, 0);
      dispatch({ type: 'RESET' });
      dispatch({ type: 'ADD_SOURCE', source });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }, [dispatch]);

  // Menerima satu atau banyak file (dari dialog pilih file atau drag-and-drop)
  const mergeFiles = async (files) => {
    const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (pdfs.length === 0) {
      setError(new CorruptError('Hanya file PDF yang dapat digabungkan.'));
      return;
    }
    setError(null);
    const baseIndex = doc.sources.length; // index source = posisi di array sources
    try {
      for (let i = 0; i < pdfs.length; i++) {
        setBusy({ label: 'Menggabungkan PDF…', progress: `${i + 1} / ${pdfs.length} file: ${pdfs[i].name}` });
        const source = await loadPdfSource(pdfs[i], baseIndex + i);
        dispatch({ type: 'ADD_SOURCE', source });
      }
      if (pdfs.length < files.length) setError(new Error('Sebagian file dilewati karena bukan PDF.'));
    } catch (e) {
      setError(e); // file yang sudah berhasil dimuat sebelumnya tetap tergabung
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    setError(null);
    setBusy({ label: 'Menyusun PDF…', progress: `0 / ${doc.pages.length} halaman` });
    try {
      const bytes = await exportPdf(doc.sources, doc.pages, (n, total) =>
        setBusy({ label: 'Menyusun PDF…', progress: `${n} / ${total} halaman` }));
      const base = (doc.sources[0]?.name ?? 'dokumen').replace(/\.pdf$/i, '');
      downloadBytes(bytes, `${base}-edit.pdf`);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  };

  const activeIdx = doc.pages.findIndex((p) => p.id === doc.activePageId);
  const activePage = doc.pages[activeIdx];
  const go = (d) => { const p = doc.pages[activeIdx + d]; if (p) dispatch({ type: 'SET_ACTIVE', id: p.id }); };
  const usedSources = new Set(doc.pages.map((p) => p.sourcePdfIndex)).size;
  const fileName = doc.sources[0]
    ? doc.sources[0].name + (usedSources > 1 ? ` (+${usedSources - 1} file)` : '')
    : '';
  const pickInto = (handler) => (e) => { const f = e.target.files?.[0]; if (f) handler(f); e.target.value = ''; };

  const geo = usePageGeometry(doc.sources[activePage?.sourcePdfIndex]?.pdfjsDoc, activePage?.originalPageIndex);
  const R = geo && activePage ? (geo.base + activePage.rotation) % 360 : 0;
  const selected = activePage?.annotations.find((a) => a.id === doc.selectedAnnotationId) ?? null;
  const editing = selected && editingId === selected.id ? editingId : null; // otomatis berhenti jika pilihan berubah
  const rid = () => 'an_' + Math.random().toString(36).slice(2, 9);

  const updateAnn = (id, patch) => dispatch({ type: 'UPDATE_ANNOTATION', pageId: activePage.id, id, patch });
  const deleteAnn = () => selected && dispatch({ type: 'DELETE_ANNOTATION', pageId: activePage.id, id: selected.id });
  const updateText = (patch) => {
    const next = { ...selected, ...patch };
    const m = measureText(next.content, next.fontSize, next.fontKey);
    updateAnn(selected.id, { ...patch, ...resizeKeepTopLeft(selected, m.width, m.height) });
  };
  const resizeImage = (w) => updateAnn(selected.id, resizeKeepTopLeft(selected, w, (w * selected.height) / selected.width));

  // Anotasi baru di tengah halaman, dibuat tegak di layar: angle = -R sehingga R + angle = 0
  const addText = () => {
    if (!geo) return;
    const id = rid();
    const fontKey = geo.dominant?.fontKey ?? 'Helvetica';
    const fontSize = geo.dominant?.fontSize ?? 18; // samakan dengan font & ukuran dominan di halaman
    const m = measureText('Teks baru', fontSize, fontKey);
    dispatch({ type: 'ADD_ANNOTATION', pageId: activePage.id, annotation: {
      id, type: 'text', x: geo.W / 2, y: geo.H / 2, width: m.width, height: m.height,
      angle: (360 - R) % 360, content: 'Teks baru', fontKey, fontSize, color: '#000000',
    } });
    setEditingId(id); // langsung bisa mengetik di halaman
  };

  // Klik teks asli: buat anotasi pengganti di baseline yang sama (angle 0 = searah isi halaman), lalu langsung bisa diketik
  const createEdit = (run, sample) => {
    const existing = activePage.annotations.find((a) => a.original?.runId === run.id);
    if (existing) {
      dispatch({ type: 'SELECT_ANNOTATION', id: existing.id });
      setEditingId(existing.id);
      return;
    }
    const id = rid();
    const fs = run.fontSize, w = run.width, h = fs * LINE_HEIGHT;
    const left = run.x, top = run.y - BASELINE * fs;
    const cx = left + w / 2, cy = top + h / 2;
    dispatch({ type: 'ADD_ANNOTATION', pageId: activePage.id, annotation: {
      id, type: 'text', x: cx, y: cy, width: w, height: h, angle: 0,
      content: run.str, fontKey: run.fontKey, fontSize: fs, color: sample.fg,
      original: {
        runId: run.id, str: run.str, fontKey: run.fontKey, fontLabel: run.fontLabel, fontSize: fs, color: sample.fg, cx, cy,
        bbox: sample.bbox ?? { x: run.x - 0.5, y: run.y - 0.8 * fs, w: run.width + 1, h: 1.0 * fs }, bg: sample.bg,
      },
    } });
    setEditingId(id);
  };

  // Selesai mengetik; teks baru yang dibiarkan kosong dibuang
  const stopEdit = (id) => {
    setEditingId((cur) => (cur === id ? null : cur));
    const a = activePage?.annotations.find((x) => x.id === id);
    if (a && a.type === 'text' && !a.original && !a.content.trim()) {
      dispatch({ type: 'DELETE_ANNOTATION', pageId: activePage.id, id });
    }
  };

  const addImage = (file) => {
    if (!geo) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) { setError(new Error('Gambar harus berformat PNG atau JPG.')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const width = Math.min(geo.W, geo.H) * 0.4;
        dispatch({ type: 'ADD_ANNOTATION', pageId: activePage.id, annotation: {
          id: rid(), type: 'image', x: geo.W / 2, y: geo.H / 2, width, height: (width * img.naturalHeight) / img.naturalWidth,
          angle: (360 - R) % 360, dataUrl: reader.result, mimeType: file.type,
        } });
      };
      img.onerror = () => setError(new CorruptError('Gambar tidak dapat dibaca.'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return; // undo bawaan browser untuk kolom input
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); dispatch({ type: e.shiftKey ? 'REDO' : 'UNDO' }); return; }
      if (mod && k === 'y') { e.preventDefault(); dispatch({ type: 'REDO' }); return; }
      if (['delete', 'backspace'].includes(k) && selected) { e.preventDefault(); deleteAnn(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex h-full flex-col">
      <ErrorBanner error={error} onClose={() => setError(null)} />
      {busy && <LoadingOverlay label={busy.label} progress={busy.progress} />}

      {doc.pages.length === 0 ? (
        <UploadDropzone onFile={openFile} />
      ) : (
        <>
          <ToolbarActions
            fileName={fileName} pageNumber={activeIdx + 1} pageCount={doc.pages.length}
            scale={scale} busy={!!busy}
            onScale={setScale} onPrev={() => go(-1)} onNext={() => go(1)}
            onRotate={(delta) => dispatch({ type: 'ROTATE', id: activePage.id, delta })}
            onMoveUp={() => dispatch({ type: 'MOVE', id: activePage.id, to: activeIdx - 1 })}
            onMoveDown={() => dispatch({ type: 'MOVE', id: activePage.id, to: activeIdx + 1 })}
            onDelete={() => dispatch({ type: 'DELETE', id: activePage.id })}
            onMerge={() => mergeRef.current?.click()}
            onMergeFiles={mergeFiles}
            onAddText={addText}
            editText={editText} onToggleEditText={() => setEditText((v) => !v)}
            canUndo={doc.past.length > 0} canRedo={doc.future.length > 0}
            onUndo={() => dispatch({ type: 'UNDO' })} onRedo={() => dispatch({ type: 'REDO' })}
            onAddImage={() => imageRef.current?.click()}
            onOpenNew={() => {
              if (window.confirm('Membuka PDF lain akan menutup dokumen ini beserta semua perubahannya. Lanjutkan?')) reopenRef.current?.click();
            }}
            onDownload={download}
          />
          <input ref={reopenRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={pickInto(openFile)} />
          <input ref={mergeRef} type="file" accept="application/pdf,.pdf" multiple className="hidden"
            onChange={(e) => { const fs = Array.from(e.target.files ?? []); if (fs.length) mergeFiles(fs); e.target.value = ''; }} />
          <input ref={imageRef} type="file" accept="image/png,image/jpeg" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }} />
          <div className="flex min-h-0 flex-1">
            <SidebarThumbnails
              pages={doc.pages} sources={doc.sources} activePageId={doc.activePageId}
              onSelect={(id) => dispatch({ type: 'SET_ACTIVE', id })}
              onMove={(id, to) => dispatch({ type: 'MOVE', id, to })}
            />
            <PdfCanvasViewer
              page={activePage} source={doc.sources[activePage?.sourcePdfIndex]} scale={scale}
              geo={geo} R={R} selectedId={doc.selectedAnnotationId} editText={editText} onPickRun={createEdit}
              editingId={editing} onStartEdit={setEditingId} onStopEdit={stopEdit}
              onTextInput={(content) => updateText({ content })}
              onSelect={(id) => dispatch({ type: 'SELECT_ANNOTATION', id })}
              onChangeAnnotation={updateAnn}
            />
            <AnnotationInspector
              annotation={selected} pageFonts={geo?.fonts ?? []} maxWidth={Math.max(geo?.W ?? 0, geo?.H ?? 0)}
              onText={updateText} onImageWidth={resizeImage} onDelete={deleteAnn}
              onClose={() => dispatch({ type: 'SELECT_ANNOTATION', id: null })}
            />
          </div>
        </>
      )}
    </div>
  );
}
