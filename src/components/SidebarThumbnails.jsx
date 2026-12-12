import { useEffect, useRef, useState } from 'react';
import { useRenderPage } from '../hooks/usePdfRenderer.js';

const THUMB_SCALE = 0.3;

function Thumb({ page, source, number, active, onSelect, liProps, dropMark }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } },
      { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => { if (active) wrapRef.current?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const { loading } = useRenderPage({
    pdfjsDoc: source?.pdfjsDoc, pageIndex: page.originalPageIndex, rotation: page.rotation,
    scale: THUMB_SCALE, canvasRef, enabled: visible,
  });

  return (
    <li ref={wrapRef} {...liProps} className={`rounded-md ${dropMark ? 'border-t-4 border-accent' : 'border-t-4 border-transparent'}`}>
      <button
        onClick={() => onSelect(page.id)}
        aria-current={active ? 'page' : undefined}
        className={`flex w-full cursor-grab flex-col items-center gap-1 rounded-md p-2 active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          active ? 'bg-accent/15 ring-2 ring-accent' : 'hover:bg-ink/5'
        }`}
      >
        <div className="relative flex min-h-[80px] items-center justify-center bg-white shadow-sm">
          <canvas ref={canvasRef} className="pointer-events-none block max-w-full" />
          {loading && <div className="absolute inset-0 animate-pulse bg-ink/5" />}
        </div>
        <span className="text-xs text-ink/70">{number}</span>
      </button>
    </li>
  );
}

export default function SidebarThumbnails({ pages, sources, activePageId, onSelect, onMove }) {
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const reset = () => { setDragId(null); setOverId(null); };

  return (
    <aside className="flex w-44 shrink-0 flex-col border-r border-ink/10 bg-panel" aria-label="Daftar halaman">
      <div className="border-b border-ink/10 px-3 py-2">
        <p className="text-sm font-medium">{pages.length} halaman</p>
        <p className="text-xs text-ink/60">Seret untuk mengurutkan</p>
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto p-2">
        {pages.map((p, i) => (
          <Thumb
            key={p.id} page={p} number={i + 1} source={sources[p.sourcePdfIndex]}
            active={p.id === activePageId} onSelect={onSelect}
            dropMark={dragId && overId === p.id && dragId !== p.id}
            liProps={{
              draggable: true,
              onDragStart: (e) => { setDragId(p.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.id); },
              onDragOver: (e) => { e.preventDefault(); if (overId !== p.id) setOverId(p.id); },
              onDrop: (e) => { e.preventDefault(); if (dragId && dragId !== p.id) onMove(dragId, i); reset(); },
              onDragEnd: reset,
            }}
          />
        ))}
      </ul>
    </aside>
  );
}
