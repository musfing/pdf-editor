import assert from 'node:assert/strict';
import { buildRuns, fontKeyFrom } from './textRuns.js';

assert.equal(fontKeyFrom({ name: 'ABCDEF+Arial-BoldMT' }), 'Helvetica-Bold');
assert.equal(fontKeyFrom({ name: 'TimesNewRomanPS-ItalicMT' }), 'Times-Italic');
assert.equal(fontKeyFrom({ name: 'CourierNewPSMT' }), 'Courier');
assert.equal(fontKeyFrom({ name: 'Calibri', serif: true }), 'Helvetica');
assert.equal(fontKeyFrom({ name: 'Unknown', bold: true, italic: true }), 'Helvetica-BoldOblique');

const t = (str, x, w, y = 700, fontName = 'f1') => ({ str, transform: [12, 0, 0, 12, x, y], width: w, fontName });
const runs = buildRuns([t('Hello', 100, 30), t('world', 134, 30), t('Far', 300, 20), t('Baris2', 100, 40, 680)],
  [0, 0, 600, 800], () => ({ name: 'Arial' }));
assert.deepEqual(runs.map((r) => r.str), ['Hello world', 'Far', 'Baris2']);
assert.equal(runs[0].y, 100);            // baseline di ruang halaman (kiri-atas)
assert.equal(runs[0].width, 64);         // 100 -> 164
console.log('textRuns.js: semua tes lulus');
