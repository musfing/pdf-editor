import { useEffect, useState } from 'react';
import { buildRuns } from '../lib/textRuns.js';

/**
 * Geometri halaman tanpa rotasi (view box, W x H, rotasi bawaan) + teks asli (runs, fonts, dominant).
 * Geometri tersedia lebih dulu; teks menyusul setelah font selesai dimuat pdf.js.
 */
export function usePageGeometry(pdfjsDoc, pageIndex) {
  const [geo, setGeo] = useState(null);

  useEffect(() => {
    setGeo(null);
    if (!pdfjsDoc || pageIndex == null || pageIndex < 0) return;
    let cancelled = false;

    (async () => {
      const page = await pdfjsDoc.getPage(pageIndex + 1);
      if (cancelled) return;
      const [x0, y0, x1, y1] = page.view;
      const base = { view: page.view, W: x1 - x0, H: y1 - y0, base: ((page.rotate % 360) + 360) % 360, runs: [], fonts: [], dominant: null };
      setGeo(base);

      try {
        const tc = await page.getTextContent();
        try { await page.getOperatorList(); } catch { /* font info jatuh ke heuristik */ }
        const infoOf = (fn) => {
          try {
            if (page.commonObjs.has(fn)) {
              const f = page.commonObjs.get(fn);
              return { name: f.name, bold: f.bold, italic: f.italic, mono: f.isMonospace, serif: f.isSerifFont };
            }
          } catch { /* belum tersedia */ }
          const fam = tc.styles?.[fn]?.fontFamily ?? '';
          return { name: fam, mono: /mono/.test(fam), serif: fam === 'serif' };
        };
        const runs = buildRuns(tc.items, page.view, infoOf);

        const byKey = new Map(); // font dominan = paling banyak karakternya
        const fonts = new Map();
        for (const r of runs) {
          const k = `${r.fontKey}|${Math.round(r.fontSize * 2) / 2}`;
          byKey.set(k, (byKey.get(k) ?? 0) + r.str.length);
          if (!fonts.has(r.fontKey)) fonts.set(r.fontKey, { fontKey: r.fontKey, label: r.fontLabel });
        }
        const top = [...byKey.entries()].sort((a, b) => b[1] - a[1])[0];
        const dominant = top ? { fontKey: top[0].split('|')[0], fontSize: +top[0].split('|')[1] } : null;
        if (!cancelled) setGeo({ ...base, runs, fonts: [...fonts.values()], dominant });
      } catch { /* tanpa teks asli: fitur anotasi tetap jalan */ }
    })();

    return () => { cancelled = true; };
  }, [pdfjsDoc, pageIndex]);

  return geo;
}
