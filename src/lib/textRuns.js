/** Memetakan info font pdf.js ke salah satu 12 font standar PDF (nama = StandardFonts pdf-lib). */
export function fontKeyFrom({ name = '', bold, italic, mono, serif } = {}) {
  const n = name.replace(/^[A-Z]{6}\+/, '').toLowerCase();
  const isMono = mono || /courier|mono|consolas|menlo|typewriter/.test(n);
  const isSerif = !isMono && !/sans|arial|helvetica|calibri|verdana|tahoma/.test(n)
    && (serif || /times|georgia|garamond|palatino|minion|cambria|bookman|century|serif/.test(n));
  const b = bold || /bold|black|heavy|semibold|demi/.test(n);
  const i = italic || /italic|oblique/.test(n);
  if (isSerif) return b && i ? 'Times-BoldItalic' : b ? 'Times-Bold' : i ? 'Times-Italic' : 'Times-Roman';
  return (isMono ? 'Courier' : 'Helvetica') + (b && i ? '-BoldOblique' : b ? '-Bold' : i ? '-Oblique' : '');
}

/**
 * Menggabungkan item teks pdf.js yang bersebelahan (font, ukuran, baseline sama) menjadi satu "run" per baris.
 * Koordinat hasil: ruang halaman (kiri-atas, poin). y = posisi BASELINE. Hanya teks horizontal yang diproses.
 */
export function buildRuns(items, view, infoOf) {
  const runs = [];
  let cur = null;
  const flush = () => { if (cur && cur.str.trim()) runs.push(cur); cur = null; };

  for (const it of items) {
    if (!it.str) continue;
    const [a, b, , d, e, f] = it.transform;
    const fs = Math.hypot(a, b);
    if (!(fs > 0) || Math.abs(b) > 0.01 * fs || a <= 0 || d <= 0) { flush(); continue; } // miring/vertikal/terbalik: lewati
    const x = e - view[0], y = view[3] - f;
    const gap = cur ? x - (cur.x + cur.width) : 0;
    if (cur && it.fontName === cur.fontName && Math.abs(fs - cur.fontSize) < 0.5
        && Math.abs(y - cur.y) < fs * 0.2 && gap > -fs * 0.3 && gap < fs * 0.6) {
      const space = gap > fs * 0.15 && !cur.str.endsWith(' ') && !it.str.startsWith(' ');
      cur.str += (space ? ' ' : '') + it.str;
      cur.width = x + it.width - cur.x;
    } else {
      flush();
      const info = infoOf(it.fontName);
      cur = {
        id: `t${runs.length}`, str: it.str, x, y, width: it.width, fontSize: fs, fontName: it.fontName,
        fontKey: fontKeyFrom(info), fontLabel: (info.name || it.fontName).replace(/^[A-Z]{6}\+/, ''),
      };
    }
  }
  flush();
  runs.forEach((r, i) => { r.id = `t${i}`; });
  return runs;
}
