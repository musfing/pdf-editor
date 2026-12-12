/**
 * Sumber kebenaran tunggal untuk konversi koordinat (dipakai AnnotationLayer DAN exportPdf).
 *
 * RUANG HALAMAN ("page space"): halaman TANPA rotasi apa pun, satuan poin PDF, titik asal kiri-atas
 * (sumbu Y turun), relatif terhadap pojok kiri-atas view box (CropBox). W, H = ukuran view box.
 * Anotasi disimpan di ruang ini: (x, y) = PUSAT kotak, (width, height) = ukuran pada bingkai lokalnya,
 * angle = putaran searah jarum jam bingkai lokal tsb terhadap ruang halaman.
 * R = rotasi tampilan total = (rotasi bawaan file + rotasi user) % 360, searah jarum jam.
 */
const rad = (d) => (d * Math.PI) / 180;

export const displaySize = (W, H, R) => (R === 90 || R === 270 ? { width: H, height: W } : { width: W, height: H });

export function pageToDisplay(px, py, R, W, H) {
  switch (R) {
    case 90: return { x: H - py, y: px };
    case 180: return { x: W - px, y: H - py };
    case 270: return { x: py, y: W - px };
    default: return { x: px, y: py };
  }
}

export function displayToPage(dx, dy, R, W, H) {
  switch (R) {
    case 90: return { x: dy, y: H - dx };
    case 180: return { x: W - dx, y: H - dy };
    case 270: return { x: W - dy, y: dx };
    default: return { x: dx, y: dy };
  }
}

/** Selisih (vektor) layar -> selisih ruang halaman. */
export function displayDeltaToPage(dx, dy, R) {
  switch (R) {
    case 90: return { x: dy, y: -dx };
    case 180: return { x: -dx, y: -dy };
    case 270: return { x: -dy, y: dx };
    default: return { x: dx, y: dy };
  }
}

/** Putar vektor searah jarum jam (sumbu Y turun) sebesar deg. */
export function rotateVec(x, y, deg) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return { x: x * c - y * s, y: x * s + y * c };
}

/** Titik (lx, ly) pada bingkai lokal anotasi (asal = pusat) -> ruang halaman. */
export function localToPage(a, lx, ly) {
  const v = rotateVec(lx, ly, a.angle);
  return { x: a.x + v.x, y: a.y + v.y };
}

/** Ruang halaman -> koordinat pdf-lib (kiri-bawah, Y naik). view = [x0, y0, x1, y1] dari pdf.js. */
export const pageToPdf = (p, view) => ({ x: view[0] + p.x, y: view[3] - p.y });

/** Ubah ukuran dengan pojok kiri-atas (bingkai lokal) tetap di tempat. */
export function resizeKeepTopLeft(a, w, h) {
  const v = rotateVec((w - a.width) / 2, (h - a.height) / 2, a.angle);
  return { width: w, height: h, x: a.x + v.x, y: a.y + v.y };
}
