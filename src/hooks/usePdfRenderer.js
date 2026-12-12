import { useEffect, useState } from 'react';

/**
 * Render satu halaman pdf.js ke <canvas>. Membatalkan render lama saat dependensi berubah.
 * `rotation` = rotasi tambahan user; rotasi bawaan file dijumlahkan di sini.
 */
export function useRenderPage({ pdfjsDoc, pageIndex, rotation = 0, scale, canvasRef, enabled = true }) {
  const [state, setState] = useState({ loading: true, error: null, size: null });

  useEffect(() => {
    if (!enabled || !pdfjsDoc) return;
    let cancelled = false;
    let task = null;
    setState((s) => ({ ...s, loading: true, error: null }));

    (async () => {
      try {
        const page = await pdfjsDoc.getPage(pageIndex + 1);
        if (cancelled) return;
        const viewport = page.getViewport({ scale, rotation: (page.rotate + rotation) % 360 });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        const ctx = canvas.getContext('2d');
        task = page.render({
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        await task.promise;
        if (!cancelled) setState({ loading: false, error: null, size: { width: viewport.width, height: viewport.height } });
      } catch (err) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        setState({ loading: false, error: err, size: null });
      }
    })();

    return () => { cancelled = true; task?.cancel(); };
  }, [pdfjsDoc, pageIndex, rotation, scale, enabled, canvasRef]);

  return state;
}
