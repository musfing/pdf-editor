/** Anotasi hasil edit teks asli punya `original`; tanpa perubahan ia tidak digambar saat ekspor. */
export function isDirty(a) {
  const o = a.original;
  if (!o) return true;
  return a.content !== o.str || a.fontKey !== o.fontKey || a.fontSize !== o.fontSize || a.color !== o.color
    || Math.abs(a.x - o.cx) > 0.01 || Math.abs(a.y - o.cy) > 0.01;
}
