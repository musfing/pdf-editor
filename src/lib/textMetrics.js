export const LINE_HEIGHT = 1.2;  // kelipatan fontSize, dipakai CSS dan pdf-lib
export const BASELINE = 0.95;    // posisi baseline dari atas baris (kelipatan fontSize)

export const FONT_OPTIONS = [
  ['Helvetica', 'Helvetica / Arial'], ['Helvetica-Bold', 'Helvetica Bold'],
  ['Helvetica-Oblique', 'Helvetica Italic'], ['Helvetica-BoldOblique', 'Helvetica Bold Italic'],
  ['Times-Roman', 'Times'], ['Times-Bold', 'Times Bold'], ['Times-Italic', 'Times Italic'], ['Times-BoldItalic', 'Times Bold Italic'],
  ['Courier', 'Courier'], ['Courier-Bold', 'Courier Bold'], ['Courier-Oblique', 'Courier Italic'], ['Courier-BoldOblique', 'Courier Bold Italic'],
];

/** Padanan CSS untuk pratinjau; metrik Arial = Helvetica, Times New Roman = Times, Courier New = Courier. */
export function fontCss(key = 'Helvetica') {
  const family = key.startsWith('Times') ? '"Times New Roman", Times, serif'
    : key.startsWith('Courier') ? '"Courier New", Courier, monospace' : 'Helvetica, Arial, sans-serif';
  return { family, weight: /Bold/.test(key) ? 700 : 400, style: /Italic|Oblique/.test(key) ? 'italic' : 'normal' };
}

let ctx;
export function measureText(content, fontSize, fontKey) {
  ctx ??= document.createElement('canvas').getContext('2d');
  const f = fontCss(fontKey);
  ctx.font = `${f.style} ${f.weight} ${fontSize}px ${f.family}`;
  const lines = (content || ' ').split('\n');
  const width = Math.max(4, ...lines.map((l) => ctx.measureText(l || ' ').width));
  return { width, height: lines.length * fontSize * LINE_HEIGHT };
}
