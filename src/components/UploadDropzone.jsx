import { useRef, useState } from 'react';
import { FileUp, ShieldCheck } from 'lucide-react';

export default function UploadDropzone({ onFile }) {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);

  const pick = (files) => {
    const f = files?.[0];
    if (f) onFile(f);
  };

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Edit PDF tanpa mengunggah ke mana pun</h1>
        <p className="mt-2 text-ink/70">Berkas dibuka dan disimpan langsung di browser Anda.</p>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
        className={`flex w-full max-w-xl flex-col items-center gap-3 rounded-xl border-2 border-dashed px-8 py-16 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          over ? 'border-accent bg-accent/10' : 'border-ink/30 bg-white hover:border-accent'
        }`}
      >
        <FileUp className="h-10 w-10 text-accent" />
        <span className="text-lg font-medium">Tarik file PDF ke sini</span>
        <span className="text-sm text-ink/60">atau klik untuk memilih dari perangkat</span>
      </button>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden"
        onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />

      <p className="flex items-center gap-2 text-sm text-ink/60">
        <ShieldCheck className="h-4 w-4" /> File tidak pernah meninggalkan perangkat Anda.
      </p>
    </div>
  );
}
