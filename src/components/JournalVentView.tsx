import { useRef, useState } from 'react';
import {
  HeartHandshake,
  ImagePlus,
  Flame,
  Plus,
  Download,
  Type as TypeIcon,
  Trash2,
} from 'lucide-react';

interface BackgroundPreset {
  id: string;
  label: string;
  style: string;
  imageUrl?: string;
}

interface EphemeralNote {
  id: string;
  text: string;
  createdAt: string;
}

interface JournalVentViewProps {
  onTrigger67: () => void;
}

const BACKGROUNDS: readonly BackgroundPreset[] = [
  {
    id: 'obsidian',
    label: 'Obsidiana en Calma',
    style:
      'radial-gradient(circle at 20% 20%, rgba(34, 197, 94, 0.14), transparent 55%), linear-gradient(160deg, #090F0C 0%, #111C16 100%)',
  },
  {
    id: 'forest-waves',
    label: 'Bosque Nocturno',
    style: 'linear-gradient(160deg, #0B120E 0%, #14241B 100%)',
    imageUrl: '/src/assets/images/incognito_dark_backdrop_1796209205100.jpg',
  },
  {
    id: 'midnight-rain',
    label: 'Lluvia de Medianoche',
    style:
      'radial-gradient(circle at 80% 15%, rgba(56, 189, 248, 0.14), transparent 50%), linear-gradient(160deg, #0B101B 0%, #141E30 100%)',
  },
  {
    id: 'aurora',
    label: 'Aurora Esmeralda',
    style:
      'radial-gradient(circle at 30% 80%, rgba(16, 185, 129, 0.22), transparent 55%), radial-gradient(circle at 80% 20%, rgba(52, 211, 153, 0.14), transparent 50%), #08120E',
  },
  {
    id: 'warm-dusk',
    label: 'Atardecer Suave',
    style:
      'radial-gradient(circle at 75% 25%, rgba(245, 158, 11, 0.16), transparent 55%), linear-gradient(160deg, #16110D 0%, #241913 100%)',
  },
];

export function JournalVentView({ onTrigger67 }: JournalVentViewProps) {
  const [text, setText] = useState('');
  const [notes, setNotes] = useState<EphemeralNote[]>([]);
  const [selectedBgId, setSelectedBgId] = useState<string>('obsidian');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<'base' | 'lg' | 'xl'>('lg');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const last67ValueRef = useRef(false);

  const activePreset = BACKGROUNDS.find((b) => b.id === selectedBgId) || BACKGROUNDS[0];

  const handleTextChange = (next: string) => {
    setText(next);
    const has67 = /\b67\b|67/.test(next);
    if (has67 && !last67ValueRef.current) {
      last67ValueRef.current = true;
      onTrigger67();
    } else if (!has67) {
      last67ValueRef.current = false;
    }
  };

  const handleUploadBackground = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomBgUrl(reader.result);
        setSelectedBgId('custom');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveNote = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (trimmed.includes('67')) {
      onTrigger67();
    }
    const time = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setNotes((prev) => [
      { id: `${Date.now()}`, text: trimmed, createdAt: time },
      ...prev,
    ]);
    setText('');
    last67ValueRef.current = false;
  };

  const handleBurnAll = () => {
    setText('');
    setNotes([]);
    last67ValueRef.current = false;
  };

  const handleDownloadTxt = () => {
    const combined = [
      ...notes.map((n) => `[${n.createdAt}]\n${n.text}`),
      text.trim() ? `[Borrador actual]\n${text.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n---\n\n');
    if (!combined) return;
    const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'desahogo-privado.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const textSizeClass =
    fontSize === 'base'
      ? 'text-sm leading-relaxed'
      : fontSize === 'lg'
        ? 'text-base leading-relaxed'
        : 'text-lg leading-relaxed';

  const bgImage =
    selectedBgId === 'custom' && customBgUrl
      ? customBgUrl
      : activePreset.imageUrl || null;

  return (
    <div
      className="relative h-full w-full overflow-y-auto text-[#E6ECE8]"
      style={{ background: activePreset.style }}
    >
      {bgImage && (
        <img
          src={bgImage}
          alt="Fondo elegido para tu espacio de desahogo"
          referrerPolicy="no-referrer"
          className="fixed inset-0 w-full h-full object-cover opacity-45 pointer-events-none select-none"
        />
      )}
      <div className="relative z-10 min-h-full bg-gradient-to-b from-[#070C09]/65 via-[#070C09]/55 to-[#070C09]/80">
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
          {/* Calm Header */}
          <header className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/10">
            <div className="flex items-start gap-3.5 max-w-xl">
              <div className="w-11 h-11 rounded-2xl bg-[#143324]/90 border border-[#22C55E]/40 text-[#4ADE80] flex items-center justify-center shrink-0">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold font-display">
                  Espacio de Desahogo Privado
                </h1>
                <p className="text-xs md:text-sm text-[#B6C7BD] mt-1 leading-relaxed">
                  Si te sientes solo o cargado, escribe aquí lo que llevas dentro. Nadie lo
                  lee, nada se guarda en disco y puedes cambiar el fondo a tu gusto.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadTxt}
                disabled={!text.trim() && notes.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs font-medium hover:bg-black/60 disabled:opacity-40 m3-transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Guardar .txt</span>
              </button>
              <button
                type="button"
                onClick={handleBurnAll}
                disabled={!text.trim() && notes.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#7F1D1D]/70 border border-[#EF4444]/40 text-[#FECACA] text-xs font-medium hover:bg-[#991B1B]/80 disabled:opacity-40 m3-transition whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Soltar y borrar</span>
              </button>
            </div>
          </header>

          {/* Background Picker & Text Size Bar */}
          <section className="rounded-2xl border border-white/10 bg-[#0B120E]/75 backdrop-blur-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#93A69B] mr-1">Fondos:</span>
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setSelectedBgId(bg.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium m3-transition whitespace-nowrap ${
                    selectedBgId === bg.id
                      ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                      : 'bg-white/5 text-[#D0DCD4] border border-white/10 hover:bg-white/10'
                  }`}
                >
                  {bg.label}
                </button>
              ))}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadBackground}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium m3-transition whitespace-nowrap ${
                  selectedBgId === 'custom'
                    ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                    : 'bg-white/5 text-[#D0DCD4] border border-white/10 hover:bg-white/10'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Subir fondo</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <TypeIcon className="w-3.5 h-3.5 text-[#93A69B] mr-1" />
              {(['base', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium m3-transition ${
                    fontSize === sz
                      ? 'bg-[#143324] text-[#4ADE80] border border-[#22C55E]/40'
                      : 'text-[#93A69B] hover:bg-white/5'
                  }`}
                >
                  {sz === 'base' ? 'Normal' : sz === 'lg' ? 'Grande' : 'Lectura'}
                </button>
              ))}
            </div>
          </section>

          {/* Main Venting Text Surface */}
          <section className="rounded-2xl border border-white/15 bg-[#0B120E]/80 backdrop-blur-md p-5 space-y-4 shadow-xl">
            <textarea
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              rows={9}
              placeholder="Escribe libremente lo que sientes... No hay límites ni nadie observando. Cuando termines puedes guardarlo como nota en esta sesión o quemarlo para soltarlo."
              aria-label="Texto de desahogo"
              className={`w-full bg-transparent outline-none resize-y text-[#E6ECE8] placeholder:text-[#93A69B]/60 ${textSizeClass}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="text-xs text-[#93A69B] font-mono tabular-nums">
                {wordCount} palabras · {text.length} caracteres · Atajo: Z
              </div>

              <button
                type="button"
                onClick={handleSaveNote}
                disabled={!text.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-semibold hover:opacity-95 disabled:opacity-40 m3-transition whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Dejar nota en mi muro</span>
              </button>
            </div>
          </section>

          {/* Session Notes Wall */}
          {notes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-[#93A69B]">
                Notas de esta sesión (se borran al cerrar)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {notes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-2xl border border-white/10 bg-[#0B120E]/75 backdrop-blur-md p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#93A69B]">
                      <span className="font-mono tabular-nums">{note.createdAt}</span>
                      <button
                        type="button"
                        aria-label="Eliminar nota"
                        onClick={() =>
                          setNotes((prev) => prev.filter((item) => item.id !== note.id))
                        }
                        className="p-1 rounded hover:bg-white/10 text-[#93A69B] hover:text-[#FECACA]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-sm text-[#E6ECE8] whitespace-pre-wrap leading-relaxed">
                      {note.text}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
