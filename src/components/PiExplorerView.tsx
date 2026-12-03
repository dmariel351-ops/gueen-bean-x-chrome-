import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Infinity as InfinityIcon,
  Pause,
  Plus,
} from 'lucide-react';
import { createPiWorker, formatScientificPiCount } from '../utils/piWorker';

type ViewMode = 'numbers' | 'colors' | 'pixels';
type PaletteId = 'emerald' | 'spectrum' | 'solar' | 'ocean';

const VIEWPORT_HEIGHT = 460;
const NUM_PER_ROW = 64;
const NUM_ROW_HEIGHT = 32;
const COLOR_PER_ROW = 24;
const COLOR_ROW_HEIGHT = 34;

const PALETTES: Record<PaletteId, { name: string; colors: string[] }> = {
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

export function PiExplorerView() {
  const [revealed, setRevealed] = useState(false);
  const [allDigits, setAllDigits] = useState(''); // '3' + fractional digits
  const [fractionCount, setFractionCount] = useState(0);
  const [isComputing, setIsComputing] = useState(false);
  const [computeMs, setComputeMs] = useState(0);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [infiniteFlow, setInfiniteFlow] = useState(false);
  const [customCountInput, setCustomCountInput] = useState('');

  const [viewMode, setViewMode] = useState<ViewMode>('numbers');
  const [paletteId, setPaletteId] = useState<PaletteId>('emerald');
  const [pixelSize, setPixelSize] = useState(10);
  const [showDigitInColor, setShowDigitInColor] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [deepSearching, setDeepSearching] = useState(false);
  const [selectedDigitFilter, setSelectedDigitFilter] = useState<string | null>(null);
  const [copiedPi, setCopiedPi] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [inspectedDigit, setInspectedDigit] = useState<{
    index: number;
    digit: string;
  } | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize background Chudnovsky Web Worker
  useEffect(() => {
    const worker = createPiWorker();
    workerRef.current = worker;

    worker.onmessage = (ev: MessageEvent) => {
      const data = ev.data as {
        id: number;
        digits?: string;
        fractionCount?: number;
        elapsedMs?: number;
        error?: string;
      };
      if (data.id !== requestIdRef.current) return;
      setIsComputing(false);

      if (data.error) {
        setWorkerError(data.error);
        setInfiniteFlow(false);
        setDeepSearching(false);
        return;
      }

      if (typeof data.digits === 'string' && typeof data.fractionCount === 'number') {
        setWorkerError(null);
        setAllDigits(data.digits);
        setFractionCount(data.fractionCount);
        setComputeMs(data.elapsedMs || 0);
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const requestDigits = useCallback((targetFractionCount: number) => {
    const worker = workerRef.current;
    if (!worker) return;
    const safeTarget = Math.max(100, Math.floor(targetFractionCount));
    requestIdRef.current += 1;
    setIsComputing(true);
    setWorkerError(null);
    worker.postMessage({ id: requestIdRef.current, fractionCount: safeTarget });
  }, []);

  const handlePiPress = () => {
    if (!revealed) {
      setRevealed(true);
      requestDigits(10000);
      return;
    }
    if (!isComputing) {
      const nextStep =
        fractionCount < 50000
          ? fractionCount + 25000
          : fractionCount < 200000
            ? fractionCount + 50000
            : fractionCount + 100000;
      requestDigits(nextStep);
    }
  };

  // Continuous Infinite Flow loop (keeps expanding batch after batch until paused or RAM limit)
  useEffect(() => {
    if (!revealed || !infiniteFlow || isComputing || workerError) return;
    const timer = window.setTimeout(() => {
      const increment =
        fractionCount < 50000
          ? 20000
          : fractionCount < 200000
            ? 50000
            : 100000;
      requestDigits(fractionCount + increment);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [revealed, infiniteFlow, isComputing, workerError, fractionCount, requestDigits]);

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
    if (!revealed || !cleanSearch || !allDigits) return [] as number[];
    const matches: number[] = [];
    let pos = 0;
    while (pos <= allDigits.length - cleanSearch.length) {
      const found = allDigits.indexOf(cleanSearch, pos);
      if (found === -1) break;
      matches.push(found);
      pos = found + 1;
      if (matches.length >= 2000) break;
    }
    return matches;
  }, [allDigits, cleanSearch, revealed]);

  // Stop deep search automatically once a match is found
  useEffect(() => {
    if (!deepSearching) return;
    if (matchStartIndices.length > 0) {
      setDeepSearching(false);
      return;
    }
    if (!isComputing && !workerError && cleanSearch) {
      const timer = window.setTimeout(() => {
        requestDigits(fractionCount + 50000);
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [deepSearching, matchStartIndices.length, isComputing, workerError, cleanSearch, fractionCount, requestDigits]);

  const activeFocusRange = useMemo(() => {
    if (matchStartIndices.length === 0 || !cleanSearch) return null;
    const clampedIdx = Math.min(activeMatchIdx, matchStartIndices.length - 1);
    const start = matchStartIndices[clampedIdx];
    return { start, end: start + cleanSearch.length - 1 };
  }, [activeMatchIdx, cleanSearch, matchStartIndices]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [cleanSearch]);

  const palette = PALETTES[paletteId];

  const pixelCols = useMemo(() => {
    return Math.max(20, Math.floor(820 / pixelSize));
  }, [pixelSize]);

  const totalNumRows = Math.ceil(allDigits.length / NUM_PER_ROW);
  const totalColorRows = Math.ceil(allDigits.length / COLOR_PER_ROW);
  const totalPixelRows = Math.ceil(allDigits.length / pixelCols);

  const scrollToDigitIndex = useCallback(
    (idx: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      let targetY = 0;
      if (viewMode === 'numbers') {
        targetY = Math.floor(idx / NUM_PER_ROW) * NUM_ROW_HEIGHT;
      } else if (viewMode === 'colors') {
        targetY = Math.floor(idx / COLOR_PER_ROW) * COLOR_ROW_HEIGHT;
      } else {
        targetY = Math.floor(idx / pixelCols) * pixelSize;
      }
      el.scrollTop = Math.max(0, targetY - VIEWPORT_HEIGHT / 2);
    },
    [pixelCols, pixelSize, viewMode]
  );

  // Scroll cleanly when active search match index changes
  useEffect(() => {
    if (!activeFocusRange) return;
    scrollToDigitIndex(activeFocusRange.start);
  }, [activeFocusRange, scrollToDigitIndex]);

  // Reset scroll when switching modes
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0;
    }
    setScrollTop(0);
  }, [viewMode]);

  const isIndexMatched = useCallback(
    (idx: number) => {
      if (!cleanSearch || matchStartIndices.length === 0) return false;
      // Binary search for nearest start <= idx
      let lo = 0;
      let hi = matchStartIndices.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const start = matchStartIndices[mid];
        if (idx >= start && idx < start + cleanSearch.length) return true;
        if (start < idx) lo = mid + 1;
        else hi = mid - 1;
      }
      return false;
    },
    [cleanSearch, matchStartIndices]
  );

  // Virtualized Canvas Pixel Renderer (draws only the visible viewport slice!)
  useEffect(() => {
    if (!revealed || viewMode !== 'pixels' || !canvasRef.current || !allDigits) return;
    const canvas = canvasRef.current;
    const width = pixelCols * pixelSize;
    const totalH = totalPixelRows * pixelSize;
    const canvasHeight = Math.max(pixelSize, Math.min(VIEWPORT_HEIGHT, totalH));

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, canvasHeight);

    const firstRow = Math.max(0, Math.floor(scrollTop / pixelSize));
    const lastRow = Math.min(
      totalPixelRows - 1,
      Math.ceil((scrollTop + canvasHeight) / pixelSize)
    );

    const hasSearch = Boolean(cleanSearch);
    const hasFilter = selectedDigitFilter !== null;
    const gap = pixelSize >= 8 ? 1 : 0;

    for (let row = firstRow; row <= lastRow; row++) {
      const y = row * pixelSize - scrollTop;
      const rowBase = row * pixelCols;
      for (let col = 0; col < pixelCols; col++) {
        const i = rowBase + col;
        if (i >= allDigits.length) break;

        const ch = allDigits[i];
        const digitNum = Number(ch);
        const x = col * pixelSize;

        const isMatched = hasSearch ? isIndexMatched(i) : false;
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
        ctx.fillRect(x, y, pixelSize - gap, pixelSize - gap);

        if (isActiveMatch) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(
            x + 1,
            y + 1,
            Math.max(2, pixelSize - 2),
            Math.max(2, pixelSize - 2)
          );
        } else if (isMatched) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(
            x + 0.5,
            y + 0.5,
            Math.max(2, pixelSize - 1),
            Math.max(2, pixelSize - 1)
          );
        }
      }
    }
    ctx.globalAlpha = 1;
  }, [
    revealed,
    viewMode,
    allDigits,
    pixelCols,
    totalPixelRows,
    pixelSize,
    scrollTop,
    palette,
    cleanSearch,
    isIndexMatched,
    activeFocusRange,
    selectedDigitFilter,
  ]);

  const handleCopyPi = async () => {
    if (!allDigits) return;
    try {
      await navigator.clipboard.writeText(`3.${allDigits.slice(1)}`);
      setCopiedPi(true);
      window.setTimeout(() => setCopiedPi(false), 1800);
    } catch {
      // Clipboard blocked in some previews
    }
  };

  const getPixelAtPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = (e.clientX - rect.left) * scaleX;
    const canvasY = (e.clientY - rect.top) * scaleY;
    const col = Math.floor(canvasX / pixelSize);
    const row = Math.floor((scrollTop + canvasY) / pixelSize);
    const idx = row * pixelCols + col;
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

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customCountInput.replace(/[^0-9]/g, ''));
    if (!parsed || parsed < 100) return;
    setInfiniteFlow(false);
    requestDigits(parsed);
  };

  // Visible row slices for virtualized Números and Colores
  const numStartRow = Math.max(0, Math.floor(scrollTop / NUM_ROW_HEIGHT) - 3);
  const numEndRow = Math.min(
    totalNumRows,
    numStartRow + Math.ceil(VIEWPORT_HEIGHT / NUM_ROW_HEIGHT) + 6
  );

  const colorStartRow = Math.max(0, Math.floor(scrollTop / COLOR_ROW_HEIGHT) - 3);
  const colorEndRow = Math.min(
    totalColorRows,
    colorStartRow + Math.ceil(VIEWPORT_HEIGHT / COLOR_ROW_HEIGHT) + 6
  );

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-5xl mx-auto px-6 py-7 space-y-6">
        {/* Top Interactive Pi Hero Stage */}
        <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <button
              type="button"
              onClick={handlePiPress}
              title={
                revealed
                  ? 'Presiona π para añadir miles de decimales más'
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

            <div className="space-y-2">
              <h1 className="text-xl md:text-2xl font-bold font-display tracking-tight">
                Explorador Infinito de Pi (π)
              </h1>
              {revealed ? (
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm font-mono tabular-nums font-bold text-[#16A34A] dark:text-[#34D399]">
                      {fractionCount.toLocaleString('es-ES')} decimales reales
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#4B5E53] dark:text-[#93A69B]">
                      ({formatScientificPiCount(fractionCount)} · {computeMs} ms)
                    </span>
                    {isComputing && (
                      <span className="text-xs text-[#16A34A] dark:text-[#34D399] font-medium">
                        Calculando siguiente bloque...
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
                    Motor Chudnovsky en segundo plano sin límite fijo · Virtualizado a 60 FPS en
                    Números, Colores y Píxeles.
                  </p>
                </div>
              ) : (
                <p className="text-xs md:text-sm text-[#4B5E53] dark:text-[#93A69B] max-w-xl">
                  Atajo rápido Alt + &lt; · Presiona el símbolo π para desplegar los números,
                  expandirlos continuamente sin tope fijo, verlos en colores o píxeles y buscar
                  cualquier secuencia.
                </p>
              )}

              {revealed && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setInfiniteFlow((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold m3-transition ${
                      infiniteFlow
                        ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16]'
                        : 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0]'
                    }`}
                  >
                    {infiniteFlow ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pausar flujo infinito</span>
                      </>
                    ) : (
                      <>
                        <InfinityIcon className="w-3.5 h-3.5" />
                        <span>Flujo infinito continuo</span>
                      </>
                    )}
                  </button>

                  {[25000, 100000, 250000].map((step) => (
                    <button
                      key={step}
                      type="button"
                      disabled={isComputing}
                      onClick={() => requestDigits(fractionCount + step)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] hover:bg-[#DCFCE7] dark:hover:bg-[#143324] text-xs font-mono tabular-nums disabled:opacity-45 m3-transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{step.toLocaleString('es-ES')}</span>
                    </button>
                  ))}

                  <form onSubmit={handleCustomSubmit} className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={customCountInput}
                      onChange={(e) => setCustomCountInput(e.target.value)}
                      placeholder="Cantidad (ej. 500000)"
                      aria-label="Cantidad exacta de decimales"
                      className="w-36 px-2.5 py-1.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] text-xs font-mono outline-none focus:border-[#16A34A] dark:focus:border-[#34D399]"
                    />
                    <button
                      type="submit"
                      disabled={isComputing}
                      className="px-2.5 py-1.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium disabled:opacity-45"
                    >
                      Ir
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={handleCopyPi}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium"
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

              {workerError && (
                <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">
                  Límite de memoria del navegador alcanzado ({workerError}). Los{' '}
                  {fractionCount.toLocaleString('es-ES')} decimales actuales siguen disponibles.
                </p>
              )}
            </div>
          </div>

          {!revealed && (
            <button
              type="button"
              onClick={handlePiPress}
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
                      onChange={(e) => {
                        setDeepSearching(false);
                        setSearchQuery(e.target.value);
                      }}
                      placeholder="Buscar secuencia (ej. 314, 67, 2026)"
                      aria-label="Buscar secuencia numérica en Pi"
                      className="flex-1 bg-transparent text-xs font-mono outline-none placeholder:text-[#4B5E53]/70 dark:placeholder:text-[#93A69B]/70"
                    />
                  </div>

                  {cleanSearch && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-mono tabular-nums text-[#16A34A] dark:text-[#34D399] font-semibold">
                        {matchStartIndices.length === 0
                          ? '0 coincidencias'
                          : `${activeMatchIdx + 1}/${matchStartIndices.length} · pos #${matchStartIndices[
                              activeMatchIdx
                            ].toLocaleString('es-ES')}`}
                      </span>
                      {matchStartIndices.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setDeepSearching((v) => !v)}
                          className="px-2.5 py-1 rounded-lg bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] font-semibold"
                        >
                          {deepSearching ? 'Detener búsqueda profunda' : 'Buscar más profundo'}
                        </button>
                      )}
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
                        {[2, 4, 6, 10, 14, 20].map((sz) => (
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
                      title={`Filtrar dígito ${digit} (${digitCounts[digit].toLocaleString('es-ES')} apariciones)`}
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
                        ({digitCounts[digit].toLocaleString('es-ES')})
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

            {/* Virtualized Visualization Stage */}
            <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                <span>
                  {inspectedDigit
                    ? `Seleccionado: Posición #${inspectedDigit.index.toLocaleString('es-ES')} · Dígito ${inspectedDigit.digit}`
                    : viewMode === 'numbers'
                      ? 'Haz clic en cualquier dígito para inspeccionar su posición exacta'
                      : viewMode === 'colors'
                        ? `Todos los ${allDigits.length.toLocaleString('es-ES')} dígitos convertidos a bloques de color`
                        : `Matriz virtualizada de ${pixelCols} × ${totalPixelRows.toLocaleString('es-ES')} píxeles`}
                </span>
                <span className="font-mono tabular-nums text-[#16A34A] dark:text-[#34D399]">
                  {allDigits.length.toLocaleString('es-ES')} dígitos totales
                </span>
              </div>

              {/* Numbers Virtual Scroller */}
              {viewMode === 'numbers' && (
                <div
                  ref={scrollerRef}
                  onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
                  style={{ height: VIEWPORT_HEIGHT }}
                  className="overflow-y-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] px-4 py-2 font-mono text-sm select-text"
                >
                  <div
                    className="relative w-full"
                    style={{ height: totalNumRows * NUM_ROW_HEIGHT }}
                  >
                    <div
                      className="absolute inset-x-0 top-0"
                      style={{ transform: `translateY(${numStartRow * NUM_ROW_HEIGHT}px)` }}
                    >
                      {Array.from({ length: Math.max(0, numEndRow - numStartRow) }).map((_, rIdx) => {
                        const row = numStartRow + rIdx;
                        const rowStart = row * NUM_PER_ROW;
                        const slice = allDigits.slice(rowStart, rowStart + NUM_PER_ROW);
                        return (
                          <div
                            key={row}
                            style={{ height: NUM_ROW_HEIGHT }}
                            className="flex items-center gap-3 whitespace-nowrap"
                          >
                            <span className="w-20 text-[11px] tabular-nums text-[#4B5E53] dark:text-[#93A69B] shrink-0 select-none">
                              #{rowStart.toLocaleString('es-ES')}
                            </span>
                            <div className="tracking-wider">
                              {slice.split('').map((ch, offset) => {
                                const idx = rowStart + offset;
                                const isMatched = cleanSearch ? isIndexMatched(idx) : false;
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
                                      onClick={() => setInspectedDigit({ index: idx, digit: ch })}
                                      title={`Posición #${idx.toLocaleString('es-ES')}`}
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
                                                  ? 'text-base font-bold text-[#16A34A] dark:text-[#34D399]'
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
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Colors Virtual Scroller */}
              {viewMode === 'colors' && (
                <div
                  ref={scrollerRef}
                  onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
                  style={{ height: VIEWPORT_HEIGHT }}
                  className="overflow-y-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] p-3"
                >
                  <div
                    className="relative w-full"
                    style={{ height: totalColorRows * COLOR_ROW_HEIGHT }}
                  >
                    <div
                      className="absolute inset-x-0 top-0"
                      style={{ transform: `translateY(${colorStartRow * COLOR_ROW_HEIGHT}px)` }}
                    >
                      {Array.from({ length: Math.max(0, colorEndRow - colorStartRow) }).map(
                        (_, rIdx) => {
                          const row = colorStartRow + rIdx;
                          const rowStart = row * COLOR_PER_ROW;
                          const slice = allDigits.slice(rowStart, rowStart + COLOR_PER_ROW);
                          return (
                            <div
                              key={row}
                              style={{ height: COLOR_ROW_HEIGHT }}
                              className="flex items-center gap-1"
                            >
                              <span className="w-20 text-[11px] font-mono tabular-nums text-[#4B5E53] dark:text-[#93A69B] shrink-0 select-none">
                                #{rowStart.toLocaleString('es-ES')}
                              </span>
                              {slice.split('').map((ch, offset) => {
                                const idx = rowStart + offset;
                                const bg = palette.colors[Number(ch)] || '#16A34A';
                                const isMatched = cleanSearch ? isIndexMatched(idx) : false;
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
                                    type="button"
                                    onClick={() => setInspectedDigit({ index: idx, digit: ch })}
                                    title={`Posición #${idx.toLocaleString('es-ES')} · Dígito ${ch}`}
                                    style={{ backgroundColor: bg }}
                                    className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-bold text-white shrink-0 select-none ${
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
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Pixels Virtualized Viewport Canvas */}
              {viewMode === 'pixels' && (
                <div
                  ref={scrollerRef}
                  onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
                  style={{ height: VIEWPORT_HEIGHT }}
                  className="overflow-y-auto rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] p-3"
                >
                  <div
                    className="relative mx-auto"
                    style={{
                      height: Math.max(VIEWPORT_HEIGHT - 24, totalPixelRows * pixelSize),
                      width: pixelCols * pixelSize,
                      maxWidth: '100%',
                    }}
                  >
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
                      className="sticky top-0 block max-w-full rounded cursor-crosshair"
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
