import { useState } from 'react';
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, FilePlus2,
  FolderOpen, ImagePlus, Redo2, RotateCcw, RotateCw, TextCursorInput, Trash2, Type, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react';

const Btn = ({ children, danger, primary, highlight, ...p }) => (
  <button
    {...p}
    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40 ${
      highlight ? 'bg-accent/15 ring-2 ring-accent'
      : primary ? 'bg-accent text-white hover:bg-accent/90 disabled:hover:bg-accent'
      : danger ? 'text-red-700 hover:bg-red-100 disabled:hover:bg-transparent'
      : 'hover:bg-ink/10 disabled:hover:bg-transparent'
    }`}
  >
    {children}
  </button>
);
const Sep = () => <span className="mx-1 h-5 w-px bg-ink/15" />;

export default function ToolbarActions({
  fileName, pageNumber, pageCount, scale, busy,
  onScale, onPrev, onNext, onRotate, onMoveUp, onMoveDown, onDelete, onMerge, onMergeFiles, onAddText, onAddImage, editText, onToggleEditText, canUndo, canRedo, onUndo, onRedo, onOpenNew, onDownload,
}) {
  const [over, setOver] = useState(false);
  const hasFiles = (e) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  return (
    <header className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-ink/10 bg-white px-3 py-2">
      <p className="mr-2 max-w-[14rem] truncate text-sm font-semibold" title={fileName}>{fileName}</p>

      <Btn onClick={onUndo} disabled={!canUndo} title="Urungkan (Ctrl+Z)" aria-label="Urungkan"><Undo2 className="h-4 w-4" /></Btn>
      <Btn onClick={onRedo} disabled={!canRedo} title="Ulangi (Ctrl+Shift+Z)" aria-label="Ulangi"><Redo2 className="h-4 w-4" /></Btn>
      <Sep />
      <Btn onClick={onPrev} disabled={pageNumber <= 1} aria-label="Halaman sebelumnya"><ChevronLeft className="h-4 w-4" /></Btn>
      <span className="text-sm tabular-nums">{pageNumber} / {pageCount}</span>
      <Btn onClick={onNext} disabled={pageNumber >= pageCount} aria-label="Halaman berikutnya"><ChevronRight className="h-4 w-4" /></Btn>

      <Sep />
      <Btn onClick={() => onScale(Math.max(0.5, +(scale - 0.2).toFixed(2)))} aria-label="Perkecil"><ZoomOut className="h-4 w-4" /></Btn>
      <span className="w-12 text-center text-sm tabular-nums">{Math.round(scale * 100)}%</span>
      <Btn onClick={() => onScale(Math.min(3, +(scale + 0.2).toFixed(2)))} aria-label="Perbesar"><ZoomIn className="h-4 w-4" /></Btn>

      <Sep />
      <Btn onClick={() => onRotate(-90)} title="Putar 90° berlawanan jarum jam" aria-label="Putar berlawanan jarum jam"><RotateCcw className="h-4 w-4" /></Btn>
      <Btn onClick={() => onRotate(90)} title="Putar 90° searah jarum jam" aria-label="Putar searah jarum jam"><RotateCw className="h-4 w-4" /></Btn>
      <Btn onClick={onMoveUp} disabled={pageNumber <= 1} title="Geser halaman ke atas" aria-label="Geser ke atas"><ArrowUp className="h-4 w-4" /></Btn>
      <Btn onClick={onMoveDown} disabled={pageNumber >= pageCount} title="Geser halaman ke bawah" aria-label="Geser ke bawah"><ArrowDown className="h-4 w-4" /></Btn>
      <Btn danger onClick={onDelete} disabled={pageCount <= 1} title={pageCount <= 1 ? 'Dokumen harus punya minimal 1 halaman' : 'Hapus halaman ini'} aria-label="Hapus halaman"><Trash2 className="h-4 w-4" /></Btn>

      <Sep />
      <Btn onClick={onAddText} title="Tambahkan teks ke halaman ini"><Type className="h-4 w-4" /> Teks</Btn>
      <Btn onClick={onAddImage} title="Tambahkan gambar atau tanda tangan (PNG/JPG)"><ImagePlus className="h-4 w-4" /> Gambar</Btn>
      <Btn highlight={editText} onClick={onToggleEditText} aria-pressed={editText} title="Klik teks asli di halaman untuk mengeditnya"><TextCursorInput className="h-4 w-4" /> Edit teks asli</Btn>

      <Sep />
      <Btn
        onClick={onMerge}
        highlight={over}
        title="Klik, atau tarik file PDF ke tombol ini"
        onDragOver={(e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          setOver(false);
          onMergeFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <FilePlus2 className="h-4 w-4" /> {over ? 'Lepaskan untuk menggabungkan' : 'Gabungkan PDF'}
      </Btn>

      <div className="flex-1" />
      <Btn onClick={onOpenNew}><FolderOpen className="h-4 w-4" /> Buka PDF lain</Btn>
      <Btn primary onClick={onDownload} disabled={busy}><Download className="h-4 w-4" /> Download PDF</Btn>
    </header>
  );
}
