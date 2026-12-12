// Jalankan: npm run test:coords
import assert from 'node:assert/strict';
import { pageToDisplay, displayToPage, displayDeltaToPage, displaySize, rotateVec, pageToPdf, resizeKeepTopLeft } from './coordinates.js';

const W = 600, H = 800, close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// Sudut halaman: kiri-atas, kanan-atas, kanan-bawah -> posisi tampilan yang diharapkan per rotasi
const expected = {
  0: [[0, 0], [W, 0], [W, H]],
  90: [[H, 0], [H, W], [0, W]],
  180: [[W, H], [0, H], [0, 0]],
  270: [[0, W], [0, 0], [H, 0]],
};
for (const R of [0, 90, 180, 270]) {
  [[0, 0], [W, 0], [W, H]].forEach(([px, py], i) => {
    const d = pageToDisplay(px, py, R, W, H);
    close(d.x, expected[R][i][0]); close(d.y, expected[R][i][1]);
    const back = displayToPage(d.x, d.y, R, W, H); // bolak-balik harus kembali
    close(back.x, px); close(back.y, py);
  });
  // selisih: vektor kecil harus konsisten dengan selisih dua titik
  const a = pageToDisplay(100, 100, R, W, H), b = pageToDisplay(130, 90, R, W, H);
  const dp = displayDeltaToPage(b.x - a.x, b.y - a.y, R);
  close(dp.x, 30); close(dp.y, -10);
  const s = displaySize(W, H, R); assert.equal(s.width, R % 180 ? H : W);
}
// Teks harus tegak di layar: angle = 360 - R, total putaran layar = R + angle = 0 (mod 360)
for (const R of [0, 90, 180, 270]) assert.equal((R + ((360 - R) % 360)) % 360, 0);
// pdf-lib: pojok kiri-atas view box = (x0, y1)
assert.deepEqual(pageToPdf({ x: 0, y: 0 }, [10, 20, 610, 820]), { x: 10, y: 820 });
// resize menjaga pojok kiri-atas lokal
const a = { x: 100, y: 100, width: 40, height: 20, angle: 90 };
const tl = (q) => { const v = rotateVec(-q.width / 2, -q.height / 2, q.angle); return [q.x + v.x, q.y + v.y]; };
const r = { ...a, ...resizeKeepTopLeft(a, 80, 40) };
close(tl(a)[0], tl(r)[0]); close(tl(a)[1], tl(r)[1]);
console.log('coordinates.js: semua tes lulus');
