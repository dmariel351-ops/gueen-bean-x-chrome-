import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Grid,
  Palette,
  Hash,
  Sparkles,
  Eye,
  EyeOff,
  Copy,
  Check,
} from 'lucide-react';

type ViewMode = 'numbers' | 'colors' | 'pixels';
type PaletteId = 'emerald' | 'spectrum' | 'solar' | 'ocean';

const PALETTES: Record<
  PaletteId,
  { name: string; colors: string[] }
> = {
  emerald: {
    name: 'Verde Chrome',
    colors: [
      '#052E16',
      '#14532D',
      '#166534',
      '#15803D',
      '#16A34A',
      '#22C55E',
      '#4ADE80',
      '#86EFAC',
      '#10B981',
      '#34D399',
    ],
  },
  spectrum: {
    name: 'Espectro Arcoíris',
    colors: [
      '#EF4444',
      '#F97316',
      '#F59E0B',
      '#84CC16',
      '#10B981',
      '#06B6D4',
      '#3B82F6',
      '#6366F1',
      '#A855F7',
      '#EC4899',
    ],
  },
  solar: {
    name: 'Solar Cálido',
    colors: [
      '#451A03',
      '#78350F',
      '#92400E',
      '#B45309',
      '#D97706',
      '#F59E0B',
      '#FBBF24',
      '#FCD34D',
      '#FB7185',
      '#F43F5E',
    ],
  },
  ocean: {
    name: 'Océano Profundo',
    colors: [
      '#082F49',
      '#0C4A6E',
      '#075985',
      '#0369A1',
      '#0284C7',
      '#0EA5E9',
      '#38BDF8',
      '#2DD4BF',
      '#14B8A6',
      '#A7F3D0',
    ],
  },
};

function arccotBigInt(x: bigint, unity: bigint): bigint {
  const xSquared = x * x;
  let sum = unity / x;
  let term = sum;
  let n = 1n;
  let sign = -1n;

  while (term !== 0n) {
    term = term / xSquared;
    if (term === 0n) break;
    const denom = 2n * n + 1n;
    sum += sign * (term / denom);
    sign = -sign;
    n += 1n;
  }
  return sum;
}

function computePiFractionDigits(count: number): string {
  const guard = 24;
  const unity = 10n ** BigInt(count + guard);
  const piScaled = 4n * (4n * arccotBigInt(5n, unity) - arccotBigInt(239n, unity));
  const fullStr = piScaled.toString();
  return fullStr.slice(1, 1 + count);
}

export function PiExplorerView() {
  const [revealed, setRevealed] = useState(false);
  const [digitCount, setDigitCount] = useState(2500);
  const [viewMode, setViewMode] = useState<ViewMode>('numbers');
  const [paletteId, setPaletteId] = useState<PaletteId>('emerald');
  const [pixelSize, setPixelSize] = useState(10);
  const [showDigitInColor, setShowDigitInColor] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [selectedDigitFilter, setSelectedDigitFilter] = useState<string | null>(null);
  const [copiedPi, setCopiedPi] = useState(false);
  const [inspectedDigit, setInspectedDigit] = useState<{
    index: number;
    digit: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeMatchElRef = useRef<HTMLElement | null>(null);

  const fractionDigits = useMemo(() => {
    if (!revealed) return '';
    return computePiFractionDigits(digitCount);
  }, [revealed, digitCount]);

  // All digits including leading "3" at index 0 -> position 0 is integer part "3", 1..N are decimals
  const allDigits = useMemo(() => {
    if (!revealed) return '';
    return `3${fractionDigits}`;
  }, [revealed, fractionDigits]);

  const digitCounts = useMemo(() => {
    const counts = Array<number>(10).fill(0);
    for (let i = 0; i < allDigits.length; i++) {
      const n = Number(allDigits[i]);
      if (n >= 0 && n <= 9) counts[n]++;
    }
    return counts;
  }, [allDigits]);

  const cleanSearch = searchQuery.replace(/[^0-9]/g, '');

  const matchStartIndices = useMemo(() => {
    if (!revealed || !cleanSearch) return [] as number[];
    const matches: number[] = [];
    let pos = 0;
    while (pos <= allDigits.length - cleanSearch.length) {
      const found = allDigits.indexOf(cleanSearch, pos);
      if (found === -1) break;
      matches.push(found);
      pos = found + 1;
    }
    return matches;
  }, [allDigits, cleanSearch, revealed]);

  const highlightedIndexSet = useMemo(() => {
    const set = new Set<number>();
    if (!cleanSearch) return set;
    for (const start of matchStartIndices) {
      for (let offset = 0; offset < cleanSearch.length; offset++) {
        set.add(start + offset);
      }
    }
    return set;
  }, [cleanSearch, matchStartIndices]);

  const activeFocusRange = useMemo(() => {
    if (matchStartIndices.length === 0 || !cleanSearch) return null;
    const clampedIdx = Math.min(activeMatchIdx, matchStartIndices.length - 1);
    const start = matchStartIndices[clampedIdx];
    return { start, end: start + cleanSearch.length - 1 };
  }, [activeMatchIdx, cleanSearch, matchStartIndices]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [cleanSearch, digitCount]);

  // Smoothly scroll to the active search match in Numbers or Colors view
  useEffect(() => {
    if (!activeFocusRange || viewMode === 'pixels') return;
    activeMatchElRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [activeFocusRange, viewMode]);

  const palette = PALETTES[paletteId];

  // Pixel Matrix Renderer
  const pixelCols = useMemo(() => {
    const targetWidth = 840;
    return Math.max(16, Math.floor(targetWidth / pixelSize));
  }, [pixelSize]);

  const pixelRows = useMemo(() => {
    if (!allDigits) return 0;
    return Math.ceil(allDigits.length / pixelCols);
  }, [allDigits, pixelCols]);

  useEffect(() => {
    if (!revealed || viewMode !== 'pixels' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const width = pixelCols * pixelSize;
    const height = Math.max(pixelSize, pixelRows * pixelSize);
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    const hasSearch = Boolean(cleanSearch);
    const hasFilter = selectedDigitFilter !== null;

    for (let i = 0; i < allDigits.length; i++) {
      const ch = allDigits[i];
      const digitNum = Number(ch);
      const col = i % pixelCols;
      const row = Math.floor(i / pixelCols);
      const x = col * pixelSize;
      const y = row * pixelSize;

      const isMatched = highlightedIndexSet.has(i);
      const isActiveMatch =
        activeFocusRange !== null &&
        i >= activeFocusRange.start &&
        i <= activeFocusRange.end;
      const isFiltered = hasFilter && ch === selectedDigitFilter;

      ctx.globalAlpha = 1;
      if (hasSearch && !isMatched) {
        ctx.globalAlpha = 0.2;
      } else if (hasFilter && !isFiltered) {
        ctx.globalAlpha = 0.18;
      }

      ctx.fillStyle = palette.colors[digitNum] || '#16A34A';
      const gap = pixelSize >= 8 ? 1 : 0;
      ctx.fillRect(x, y, pixelSize - gap, pixelSize - gap);

      if (isActiveMatch) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, Math.max(2, pixelSize - 2), Math.max(2, pixelSize - 2));
      } else if (isMatched) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(2, pixelSize - 1), Math.max(2, pixelSize - 1));
      }
    }
    ctx.globalAlpha = 1;
  }, [
    revealed,
    viewMode,
    allDigits,
    pixelCols,
    pixelRows,
    pixelSize,
    palette,
    cleanSearch,
    highlightedIndexSet,
    activeFocusRange,
    selectedDigitFilter,
  ]);

  const handlePiPress = () => {
    if (!revealed) {
      setRevealed(true);
      return;
    }
    if (digitCount < 5000) {
      setDigitCount(5000);
    } else if (digitCount < 10000) {
      setDigitCount(10000);
    } else {
      setDigitCount(2500);
    }
  };

  const handleCopyPi = async () => {
    if (!allDigits) return;
    try {
      await navigator.clipboard.writeText(`3.${fractionDigits}`);
      setCopiedPi(true);
      window.setTimeout(() => setCopiedPi(false), 1800);
    } catch {
      // Clipboard blocked in some restricted previews
    }
  };

  const getPixelAtPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor(((e.clientX - rect.left) * scaleX) / pixelSize);
    const y = Math.floor(((e.clientY - rect.top) * scaleY) / pixelSize);
    const idx = y * pixelCols + x;
    if (idx >= 0 && idx < allDigits.length) {
      return { index: idx, digit: allDigits[idx] };
    }
    return null;
  };

  const jumpMatch = (delta: number) => {
    if (matchStartIndices.length === 0) return;
    setActiveMatchIdx(
      (prev) => (prev + delta + matchStartIndices.length) % matchStartIndices.length
    );
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-5xl mx-auto px-6 py-7 space-y-6">
        {/* Top Interactive Pi Hero Stage */}
        <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={handlePiPress}
              title={
                revealed
                  ? 'Presiona π para cambiar entre 2,500, 5,000 y 10,000 decimales'
                  : 'Presiona π para desplegar los decimales'
              }
              className="group relative w-24 h-24 rounded-2xl bg-[#DCFCE7] dark:bg-[#143324] border-2 border-[#16A34A]/50 dark:border-[#34D399]/50 hover:border-[#16A34A] dark:hover:border-[#34D399] flex flex-col items-center justify-center shrink-0 shadow-sm hover:scale-[1.03] active:scale-[0.98] m3-transition"
            >
              <span className="text-5xl font-serif font-bold text-[#14532D] dark:text-[#A7F3D0] leading-none select-none">
                π
              </span>
              <span className="text-[10px] font-semibold text-[#16A34A] dark:text-[#34D399] mt-1">
                {revealed ? '+ decimales' : 'Presióname'}
              </span>
            </button>

            <div className="space-y-1.5">
              <h1 className="text-xl md:text-2xl font-bold font-display tracking-tight">
                Explorador Completo de Pi (π)
              </h1>
              <p className="text-xs md:text-sm text-[#4B5E53] dark:text-[#93A69B] max-w-xl">
                {revealed
                  ? `Mostrando todos los ${digitCount.toLocaleString('es-ES')} decimales reales calculados en tu dispositivo. Cámbialos entre números, colores o píxeles y busca cualquier secuencia.`
                  : 'Atajo rápido Alt + < · Presiona el símbolo π para sacar sus números y explorarlos en colores o píxeles.'}
              </p>
              {revealed && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                  <span>Decimales:</span>
                  {[1000, 2500, 5000, 10000].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setDigitCount(qty)}
                      className={`px-2.5 py-1 rounded-lg font-mono tabular-nums m3-transition ${
                        digitCount === qty
                          ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] font-semibold'
                          : 'bg-[#EBF1ED] dark:bg-[#17231C] hover:bg-[#DCFCE7] dark:hover:bg-[#143324]'
                      }`}
                    >
                      {qty.toLocaleString('es-ES')}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleCopyPi}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium text-[#0F1A14] dark:text-[#E6ECE8]"
                  >
                    {copiedPi ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar π</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {!revealed && (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-sm font-semibold hover:opacity-95 shrink-0 m3-transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>Sacar los números de π</span>
            </button>
          )}
        </section>

        {revealed && (
          <>
            {/* Mode Switcher + Search Bar */}
            <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* 3 Display Modes: Números, Colores, Píxeles */}
                <div className="flex items-center p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
                  <button
                    type="button"
                    onClick={() => setViewMode('numbers')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold m3-transition ${
                      viewMode === 'numbers'
                        ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                        : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                    }`}
                  >
                    <Hash className="w-3.5 h-3.5" />
                    <span>Números</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('colors')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold m3-transition ${
                      viewMode === 'colors'
                        ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                        : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Colores</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('pixels')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold m3-transition ${
                      viewMode === 'pixels'
                        ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                        : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Píxeles</span>
                  </button>
                </div>

                {/* Search inside Pi */}
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px] justify-end">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F7F5] dark:bg-[#0B120E] border border-[#D0DCD4] dark:border-[#26382E] focus-within:border-[#16A34A] dark:focus-within:border-[#34D399] w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#4B5E53] dark:text-[#93A69B] shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar secuencia (ej. 314, 67, 2026)"
                      aria-label="Buscar secuencia numérica en Pi"
                      className="flex-1 bg-transparent text-xs font-mono outline-none placeholder:text-[#4B5E53]/70 dark:placeholder:text-[#93A69B]/70"
                    />
                  </div>

                  {cleanSearch && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono tabular-nums text-[#16A34A] dark:text-[#34D399] font-semibold">
                        {matchStartIndices.length === 0
                          ? '0 coincidencias'
                          : `${activeMatchIdx + 1}/${matchStartIndices.length} · pos #${
                              matchStartIndices[activeMatchIdx]
                            }`}
                      </span>
                      {matchStartIndices.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Coincidencia anterior"
                            onClick={() => jumpMatch(-1)}
                            className="p-1.5 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Siguiente coincidencia"
                            onClick={() => jumpMatch(1)}
                            className="p-1.5 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Palette & Pixel Controls when in colors or pixels */}
              {(viewMode === 'colors' || viewMode === 'pixels') && (
                <div className="pt-3 border-t border-[#D0DCD4] dark:border-[#26382E] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#4B5E53] dark:text-[#93A69B]">Paleta:</span>
                    {(Object.keys(PALETTES) as PaletteId[]).map((pid) => (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setPaletteId(pid)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium m3-transition ${
                          paletteId === pid
                            ? 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] font-semibold'
                            : 'bg-[#F4F7F5] dark:bg-[#0B120E] text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                        }`}
                      >
                        {PALETTES[pid].name}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {viewMode === 'colors' && (
                      <button
                        type="button"
                        onClick={() => setShowDigitInColor((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]"
                      >
                        {showDigitInColor ? (
                          <Eye className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        <span>{showDigitInColor ? 'Ocultar dígitos' : 'Mostrar dígitos'}</span>
                      </button>
                    )}

                    {viewMode === 'pixels' && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-[#4B5E53] dark:text-[#93A69B]">Tamaño píxel:</span>
                        {[4, 6, 10, 14, 20].map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setPixelSize(sz)}
                            className={`px-2 py-1 rounded-lg font-mono tabular-nums ${
                              pixelSize === sz
                                ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] font-semibold'
                                : 'bg-[#F4F7F5] dark:bg-[#0B120E]'
                            }`}
                          >
                            {sz}px
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Interactive 0-9 Distribution & Color Filter */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#D0DCD4] dark:border-[#26382E]">
                <span className="text-xs text-[#4B5E53] dark:text-[#93A69B] mr-1">
                  Dígitos (0–9):
                </span>
                {palette.colors.map((color, digit) => {
                  const dStr = String(digit);
                  const isSelected = selectedDigitFilter === dStr;
                  return (
                    <button
                      key={digit}
                      type="button"
                      onClick={() =>
                        setSelectedDigitFilter((prev) => (prev === dStr ? null : dStr))
                      }
                      title={`Filtrar dígito ${digit} (${digitCounts[digit]} apariciones)`}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-mono tabular-nums m3-transition ${
                        isSelected
                          ? 'border-[#16A34A] dark:border-[#34D399] bg-[#DCFCE7] dark:bg-[#143324] font-bold'
                          : 'border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm inline-block"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-semibold">{digit}</span>
                      <span className="text-[10px] text-[#4B5E53] dark:text-[#93A69B]">
                        ({digitCounts[digit]})
                      </span>
                    </button>
                  );
                })}
                {selectedDigitFilter !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedDigitFilter(null)}
                    className="text-xs text-[#16A34A] dark:text-[#34D399] hover:underline ml-1"
                  >
                    Ver todos
                  </button>
                )}
              </div>
            </section>

            {/* Visualization Stage */}
            <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5">
              {viewMode === 'numbers' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                    <span>
                      {inspectedDigit
                        ? `Seleccionado: Posición #${inspectedDigit.index} · Dígito ${inspectedDigit.digit}`
                        : 'Dígitos de π (haz clic en cualquier número para ver su posición exacta)'}
                    </span>
                    <span className="font-mono tabular-nums">
                      Total: {allDigits.length.toLocaleString('es-ES')} dígitos
                    </span>
                  </div>
                  <div className="max-h-[460px] overflow-y-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] p-4 font-mono text-sm leading-7 tracking-wider break-all select-text">
                    {allDigits.split('').map((ch, idx) => {
                      const isMatched = highlightedIndexSet.has(idx);
                      const isActiveStart =
                        activeFocusRange !== null && idx === activeFocusRange.start;
                      const isActiveMatch =
                        activeFocusRange !== null &&
                        idx >= activeFocusRange.start &&
                        idx <= activeFocusRange.end;
                      const isFiltered =
                        selectedDigitFilter !== null && ch === selectedDigitFilter;
                      const dimmedByFilter =
                        selectedDigitFilter !== null && ch !== selectedDigitFilter;

                      return (
                        <span key={idx}>
                          {idx === 1 && (
                            <span className="text-[#16A34A] dark:text-[#34D399] font-bold mx-0.5">
                              .
                            </span>
                          )}
                          <span
                            ref={isActiveStart ? activeMatchElRef : undefined}
                            onClick={() => setInspectedDigit({ index: idx, digit: ch })}
                            title={`Posición #${idx}`}
                            className={`cursor-pointer ${
                              isActiveMatch
                                ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] font-bold rounded px-0.5'
                                : isMatched
                                  ? 'bg-[#FACC15]/40 text-[#0F1A14] dark:text-[#FEF08A] rounded px-0.5'
                                  : isFiltered
                                    ? 'bg-[#16A34A]/20 dark:bg-[#34D399]/25 text-[#14532D] dark:text-[#A7F3D0] font-bold rounded px-0.5'
                                    : dimmedByFilter
                                      ? 'opacity-25'
                                      : idx === 0
                                        ? 'text-lg font-bold text-[#16A34A] dark:text-[#34D399]'
                                        : ''
                            }`}
                          >
                            {ch}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {viewMode === 'colors' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                    <span>
                      {inspectedDigit
                        ? `Seleccionado: Posición #${inspectedDigit.index} · Dígito ${inspectedDigit.digit}`
                        : `Todos los ${allDigits.length.toLocaleString('es-ES')} dígitos convertidos a bloques de color`}
                    </span>
                    <span className="font-mono tabular-nums">
                      Paleta: {palette.name}
                    </span>
                  </div>
                  <div className="max-h-[480px] overflow-y-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] p-3">
                    <div className="flex flex-wrap gap-1">
                      {allDigits.split('').map((ch, idx) => {
                        const bg = palette.colors[Number(ch)] || '#16A34A';
                        const isMatched = highlightedIndexSet.has(idx);
                        const isActiveStart =
                          activeFocusRange !== null && idx === activeFocusRange.start;
                        const isActiveMatch =
                          activeFocusRange !== null &&
                          idx >= activeFocusRange.start &&
                          idx <= activeFocusRange.end;
                        const dimmedBySearch = Boolean(cleanSearch) && !isMatched;
                        const dimmedByFilter =
                          selectedDigitFilter !== null && ch !== selectedDigitFilter;

                        return (
                          <button
                            key={idx}
                            ref={(el) => {
                              if (isActiveStart) activeMatchElRef.current = el;
                            }}
                            type="button"
                            onClick={() => setInspectedDigit({ index: idx, digit: ch })}
                            title={`Posición #${idx} · Dígito ${ch}`}
                            style={{ backgroundColor: bg }}
                            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-bold text-white shadow-xs select-none m3-transition ${
                              dimmedBySearch || dimmedByFilter ? 'opacity-20' : 'opacity-100'
                            } ${
                              isActiveMatch
                                ? 'ring-2 ring-white scale-110 z-10'
                                : isMatched
                                  ? 'ring-2 ring-[#FACC15]'
                                  : ''
                            }`}
                          >
                            {showDigitInColor ? ch : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === 'pixels' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                    <span>
                      Matriz completa de píxeles de π · Pasa el cursor o haz clic en cualquier píxel
                    </span>
                    <span className="font-mono tabular-nums text-[#16A34A] dark:text-[#34D399]">
                      {inspectedDigit
                        ? `Posición #${inspectedDigit.index} · Dígito ${inspectedDigit.digit}`
                        : `${pixelCols} × ${pixelRows} píxeles`}
                    </span>
                  </div>
                  <div className="max-h-[480px] overflow-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] p-3 flex justify-center">
                    <canvas
                      ref={canvasRef}
                      onMouseMove={(e) => {
                        const hit = getPixelAtPointer(e);
                        if (hit) setInspectedDigit(hit);
                      }}
                      onClick={(e) => {
                        const hit = getPixelAtPointer(e);
                        if (hit) setInspectedDigit(hit);
                      }}
                      onMouseLeave={() => setInspectedDigit(null)}
                      className="max-w-full h-auto rounded cursor-crosshair"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
