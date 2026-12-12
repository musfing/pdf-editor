const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const INK_DIST2 = 25 * 25;   // piksel dianggap "tinta" jika cukup berbeda dari latar
const LINE_FRACTION = 0.85;  // baris/kolom yang hampir seluruhnya tinta = garis tabel, bukan huruf

/**
 * Dari kotak r (piksel canvas) memperkirakan:
 *  - bg: warna latar (cincin piksel di luar kotak)
 *  - fg: warna teks (piksel terjauh dari latar, di luar garis)
 *  - ink: kotak ketat yang hanya membungkus huruf; garis tabel/border di dalam kotak DIABAIKAN
 */
export function sampleColors(canvas, r) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cw = canvas.width, ch = canvas.height;
  const clamp = (v, max) => Math.max(0, Math.min(max - 1, Math.round(v)));
  const counts = new Map();
  const m = 3, steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    for (const [x, y] of [[r.x + t * r.w, r.y - m], [r.x + t * r.w, r.y + r.h + m], [r.x - m, r.y + t * r.h], [r.x + r.w + m, r.y + t * r.h]]) {
      const d = ctx.getImageData(clamp(x, cw), clamp(y, ch), 1, 1).data;
      const k = `${d[0] >> 4},${d[1] >> 4},${d[2] >> 4}`;
      const e = counts.get(k) ?? { n: 0, c: [d[0], d[1], d[2]] };
      e.n++; counts.set(k, e);
    }
  }
  const bg = [...counts.values()].sort((a, b) => b.n - a.n)[0].c;

  const x0 = clamp(r.x, cw), y0 = clamp(r.y, ch);
  const w = Math.max(1, Math.min(cw - x0, Math.round(r.w))), h = Math.max(1, Math.min(ch - y0, Math.round(r.h)));
  const px = ctx.getImageData(x0, y0, w, h).data;
  const isInk = (i) => (px[i] - bg[0]) ** 2 + (px[i + 1] - bg[1]) ** 2 + (px[i + 2] - bg[2]) ** 2 > INK_DIST2;

  const rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isInk((y * w + x) * 4)) { rows[y]++; cols[x]++; }
  const rowLine = (y) => w >= 6 && rows[y] > LINE_FRACTION * w;
  const colLine = (x) => h >= 6 && cols[x] > LINE_FRACTION * h;

  let minX = w, maxX = -1, minY = h, maxY = -1, best = [0, 0, 0], bestD = 0;
  for (let y = 0; y < h; y++) {
    if (rowLine(y)) continue;
    for (let x = 0; x < w; x++) {
      if (colLine(x)) continue;
      const i = (y * w + x) * 4;
      if (!isInk(i)) continue;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      const d = (px[i] - bg[0]) ** 2 + (px[i + 1] - bg[1]) ** 2 + (px[i + 2] - bg[2]) ** 2;
      if (d > bestD) { bestD = d; best = [px[i], px[i + 1], px[i + 2]]; }
    }
  }
  return {
    bg: hex(...bg),
    fg: bestD < 30 * 30 ? '#000000' : hex(...best),
    ink: maxX < 0 ? null : { x: x0 + minX, y: y0 + minY, w: maxX - minX + 1, h: maxY - minY + 1 },
  };
}
