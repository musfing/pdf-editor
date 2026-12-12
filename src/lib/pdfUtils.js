import pdfjsLib from './pdfjsSetup.js';
import { PasswordError, CorruptError } from './errors.js';
import { localToPage, pageToPdf } from './coordinates.js';
import { LINE_HEIGHT, BASELINE } from './textMetrics.js';
import { isDirty } from './annotations.js';

const MAX_BYTES = 200 * 1024 * 1024;

/** Membaca file lokal, memvalidasi, dan membuka dengan pdf.js. Semua di browser. */
export async function loadPdfSource(file, index) {
  if (file.size > MAX_BYTES) throw new CorruptError('File terlalu besar (maksimal 200 MB).');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = new TextDecoder().decode(bytes.subarray(0, 1024));
  if (!head.includes('%PDF')) throw new CorruptError('File ini bukan PDF yang valid.');
  try {
    const pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
    return { index, name: file.name, bytes, pdfjsDoc, numPages: pdfjsDoc.numPages };
  } catch (err) {
    if (err?.name === 'PasswordException') throw new PasswordError();
    if (['InvalidPDFException', 'MissingPDFException', 'FormatError'].includes(err?.name)) throw new CorruptError();
    throw new CorruptError(`Gagal membuka PDF: ${err?.message ?? 'kesalahan tidak diketahui'}`);
  }
}

const hexToRgb = (hex, rgb) => {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const dataUrlToBytes = (u) => Uint8Array.from(atob(u.split(',')[1]), (c) => c.charCodeAt(0));

/** Menggambar anotasi ke halaman pdf-lib memakai koordinat dari coordinates.js (rumus yang sama dengan layar). */
async function drawAnnotations(out, page, annotations, view, ctx) {
  const { degrees, rgb } = ctx.lib;
  for (const a of annotations) {
    if (a.type === 'text' && a.original) {
      if (!isDirty(a)) continue; // tidak diubah: biarkan teks asli
      const b = a.original.bbox; // tutup teks asli dengan warna latar
      page.drawRectangle({ x: view[0] + b.x, y: view[3] - (b.y + b.h), width: b.w, height: b.h, color: hexToRgb(a.original.bg, rgb), borderWidth: 0 });
    }
    const rotate = degrees(-a.angle); // pdf-lib: positif = berlawanan arah jarum jam
    if (a.type === 'text') {
      const key = a.fontKey ?? 'Helvetica';
      let font = ctx.fonts.get(key);
      if (!font) { font = await out.embedFont(key); ctx.fonts.set(key, font); }
      const lines = a.content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (!lines[i]) continue;
        const p = pageToPdf(localToPage(a, -a.width / 2, -a.height / 2 + i * a.fontSize * LINE_HEIGHT + BASELINE * a.fontSize), view);
        try {
          page.drawText(lines[i], { x: p.x, y: p.y, size: a.fontSize, font, color: hexToRgb(a.color, rgb), rotate });
        } catch {
          throw new Error(`Teks "${lines[i].slice(0, 30)}" memuat karakter yang tidak didukung font standar (mis. emoji atau aksara non-Latin). Hapus karakter tersebut lalu coba lagi.`);
        }
      }
    } else {
      let img = ctx.images.get(a.id);
      if (!img) {
        const bytes = dataUrlToBytes(a.dataUrl);
        img = a.mimeType === 'image/png' ? await out.embedPng(bytes) : await out.embedJpg(bytes);
        ctx.images.set(a.id, img);
      }
      const p = pageToPdf(localToPage(a, -a.width / 2, a.height / 2), view); // pojok kiri-bawah lokal
      page.drawImage(img, { x: p.x, y: p.y, width: a.width, height: a.height, rotate });
    }
  }
}

/** Menyusun PDF baru dari sources + pages (urutan array = urutan output), lengkap dengan anotasi. */
export async function exportPdf(sources, pages, onProgress) {
  const lib = await import('pdf-lib');
  const { PDFDocument, degrees } = lib;
  const out = await PDFDocument.create();
  const ctx = { lib, images: new Map(), fonts: new Map() };
  const srcDocs = new Map();

  try {
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const source = sources[p.sourcePdfIndex];
      let src = srcDocs.get(p.sourcePdfIndex);
      if (!src) { src = await PDFDocument.load(source.bytes); srcDocs.set(p.sourcePdfIndex, src); }

      const [copied] = await out.copyPages(src, [p.originalPageIndex]);
      copied.setRotation(degrees((copied.getRotation().angle + p.rotation) % 360));
      out.addPage(copied);

      if (p.annotations.length) {
        const view = (await source.pdfjsDoc.getPage(p.originalPageIndex + 1)).view; // sama dengan yang dipakai layar
        await drawAnnotations(out, copied, p.annotations, view, ctx);
      }
      onProgress?.(i + 1, pages.length);
      if (i % 5 === 4) await new Promise((r) => setTimeout(r));
    }
    return await out.save();
  } catch (err) {
    if (err instanceof CorruptError || /karakter yang tidak didukung/.test(err?.message)) throw err;
    throw new CorruptError(`Gagal menyusun PDF: ${err?.message ?? 'kesalahan tidak diketahui'}`);
  }
}

export function downloadBytes(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
