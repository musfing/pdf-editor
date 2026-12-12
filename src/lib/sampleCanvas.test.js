import assert from 'node:assert/strict';
import { sampleColors } from './sampleCanvas.js';

// Canvas palsu 120x60: latar putih, garis horizontal (y=12), garis vertikal (x=10), dan "teks" hitam di x30..70, y25..38
const W = 120, H = 60, buf = new Uint8ClampedArray(W * H * 4).fill(255);
const black = (x, y) => { const i = (y * W + x) * 4; buf[i] = buf[i + 1] = buf[i + 2] = 0; };
for (let x = 0; x < W; x++) black(x, 12);
for (let y = 0; y < H; y++) black(10, y);
for (let y = 25; y <= 38; y++) for (let x = 30; x <= 70; x++) black(x, y);
const canvas = { width: W, height: H, getContext: () => ({
  getImageData: (x, y, w, h) => { const out = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 4; c++) out[(j * w + i) * 4 + c] = buf[((y + j) * W + x + i) * 4 + c];
    return { data: out }; } }) };

const s = sampleColors(canvas, { x: 10, y: 10, w: 100, h: 40 });
assert.equal(s.bg, '#ffffff');
assert.equal(s.fg, '#000000');
assert.deepEqual(s.ink, { x: 30, y: 25, w: 41, h: 14 }); // garis tabel tidak ikut terhitung
console.log('sampleCanvas.js: semua tes lulus');
