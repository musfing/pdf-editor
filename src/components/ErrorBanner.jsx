import { AlertTriangle, X } from 'lucide-react';

export default function ErrorBanner({ error, onClose }) {
  if (!error) return null;
  const title = error.name === 'PasswordError' ? 'PDF diproteksi password'
    : error.name === 'CorruptError' ? 'PDF tidak dapat dibuka' : 'Terjadi kesalahan';
  return (
    <div className="flex items-start gap-3 border-b border-red-300 bg-red-50 px-4 py-3 text-red-900" role="alert">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        <p>{error.message}</p>
      </div>
      <button onClick={onClose} aria-label="Tutup pesan" className="rounded p-1 hover:bg-red-100"><X className="h-4 w-4" /></button>
    </div>
  );
}
