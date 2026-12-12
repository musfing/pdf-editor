import { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useRenderPage } from '../hooks/usePdfRenderer.js';
import AnnotationLayer from './AnnotationLayer.jsx';
import { sampleColors } from '../lib/sampleCanvas.js';
import { displayToPage } from '../lib/coordinates.js';

export default function PdfCanvasViewer({ page, source, scale, geo, R, selectedId, editText, editingId, onSelect, onChangeAnnotation, onPickRun, onStartEdit, onStopEdit, onTextInput }) {
  const canvasRef = useRef(null);
  const { loading, error } = useRenderPage({
    pdfjsDoc: source?.pdfjsDoc, pageIndex: page?.originalPageIndex ?? 0,
    rotation: page?.rotation ?? 0, scale, canvasRef, enabled: !!page,
  });

  // box = kotak tampilan (poin). Ambil sampel warna latar/teks dari canvas sebelum teks ditutup.
  const pick = (run, box) => {
    const c = canvasRef.current;
    const k = (scale * c.width) / c.clientWidth; // piksel canvas per poin tampilan
    const sample = sampleColors(c, { x: box.x * k, y: box.y * k, w: box.w * k, h: box.h * k });
    let bbox = null; // kotak penutup ketat di ruang halaman: hanya huruf, tanpa garis tabel
    if (sample.ink) {
      const q = (cx, cy) => displayToPage(cx / k, cy / k, R, geo.W, geo.H);
      const p1 = q(sample.ink.x, sample.ink.y), p2 = q(sample.ink.x + sample.ink.w, sample.ink.y + sample.ink.h);
      const pad = 0.75;
      bbox = { x: Math.min(p1.x, p2.x) - pad, y: Math.min(p1.y, p2.y) - pad, w: Math.abs(p2.x - p1.x) + 2 * pad, h: Math.abs(p2.y - p1.y) + 2 * pad };
    }
    onPickRun(run, { ...sample, bbox });
  };

  if (!page) return null;
  return (
    <div className="flex flex-1 justify-center overflow-auto bg-ink/10 p-6">
      <div className="relative h-fit bg-white shadow-xl">
        <canvas ref={canvasRef} className="block" />
        {geo && (
          <AnnotationLayer annotations={page.annotations} selectedId={selectedId} geo={geo} R={R} scale={scale}
            editText={editText} editingId={editingId} onSelect={onSelect} onChange={onChangeAnnotation}
            onPickRun={pick} onStartEdit={onStartEdit} onStopEdit={onStopEdit} onTextInput={onTextInput} />
        )}
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
          </div>
        )}
        {error && <p className="absolute inset-0 flex items-center justify-center p-4 text-sm text-red-700">Gagal merender halaman: {error.message}</p>}
      </div>
    </div>
  );
}
