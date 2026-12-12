import { useEffect, useState } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { FONT_OPTIONS } from '../lib/textMetrics.js';

const UNSUPPORTED = /[^\u0000-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014\u2022\u20AC\u2026]/;
const fontName = (key) => FONT_OPTIONS.find(([k]) => k === key)?.[1] ?? key;

const round = (n) => String(Math.round(n * 100) / 100);

/** Ukuran font: ketik angka langsung (koma/titik, 1-500 pt) atau pakai slider. */
function FontSizeInput({ value, onChange }) {
  const [draft, setDraft] = useState(round(value));
  useEffect(() => { if (parseFloat(draft.replace(',', '.')) !== value) setDraft(round(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = (txt) => {
    setDraft(txt);
    const n = parseFloat(txt.replace(',', '.'));
    if (Number.isFinite(n) && n >= 1 && n <= 500) onChange(n);
  };
  const invalid = draft !== '' && !(parseFloat(draft.replace(',', '.')) >= 1 && parseFloat(draft.replace(',', '.')) <= 500);
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label className="flex items-center justify-between gap-2">Ukuran font
        <span className="flex items-center gap-1">
          <input type="text" inputMode="decimal" value={draft} aria-invalid={invalid}
            onChange={(e) => commit(e.target.value)}
            onBlur={() => setDraft(round(value))}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            className={`w-16 rounded-md border p-1.5 text-right text-sm focus:outline-none focus:ring-2 focus:ring-accent ${invalid ? 'border-red-400' : 'border-ink/20'}`} />
          pt
        </span>
      </label>
      <input type="range" min="6" max="120" step="0.5" value={Math.min(120, Math.max(6, value))}
        onChange={(e) => onChange(+e.target.value)} aria-label="Geser ukuran font" className="accent-accent" />
      {invalid && <span className="text-xs text-red-700">Masukkan angka 1 sampai 500.</span>}
    </div>
  );
}

export default function AnnotationInspector({ annotation: a, pageFonts, maxWidth, onText, onImageWidth, onDelete, onClose }) {
  if (!a) return null;
  const isText = a.type === 'text';
  const warn = isText && UNSUPPORTED.test(a.content);
  return (
    <aside className="flex w-64 shrink-0 flex-col gap-4 overflow-y-auto border-l border-ink/10 bg-white p-4" aria-label="Properti anotasi">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{a.original ? 'Teks asli' : isText ? 'Teks' : 'Gambar'}</h2>
        <button onClick={onClose} aria-label="Tutup panel" className="rounded p-1 hover:bg-ink/10"><X className="h-4 w-4" /></button>
      </div>

      {isText ? (
        <>
          <label className="flex flex-col gap-1 text-sm">Isi teks
            <textarea value={a.content} rows={4} onChange={(e) => onText({ content: e.target.value })}
              className="rounded-md border border-ink/20 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent" />
          </label>
          {warn && <p className="rounded bg-amber-50 p-2 text-xs text-amber-900">Ada karakter yang tidak didukung font standar (mis. emoji atau aksara non-Latin). Download akan gagal sampai karakter itu dihapus.</p>}

          <label className="flex flex-col gap-1 text-sm">Font
            <select value={a.fontKey ?? 'Helvetica'} onChange={(e) => onText({ fontKey: e.target.value })}
              className="rounded-md border border-ink/20 bg-white p-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent">
              {FONT_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          {pageFonts.length > 0 && (
            <div className="flex flex-col gap-1 text-xs text-ink/70">
              <span>Font di halaman ini:</span>
              <div className="flex flex-wrap gap-1">
                {pageFonts.map((f) => (
                  <button key={f.fontKey} onClick={() => onText({ fontKey: f.fontKey })} title={`Font asli: ${f.label}`}
                    className={`rounded border px-2 py-1 ${f.fontKey === a.fontKey ? 'border-accent bg-accent/10' : 'border-ink/20 hover:bg-ink/5'}`}>
                    {f.label} → {fontName(f.fontKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <FontSizeInput value={a.fontSize} onChange={(n) => onText({ fontSize: n })} />
          <label className="flex items-center justify-between text-sm">Warna
            <input type="color" value={a.color} onChange={(e) => onText({ color: e.target.value })} className="h-8 w-14 cursor-pointer rounded border border-ink/20" />
          </label>
          {a.original && (
            <p className="rounded bg-ink/5 p-2 text-xs text-ink/70">
              Font asli: <b>{a.original.fontLabel}</b>. Font tertanam di PDF tidak bisa dipakai untuk huruf baru, jadi dipadankan ke font standar terdekat.
            </p>
          )}
        </>
      ) : (
        <label className="flex flex-col gap-1 text-sm">Lebar: {Math.round(a.width)} pt
          <input type="range" min="20" max={Math.round(maxWidth)} value={Math.min(a.width, maxWidth)} onChange={(e) => onImageWidth(+e.target.value)} className="accent-accent" />
          <span className="text-xs text-ink/60">Atau seret kotak hijau di pojok gambar.</span>
        </label>
      )}

      <p className="text-xs text-ink/60">Klik dua kali teks di halaman untuk mengetik langsung (Esc untuk selesai). Seret untuk memindahkan; tahan Shift saat menyeret untuk menggeser lurus horizontal atau vertikal.</p>
      <button onClick={onDelete} className="mt-auto inline-flex items-center justify-center gap-2 rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50">
        {a.original ? <><RotateCcw className="h-4 w-4" /> Kembalikan teks asli</> : <><Trash2 className="h-4 w-4" /> Hapus anotasi</>}
      </button>
    </aside>
  );
}
