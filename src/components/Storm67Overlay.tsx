import { useEffect, useState } from 'react';
import { X, AlertOctagon } from 'lucide-react';

interface FloatingWindow {
  id: number;
  x: number;
  y: number;
  w: number;
  title: string;
  accent: 'green' | 'red' | 'amber';
}

interface Storm67OverlayProps {
  open: boolean;
  onStop: () => void;
}

const BODRIO_LINE = 'el 67 es un bodrio';
const BODRIO_KILO_BLOCK = Array.from({ length: 180 }, () => BODRIO_LINE).join(' · ');

export function Storm67Overlay({ open, onStop }: Storm67OverlayProps) {
  const [windows, setWindows] = useState<FloatingWindow[]>([]);
  const [totalSpawned, setTotalSpawned] = useState(0);

  useEffect(() => {
    if (!open) {
      setWindows([]);
      setTotalSpawned(0);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onStop();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let counter = 0;
    const accents: Array<'green' | 'red' | 'amber'> = ['red', 'green', 'amber'];
    const titles = [
      'Aviso del Sistema #',
      'Ventana Crítica #',
      'Reporte 67 #',
      'Alerta Bodrio #',
    ];

    const spawnBurst = (count: number) => {
      setWindows((prev) => {
        const next = [...prev];
        for (let i = 0; i < count; i++) {
          counter++;
          next.push({
            id: counter,
            x: 4 + Math.random() * 72,
            y: 4 + Math.random() * 72,
            w: 230 + Math.floor(Math.random() * 110),
            title: `${titles[counter % titles.length]}${counter}`,
            accent: accents[counter % accents.length],
          });
        }
        // Keep DOM light while maintaining continuous unstoppable flood
        return next.slice(-55);
      });
      setTotalSpawned((n) => n + count);
    };

    // Initial wave + unstoppable continuous stream
    spawnBurst(8);
    const interval = window.setInterval(() => {
      spawnBurst(3);
    }, 110);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onStop]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Tormenta 67"
      className="fixed inset-0 z-[90] bg-[#0B120E]/95 overflow-hidden select-none"
    >
      {/* Massive kilo-text backdrop repeating "el 67 es un bodrio" */}
      <div className="absolute inset-0 p-4 overflow-hidden opacity-85 pointer-events-none">
        <div className="text-sm md:text-base font-mono font-bold leading-relaxed text-[#4ADE80]/80 break-words">
          {BODRIO_KILO_BLOCK}
        </div>
        <div className="mt-4 text-lg md:text-2xl font-display font-bold leading-snug text-[#F87171]/85 break-words">
          {BODRIO_KILO_BLOCK}
        </div>
      </div>

      {/* Continuous Flood of Floating Windows */}
      {windows.map((win) => {
        const borderClass =
          win.accent === 'red'
            ? 'border-[#EF4444]'
            : win.accent === 'amber'
              ? 'border-[#F59E0B]'
              : 'border-[#22C55E]';
        const headerClass =
          win.accent === 'red'
            ? 'bg-[#7F1D1D] text-[#FECACA]'
            : win.accent === 'amber'
              ? 'bg-[#78350F] text-[#FDE68A]'
              : 'bg-[#14532D] text-[#DCFCE7]';

        return (
          <div
            key={win.id}
            style={{
              left: `${win.x}%`,
              top: `${win.y}%`,
              width: `${win.w}px`,
            }}
            className={`absolute rounded-xl border-2 ${borderClass} bg-[#111A15] text-[#E6ECE8] shadow-2xl overflow-hidden`}
          >
            <div
              className={`flex items-center justify-between px-3 py-1.5 text-xs font-mono font-semibold ${headerClass}`}
            >
              <span className="truncate">{win.title}</span>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() =>
                  setWindows((prev) => prev.filter((item) => item.id !== win.id))
                }
                className="p-0.5 rounded hover:bg-black/25"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3 space-y-1.5 text-xs">
              <div className="font-bold text-sm text-[#FCA5A5]">
                el 67 es un bodrio
              </div>
              <p className="font-mono text-[11px] leading-snug text-[#93A69B]">
                el 67 es un bodrio · el 67 es un bodrio · el 67 es un bodrio · el 67 es un
                bodrio
              </p>
            </div>
          </div>
        );
      })}

      {/* Safe Stop Control Pinned Above Everything */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#111A15] border-2 border-[#EF4444] shadow-2xl">
        <AlertOctagon className="w-5 h-5 text-[#F87171] shrink-0" />
        <div className="text-xs">
          <div className="font-bold text-[#FECACA]">
            Modo 67 activo · <span className="font-mono tabular-nums">{totalSpawned}</span>{' '}
            ventanas creadas
          </div>
          <div className="text-[#93A69B]">Pulsa Esc o el botón para detener</div>
        </div>
        <button
          type="button"
          onClick={onStop}
          className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold whitespace-nowrap m3-transition"
        >
          Detener tormenta
        </button>
      </div>
    </div>
  );
}
