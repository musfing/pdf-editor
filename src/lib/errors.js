export class PasswordError extends Error {
  constructor(msg = 'File ini diproteksi password. Buka proteksinya terlebih dahulu, lalu unggah ulang.') {
    super(msg); this.name = 'PasswordError';
  }
}
export class CorruptError extends Error {
  constructor(msg = 'File tidak dapat dibaca. Kemungkinan rusak atau bukan PDF yang valid.') {
    super(msg); this.name = 'CorruptError';
  }
}
