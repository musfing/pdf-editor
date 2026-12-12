import { Loader2 } from 'lucide-react';

export default function LoadingOverlay({ label = 'Memuat…', progress }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-paper/80 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 rounded-lg bg-white px-8 py-6 shadow-lg">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
        <p className="text-sm font-medium">{label}</p>
        {progress != null && <p className="text-xs text-ink/60">{progress}</p>}
      </div>
    </div>
  );
}
