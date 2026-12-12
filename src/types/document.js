/**
 * @typedef {Object} Annotation  (dipakai mulai Fase 3; koordinat dalam poin, ruang tampilan kiri-atas)
 * @property {string} id
 * @property {'text'|'image'} type
 * @property {number} x @property {number} y @property {number} width @property {number} height
 *
 * @typedef {Object} PageState
 * @property {string} id
 * @property {number} sourcePdfIndex
 * @property {number} originalPageIndex   0-based di sumber
 * @property {0|90|180|270} rotation      rotasi tambahan dari user
 * @property {Annotation[]} annotations
 *
 * @typedef {Object} Source
 * @property {number} index
 * @property {string} name
 * @property {Uint8Array} bytes           tidak pernah dimodifikasi
 * @property {import('pdfjs-dist').PDFDocumentProxy} pdfjsDoc
 */
export {};
