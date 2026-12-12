import { useEffect, useRef } from 'react';
import { Move } from 'lucide-react';
import { pageToDisplay, displayDeltaToPage, rotateVec, resizeKeepTopLeft } from '../lib/coordinates.js';
import { LINE_HEIGHT, fontCss } from '../lib/textMetrics.js';
import { isDirty } from '../lib/annotations.js';

/** Kotak ruang halaman -> kotak tampilan (poin) pada rotasi R. */
function displayBox(b, R, W, H) {
  const p1 = pageToDisplay(b.x, b.y, R, W, H), p2 = pageToDisplay(b.x + b.w, b.y + b.h, R, W, H);
  return { x: Math.min(p1.x, p2.x), y: Math.min(p1.y, p2.y), w: Math.abs(p2.x - p1.x), h: Math.abs(p2.y - p1.y) };
}

/** Kolom ketik langsung di atas halaman; nilai = a.content sehingga otomatis sinkron dengan panel kanan. */
function InlineEditor({ a, scale, onInput, onStop }) {
  const ref = useRef(null);
  const f = fontCss(a.fontKey);
  useEffect(() => {
    const el = ref.current;
    el.focus();
    if (a.original) el.setSelectionRange(el.value.length, el.value.length); else el.select(); // teks baru: langsung timpa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <textarea
      ref={ref} value={a.content} wrap="off" spellCheck={false} aria-label="Ketik teks"
      onChange={(e) => onInput(e.target.value)}
      onBlur={onStop}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onStop(); } e.stopPropagation(); }}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute', left: 0, top: 0, width: (a.width + a.fontSize * 0.6) * scale, height: a.height * scale,
        margin: 0, padding: 0, border: 0, outline: 'none', resize: 'none', overflow: 'hidden', background: 'transparent',
        whiteSpace: 'pre', color: a.color, caretColor: a.color, fontSize: a.fontSize * scale, lineHeight: LINE_HEIGHT,
        fontFamily: f.family, fontWeight: f.weight, fontStyle: f.style, cursor: 'text',
      }}
    />
  );
}

export default function AnnotationLayer({ annotations, selectedId, geo, R, scale, editText, editingId, onSelect, onChange, onPickRun, onStartEdit, onStopEdit, onTextInput }) {
  const drag = useRef(null);
  const { W, H } = geo;

  const start = (e, a, mode) => {
    e.stopPropagation();
    onSelect(a.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, id: a.id, sx: e.clientX, sy: e.clientY, a };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    let ddx = (e.clientX - d.sx) / scale, ddy = (e.clientY - d.sy) / scale; // selisih layar (poin)
    if (d.mode === 'move') {
      if (e.shiftKey) { // Shift: kunci ke satu sumbu (horizontal/vertikal) sesuai arah kursor
        if (!d.axis && Math.hypot(ddx, ddy) * scale > 4) d.axis = Math.abs(ddx) >= Math.abs(ddy) ? 'x' : 'y';
        if (d.axis === 'x') ddy = 0; else if (d.axis === 'y') ddx = 0; else { ddx = 0; ddy = 0; }
      } else d.axis = null; // tanpa Shift: bebas ke segala arah
    }
    const dp = displayDeltaToPage(ddx, ddy, R);
    if (d.mode === 'move') {
      onChange(d.id, { x: d.a.x + dp.x, y: d.a.y + dp.y });
    } else {
      const l = rotateVec(dp.x, dp.y, -d.a.angle);
      const w = Math.max(10, d.a.width + l.x);
      onChange(d.id, resizeKeepTopLeft(d.a, w, (w * d.a.height) / d.a.width));
    }
  };
  const end = () => { drag.current = null; };

  // Teks asli yang sedang diedit (diubah atau dipilih) tidak perlu hotspot lagi
  const busyRuns = new Set(annotations.filter((a) => a.original && (isDirty(a) || a.id === selectedId)).map((a) => a.original.runId));
  const px = (v) => v * scale;

  return (
    <div className="absolute inset-0 overflow-hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) onSelect(null); }}>
      {/* 1. Penutup teks asli yang sudah diubah */}
      {annotations.filter((a) => a.original && (isDirty(a) || a.id === editingId)).map((a) => {
        const b = displayBox(a.original.bbox, R, W, H);
        return <div key={`cover-${a.id}`} className="pointer-events-none absolute"
          style={{ left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h), background: a.original.bg }} />;
      })}

      {/* 2. Hotspot teks asli */}
      {editText && geo.runs.filter((r) => !busyRuns.has(r.id)).map((r) => {
        const b = displayBox({ x: r.x, y: r.y - 0.85 * r.fontSize, w: r.width, h: 1.1 * r.fontSize }, R, W, H);
        return (
          <button key={r.id} type="button" aria-label={`Edit teks: ${r.str}`}
            onClick={() => onPickRun(r, b)}
            className="absolute cursor-text rounded-sm hover:bg-accent/15 hover:outline hover:outline-1 hover:outline-accent focus:outline focus:outline-2 focus:outline-accent"
            style={{ left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h) }} />
        );
      })}

      {/* 3. Anotasi (teks/gambar baru dan teks asli yang diedit) */}
      {annotations.filter((a) => !a.original || isDirty(a) || a.id === selectedId).map((a) => {
        const c = pageToDisplay(a.x, a.y, R, W, H);
        const selected = a.id === selectedId;
        const f = fontCss(a.fontKey);
        return (
          <div
            key={a.id}
            onPointerDown={(e) => start(e, a, 'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
            onDoubleClick={() => { if (a.type === 'text') onStartEdit(a.id); }}
            className={`absolute cursor-move select-none ${selected ? 'outline outline-2 outline-dashed outline-accent' : 'hover:outline hover:outline-1 hover:outline-accent/60'}`}
            style={{
              left: px(c.x) - px(a.width) / 2, top: px(c.y) - px(a.height) / 2, width: px(a.width), height: px(a.height),
              transform: `rotate(${(R + a.angle) % 360}deg)`, touchAction: 'none',
            }}
          >
            {a.type === 'text' ? (
              <>
                {a.id === editingId ? (
                  <>
                    <InlineEditor a={a} scale={scale} onInput={onTextInput} onStop={() => onStopEdit(a.id)} />
                    <span
                      onMouseDown={(e) => e.preventDefault()} /* jangan memindahkan fokus dari kolom ketik */
                      onPointerDown={(e) => start(e, a, 'move')}
                      title="Seret untuk memindahkan (tahan Shift untuk lurus)" aria-label="Pindahkan kotak teks"
                      className="absolute -top-5 left-0 flex h-5 w-5 cursor-move items-center justify-center rounded-t bg-accent text-white">
                      <Move className="h-3 w-3" />
                    </span>
                  </>
                ) : (!a.original || isDirty(a)) && (
                  <div style={{ whiteSpace: 'pre', color: a.color, fontSize: px(a.fontSize), lineHeight: LINE_HEIGHT,
                    fontFamily: f.family, fontWeight: f.weight, fontStyle: f.style }}>{a.content}</div>
                )}
              </>
            ) : (
              <img src={a.dataUrl} alt="" draggable={false} className="pointer-events-none h-full w-full select-none" />
            )}
            {selected && a.type === 'image' && (
              <span onPointerDown={(e) => start(e, a, 'resize')} aria-label="Ubah ukuran"
                className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-accent" />
            )}
          </div>
        );
      })}
    </div>
  );
}
