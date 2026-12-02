import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Triangle,
  Sparkles,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Play,
  Pause,
  Compass,
  Snowflake,
  Orbit,
} from 'lucide-react';

type FractalId = 'sierpinski' | 'koch' | 'mandelbrot' | 'julia';

interface FractalInfo {
  id: FractalId;
  name: string;
  dimension: string;
  formula: string;
  description: string;
}

const FRACTALS: readonly FractalInfo[] = [
  {
    id: 'sierpinski',
    name: 'Triángulo Infinito',
    dimension: '1.585',
    formula: 'S(n) = 3 · S(n - 1)',
    description:
      'Cada triángulo se divide en 3 sub-triángulos idénticos. Al acercarte, la misma geometría se repite sin fin.',
  },
  {
    id: 'koch',
    name: 'Copo de Koch',
    dimension: '1.262',
    formula: 'L(n) = (4/3)^n · L₀',
    description:
      'Un triángulo al que le nacen infinitos triángulos en cada borde: área finita, pero perímetro infinito.',
  },
  {
    id: 'mandelbrot',
    name: 'Mandelbrot',
    dimension: '2.000',
    formula: 'zₙ₊₁ = zₙ² + c',
    description:
      'El mapa clásico del caos complejo. Haz clic o usa la rueda para explorar valles, espirales y copias ocultas.',
  },
  {
    id: 'julia',
    name: 'Conjunto de Julia',
    dimension: '~1.2–1.9',
    formula: 'zₙ₊₁ = zₙ² + c (c fijo)',
    description:
      'Cambia la constante compleja c con los controles para deformar el fractal en tiempo real.',
  },
];

const MANDELBROT_SPOTS = [
  { label: 'Vista completa', cx: -0.55, cy: 0, zoom: 1 },
  { label: 'Caballitos de mar', cx: -0.743643887, cy: 0.131825904, zoom: 240 },
  { label: 'Espiral triple', cx: -0.088, cy: 0.654, zoom: 65 },
  { label: 'Mini-Mandelbrot', cx: -1.749759, cy: 0, zoom: 140 },
];

const JULIA_PRESETS = [
  { label: 'Espiral Esmeralda', re: -0.7269, im: 0.1889 },
  { label: 'Conejo de Douady', re: -0.123, im: 0.745 },
  { label: 'Galaxia Dendrita', re: 0, im: 1 },
  { label: 'Anillo Fractal', re: -0.8, im: 0.156 },
];

function formatZoomPower(exponent2: number): string {
  if (exponent2 < 10) {
    return `${Math.pow(2, exponent2).toFixed(1)}×`;
  }
  const log10 = exponent2 * Math.LOG10E * Math.LN2;
  const exp = Math.floor(log10);
  const mant = Math.pow(10, log10 - exp);
  return `${mant.toFixed(2)} × 10^${exp}×`;
}

function getEmeraldColor(t: number, paletteIdx: number): [number, number, number] {
  const s = Math.sin(t * Math.PI * 2);
  const c = Math.cos(t * Math.PI * 2);
  if (paletteIdx === 0) {
    // Emerald / Mint / Obsidian
    return [
      Math.floor(14 + 45 * (0.5 + 0.5 * s)),
      Math.floor(95 + 150 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 + 0.7))),
      Math.floor(55 + 115 * (0.5 + 0.5 * c)),
    ];
  }
  if (paletteIdx === 1) {
    // Aurora Cyan / Teal / Gold
    return [
      Math.floor(20 + 180 * Math.pow(0.5 + 0.5 * s, 2)),
      Math.floor(110 + 135 * (0.5 + 0.5 * c)),
      Math.floor(140 + 110 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 + 1.8))),
    ];
  }
  // Infrared / Violet / Jade
  return [
    Math.floor(80 + 165 * (0.5 + 0.5 * c)),
    Math.floor(30 + 160 * (0.5 + 0.5 * s)),
    Math.floor(110 + 140 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 + 2.4))),
  ];
}

export function FractalsView() {
  const [activeFractal, setActiveFractal] = useState<FractalId>('sierpinski');
  const [autoZoom, setAutoZoom] = useState(true);
  const [zoomExp, setZoomExp] = useState(0); // base-2 exponent for display
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [juliaC, setJuliaC] = useState({ re: -0.7269, im: 0.1889 });
  const [centerInfo, setCenterInfo] = useState({ cx: 0, cy: 0 });
  const [triangleCount, setTriangleCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const cameraRef = useRef({
    // For sierpinski & koch: pan & log2Zoom; when autoZoom on sierpinski, uses infinite self-similar apex phase
    panX: 0,
    panY: 0,
    log2Zoom: 0,
    autoPhase: 0,
    // For mandelbrot & julia: complex center + zoom
    cx: -0.55,
    cy: 0,
    complexZoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const activeInfo = FRACTALS.find((f) => f.id === activeFractal) || FRACTALS[0];

  const resetCamera = useCallback((fractal: FractalId) => {
    const cam = cameraRef.current;
    cam.panX = 0;
    cam.panY = 0;
    cam.log2Zoom = 0;
    cam.autoPhase = 0;
    if (fractal === 'mandelbrot') {
      cam.cx = -0.55;
      cam.cy = 0;
      cam.complexZoom = 1;
      setZoomExp(0);
      setCenterInfo({ cx: -0.55, cy: 0 });
    } else if (fractal === 'julia') {
      cam.cx = 0;
      cam.cy = 0;
      cam.complexZoom = 1;
      setZoomExp(0);
      setCenterInfo({ cx: 0, cy: 0 });
    } else {
      setZoomExp(0);
      setCenterInfo({ cx: 0, cy: 0 });
    }
  }, []);

  const handleSelectFractal = (id: FractalId) => {
    setActiveFractal(id);
    resetCamera(id);
    if (id === 'sierpinski') {
      setAutoZoom(true);
    } else {
      setAutoZoom(false);
    }
  };

  // Recursive Sierpinski renderer with viewport culling and depth guard
  const drawSierpinski = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const cam = cameraRef.current;
      const baseR = Math.min(w, h) * 0.44;
      const cx = w / 2;
      const cy = h / 2 + baseR * 0.14;

      // Top vertex of equilateral triangle in local space (0, -baseR)
      // When autoZoom is enabled, zoom continuously into the apex (0, -baseR) with modulo-1 renormalization!
      let effZoom: number;
      let originX: number;
      let originY: number;

      if (autoZoom) {
        const modPhase = cam.autoPhase % 1;
        effZoom = Math.pow(2, modPhase);
        // Apex point stays fixed at (cx, cy - baseR * 0.65) while triangle expands 1x -> 2x seamlessly
        const apexScreenX = cx + cam.panX;
        const apexScreenY = cy - baseR * 0.68 + cam.panY;
        originX = apexScreenX;
        originY = apexScreenY + baseR * effZoom;
      } else {
        // Manual zoom + pan with modulo renormalization when zoomed beyond 2^12 so precision never runs out
        const integerLevel = Math.floor(Math.max(0, cam.log2Zoom));
        const frac = cam.log2Zoom - integerLevel;
        effZoom = Math.pow(2, cam.log2Zoom);
        // Keep standard manual pan/zoom up to 2^18 cleanly
        if (cam.log2Zoom > 18) {
          effZoom = Math.pow(2, 18 + frac);
        }
        originX = cx + cam.panX;
        originY = cy + cam.panY;
      }

      const R = baseR * effZoom;
      const hTri = R * 1.5;
      const halfBase = R * (Math.sqrt(3) / 2);

      // Vertices of root triangle
      const ax = originX;
      const ay = originY - R;
      const bx = originX - halfBase;
      const by = originY - R + hTri;
      const cxV = originX + halfBase;
      const cyV = originY - R + hTri;

      ctx.fillStyle = '#070C09';
      ctx.fillRect(0, 0, w, h);

      let drawn = 0;
      const strokeColors = ['#4ADE80', '#34D399', '#A7F3D0', '#22C55E'];
      const fillColors = [
        'rgba(22, 163, 74, 0.24)',
        'rgba(52, 211, 153, 0.20)',
        'rgba(16, 185, 129, 0.26)',
      ];

      function recurse(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        x3: number,
        y3: number,
        depth: number
      ) {
        const minX = Math.min(x1, x2, x3);
        const maxX = Math.max(x1, x2, x3);
        const minY = Math.min(y1, y2, y3);
        const maxY = Math.max(y1, y2, y3);

        // Viewport culling
        if (maxX < -2 || minX > w + 2 || maxY < -2 || minY > h + 2) {
          return;
        }

        const edge = Math.hypot(x2 - x1, y2 - y1);
        if (edge < 5 || depth >= 14) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fillStyle = fillColors[depth % fillColors.length];
          ctx.fill();
          ctx.strokeStyle = strokeColors[depth % strokeColors.length];
          ctx.lineWidth = edge > 24 ? 1.2 : 0.7;
          ctx.stroke();
          drawn++;
          return;
        }

        const m12x = (x1 + x2) * 0.5;
        const m12y = (y1 + y2) * 0.5;
        const m23x = (x2 + x3) * 0.5;
        const m23y = (y2 + y3) * 0.5;
        const m31x = (x3 + x1) * 0.5;
        const m31y = (y3 + y1) * 0.5;

        recurse(x1, y1, m12x, m12y, m31x, m31y, depth + 1);
        recurse(m12x, m12y, x2, y2, m23x, m23y, depth + 1);
        recurse(m31x, m31y, m23x, m23y, x3, y3, depth + 1);
      }

      recurse(ax, ay, bx, by, cxV, cyV, 0);
      setTriangleCount(drawn);
    },
    [autoZoom]
  );

  // Koch Snowflake renderer with viewport culling
  const drawKoch = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const cam = cameraRef.current;
    const scale = Math.pow(2, cam.log2Zoom);
    const R = Math.min(w, h) * 0.36 * scale;
    const cx = w / 2 + cam.panX;
    const cy = h / 2 + cam.panY;

    ctx.fillStyle = '#070C09';
    ctx.fillRect(0, 0, w, h);

    const p1 = { x: cx, y: cy - R };
    const p2 = { x: cx + R * Math.cos(Math.PI / 6), y: cy + R * Math.sin(Math.PI / 6) };
    const p3 = { x: cx - R * Math.cos(Math.PI / 6), y: cy + R * Math.sin(Math.PI / 6) };

    let segmentsDrawn = 0;
    ctx.beginPath();

    function kochEdge(
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      depth: number
    ) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const minX = Math.min(x1, x2) - len * 0.35;
      const maxX = Math.max(x1, x2) + len * 0.35;
      const minY = Math.min(y1, y2) - len * 0.35;
      const maxY = Math.max(y1, y2) + len * 0.35;

      if (maxX < 0 || minX > w || maxY < 0 || minY > h) {
        return;
      }

      if (len < 3.5 || depth >= 9) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        segmentsDrawn++;
        return;
      }

      const dx = (x2 - x1) / 3;
      const dy = (y2 - y1) / 3;
      const ax = x1 + dx;
      const ay = y1 + dy;
      const bx = x1 + 2 * dx;
      const by = y1 + 2 * dy;

      const angle = -Math.PI / 3;
      const px = ax + dx * Math.cos(angle) - dy * Math.sin(angle);
      const py = ay + dx * Math.sin(angle) + dy * Math.cos(angle);

      kochEdge(x1, y1, ax, ay, depth + 1);
      kochEdge(ax, ay, px, py, depth + 1);
      kochEdge(px, py, bx, by, depth + 1);
      kochEdge(bx, by, x2, y2, depth + 1);
    }

    kochEdge(p1.x, p1.y, p2.x, p2.y, 0);
    kochEdge(p2.x, p2.y, p3.x, p3.y, 0);
    kochEdge(p3.x, p3.y, p1.x, p1.y, 0);

    ctx.strokeStyle = paletteIdx === 1 ? '#38BDF8' : paletteIdx === 2 ? '#C084FC' : '#4ADE80';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    setTriangleCount(segmentsDrawn);
  }, [paletteIdx]);

  // Mandelbrot & Julia pixel renderer
  const drawComplexFractal = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, isJulia: boolean) => {
      const cam = cameraRef.current;
      // Render at slightly reduced scale when dragging for 60fps, full 1:1 when settled
      const scaleDiv = cam.dragging ? 3 : 1;
      const rw = Math.max(120, Math.floor(w / scaleDiv));
      const rh = Math.max(90, Math.floor(h / scaleDiv));

      const img = ctx.createImageData(rw, rh);
      const data = img.data;
      const maxIter = Math.min(260, Math.floor(80 + Math.log2(cam.complexZoom + 1) * 22));
      const spanY = 2.6 / cam.complexZoom;
      const spanX = (spanY * rw) / rh;
      const minRe = cam.cx - spanX / 2;
      const minIm = cam.cy - spanY / 2;

      for (let py = 0; py < rh; py++) {
        const im0 = minIm + (py / rh) * spanY;
        for (let px = 0; px < rw; px++) {
          const re0 = minRe + (px / rw) * spanX;
          let zr = isJulia ? re0 : 0;
          let zi = isJulia ? im0 : 0;
          const cr = isJulia ? juliaC.re : re0;
          const ci = isJulia ? juliaC.im : im0;

          let iter = 0;
          let zr2 = zr * zr;
          let zi2 = zi * zi;
          while (zr2 + zi2 <= 4 && iter < maxIter) {
            zi = 2 * zr * zi + ci;
            zr = zr2 - zi2 + cr;
            zr2 = zr * zr;
            zi2 = zi * zi;
            iter++;
          }

          const idx = (py * rw + px) * 4;
          if (iter === maxIter) {
            data[idx] = 7;
            data[idx + 1] = 12;
            data[idx + 2] = 9;
            data[idx + 3] = 255;
          } else {
            const smooth = iter + 1 - Math.log(Math.log(zr2 + zi2) / 2) / Math.LN2;
            const t = (smooth * 0.045) % 1;
            const [r, g, b] = getEmeraldColor(t, paletteIdx);
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
          }
        }
      }

      if (scaleDiv === 1) {
        ctx.putImageData(img, 0, 0);
      } else {
        const off = document.createElement('canvas');
        off.width = rw;
        off.height = rh;
        const octx = off.getContext('2d');
        if (octx) {
          octx.putImageData(img, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(off, 0, 0, w, h);
        }
      }
      setTriangleCount(maxIter);
    },
    [juliaC.im, juliaC.re, paletteIdx]
  );

  // Resize observer to keep canvas crisp
  useEffect(() => {
    const syncSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const targetW = Math.max(320, Math.floor(rect.width));
      const targetH = Math.max(280, Math.floor(rect.height));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  // Animation loop for infinite Sierpinski zoom & responsive canvas redraw
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const canvas = canvasRef.current;
      const cam = cameraRef.current;

      if (activeFractal === 'sierpinski' && autoZoom) {
        cam.autoPhase += dt * 0.65;
        setZoomExp(cam.autoPhase);
      } else if (
        (activeFractal === 'mandelbrot' || activeFractal === 'julia') &&
        autoZoom
      ) {
        cam.complexZoom *= Math.pow(1.45, dt);
        setZoomExp(Math.log2(cam.complexZoom));
      }

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (activeFractal === 'sierpinski') {
            drawSierpinski(ctx, canvas.width, canvas.height);
          } else if (activeFractal === 'koch') {
            drawKoch(ctx, canvas.width, canvas.height);
          } else {
            drawComplexFractal(ctx, canvas.width, canvas.height, activeFractal === 'julia');
          }
        }
      }

      if (autoZoom) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [activeFractal, autoZoom, drawComplexFractal, drawKoch, drawSierpinski, juliaC, paletteIdx, zoomExp]);

  // Manual Wheel Zoom anchored at cursor
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cam = cameraRef.current;
    const zoomFactor = e.deltaY < 0 ? 1.22 : 1 / 1.22;

    if (activeFractal === 'sierpinski' || activeFractal === 'koch') {
      if (autoZoom) setAutoZoom(false);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2 + (activeFractal === 'sierpinski' ? Math.min(canvas.width, canvas.height) * 0.44 * 0.14 : 0);
      const prevScale = Math.pow(2, cam.log2Zoom);
      const nextLog2 = Math.max(-1, Math.min(24, cam.log2Zoom + Math.log2(zoomFactor)));
      const nextScale = Math.pow(2, nextLog2);
      const ratio = nextScale / prevScale;

      cam.panX = mx - cx - (mx - cx - cam.panX) * ratio;
      cam.panY = my - cy - (my - cy - cam.panY) * ratio;
      cam.log2Zoom = nextLog2;
      setZoomExp(nextLog2);
    } else {
      const spanY = 2.6 / cam.complexZoom;
      const spanX = (spanY * canvas.width) / canvas.height;
      const targetRe = cam.cx + ((mx / canvas.width) - 0.5) * spanX;
      const targetIm = cam.cy + ((my / canvas.height) - 0.5) * spanY;

      cam.complexZoom = Math.max(0.5, Math.min(1e11, cam.complexZoom * zoomFactor));
      const newSpanY = 2.6 / cam.complexZoom;
      const newSpanX = (newSpanY * canvas.width) / canvas.height;
      cam.cx = targetRe - ((mx / canvas.width) - 0.5) * newSpanX;
      cam.cy = targetIm - ((my / canvas.height) - 0.5) * newSpanY;

      setZoomExp(Math.log2(cam.complexZoom));
      setCenterInfo({ cx: cam.cx, cy: cam.cy });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cameraRef.current.dragging = true;
    cameraRef.current.lastX = e.clientX;
    cameraRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = cameraRef.current;
    if (!cam.dragging) return;
    const dx = e.clientX - cam.lastX;
    const dy = e.clientY - cam.lastY;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;

    const canvas = canvasRef.current;
    if (!canvas) return;

    if (activeFractal === 'sierpinski' || activeFractal === 'koch') {
      cam.panX += dx;
      cam.panY += dy;
      setCenterInfo({ cx: Math.round(cam.panX), cy: Math.round(cam.panY) });
    } else {
      const spanY = 2.6 / cam.complexZoom;
      const spanX = (spanY * canvas.width) / canvas.height;
      cam.cx -= (dx / canvas.width) * spanX;
      cam.cy -= (dy / canvas.height) * spanY;
      setCenterInfo({ cx: cam.cx, cy: cam.cy });
    }
    // Force immediate repaint when autoZoom is paused
    if (!autoZoom) {
      setZoomExp((z) => z + 0.0000001);
    }
  };

  const handlePointerUp = () => {
    cameraRef.current.dragging = false;
    if (!autoZoom) {
      setZoomExp((z) => z + 0.0000001);
    }
  };

  const stepZoom = (factor: number) => {
    const cam = cameraRef.current;
    if (activeFractal === 'sierpinski' || activeFractal === 'koch') {
      setAutoZoom(false);
      const next = Math.max(-1, Math.min(24, cam.log2Zoom + Math.log2(factor)));
      cam.log2Zoom = next;
      setZoomExp(next);
    } else {
      cam.complexZoom = Math.max(0.5, Math.min(1e11, cam.complexZoom * factor));
      setZoomExp(Math.log2(cam.complexZoom));
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#070C09] text-[#E6ECE8] overflow-hidden">
      {/* Top Fractal Selector & Controls Bar */}
      <div className="shrink-0 px-4 py-3 border-b border-[#26382E] bg-[#111A15] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FRACTALS.map((f) => {
            const Icon =
              f.id === 'sierpinski'
                ? Triangle
                : f.id === 'koch'
                  ? Snowflake
                  : f.id === 'mandelbrot'
                    ? Compass
                    : Orbit;
            const active = activeFractal === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectFractal(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium m3-transition whitespace-nowrap ${
                  active
                    ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                    : 'bg-[#17231C] text-[#93A69B] border border-[#26382E] hover:text-[#E6ECE8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{f.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoZoom((a) => !a)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold m3-transition whitespace-nowrap ${
              autoZoom
                ? 'bg-[#143324] text-[#4ADE80] border border-[#22C55E]'
                : 'bg-[#17231C] text-[#E6ECE8] border border-[#26382E] hover:bg-[#1E2E25]'
            }`}
          >
            {autoZoom ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoZoom ? 'Pausar zoom infinito' : 'Zoom infinito'}</span>
          </button>

          <button
            type="button"
            onClick={() => stepZoom(1.8)}
            title="Acercar"
            aria-label="Acercar"
            className="p-2 rounded-xl bg-[#17231C] border border-[#26382E] hover:bg-[#1E2E25] m3-transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stepZoom(1 / 1.8)}
            title="Alejar"
            aria-label="Alejar"
            className="p-2 rounded-xl bg-[#17231C] border border-[#26382E] hover:bg-[#1E2E25] m3-transition"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setPaletteIdx((p) => (p + 1) % 3)}
            title="Cambiar paleta de color"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17231C] border border-[#26382E] text-xs font-medium hover:bg-[#1E2E25] m3-transition whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Paleta</span>
          </button>

          <button
            type="button"
            onClick={() => resetCamera(activeFractal)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17231C] border border-[#26382E] text-xs font-medium hover:bg-[#1E2E25] m3-transition whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>

      {/* Main Canvas + Info Rail */}
      <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Interactive Canvas */}
        <div ref={containerRef} className="relative flex-1 min-w-0 min-h-[300px] overflow-hidden">
          <canvas
            ref={canvasRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
          />

          {/* Quiet Floating Telemetry Strip (top-left, zero pill clutter) */}
          <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-[#0B120E]/80 border border-[#26382E] text-xs text-[#93A69B] flex flex-wrap items-center gap-2.5">
            <span className="text-[#E6ECE8] font-semibold">{activeInfo.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#4ADE80]">
              Zoom {formatZoomPower(Math.max(0, zoomExp))}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeFractal === 'sierpinski' || activeFractal === 'koch'
                ? `Elementos: ${triangleCount}`
                : `Iteraciones: ${triangleCount}`}
            </span>
          </div>
        </div>

        {/* Side Exploration & Math Inspector */}
        <aside className="w-full lg:w-[300px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#26382E] bg-[#111A15] p-4 overflow-y-auto space-y-5">
          <div className="space-y-1.5">
            <div className="text-xs text-[#34D399] font-medium">
              Atajo de exploración · Z + X
            </div>
            <h2 className="text-base font-bold font-display">{activeInfo.name}</h2>
            <p className="text-xs text-[#93A69B] leading-relaxed">
              {activeInfo.description}
            </p>
          </div>

          <div className="rounded-xl border border-[#26382E] bg-[#17231C] p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#93A69B]">Dimensión fractal</span>
              <span className="font-mono tabular-nums font-semibold text-[#4ADE80]">
                {activeInfo.dimension}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#93A69B]">Fórmula</span>
              <span className="font-mono text-[#E6ECE8]">{activeInfo.formula}</span>
            </div>
            {(activeFractal === 'mandelbrot' || activeFractal === 'julia') && (
              <div className="pt-1 border-t border-[#26382E] font-mono tabular-nums text-[11px] text-[#93A69B]">
                Centro: {centerInfo.cx.toFixed(5)} + {centerInfo.cy.toFixed(5)}i
              </div>
            )}
          </div>

          {activeFractal === 'mandelbrot' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#E6ECE8]">
                Zonas interesantes para investigar
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {MANDELBROT_SPOTS.map((spot) => (
                  <button
                    key={spot.label}
                    type="button"
                    onClick={() => {
                      setAutoZoom(false);
                      cameraRef.current.cx = spot.cx;
                      cameraRef.current.cy = spot.cy;
                      cameraRef.current.complexZoom = spot.zoom;
                      setCenterInfo({ cx: spot.cx, cy: spot.cy });
                      setZoomExp(Math.log2(spot.zoom));
                    }}
                    className="px-3 py-2 rounded-xl border border-[#26382E] bg-[#17231C] hover:bg-[#1E2E25] text-left text-xs font-medium m3-transition"
                  >
                    {spot.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeFractal === 'julia' && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#E6ECE8]">
                Ajustar constante compleja c
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-[#93A69B] font-mono tabular-nums">
                  <span>Parte Real (Re)</span>
                  <span>{juliaC.re.toFixed(4)}</span>
                </div>
                <input
                  type="range"
                  min={-1.1}
                  max={0.6}
                  step={0.005}
                  value={juliaC.re}
                  onChange={(e) =>
                    setJuliaC((prev) => ({ ...prev, re: Number(e.target.value) }))
                  }
                  className="w-full accent-[#22C55E]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-[#93A69B] font-mono tabular-nums">
                  <span>Parte Imaginaria (Im)</span>
                  <span>{juliaC.im.toFixed(4)}</span>
                </div>
                <input
                  type="range"
                  min={-0.9}
                  max={1.05}
                  step={0.005}
                  value={juliaC.im}
                  onChange={(e) =>
                    setJuliaC((prev) => ({ ...prev, im: Number(e.target.value) }))
                  }
                  className="w-full accent-[#22C55E]"
                />
              </label>

              <div className="grid grid-cols-1 gap-1.5 pt-1">
                {JULIA_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setJuliaC({ re: preset.re, im: preset.im })}
                    className="px-3 py-2 rounded-xl border border-[#26382E] bg-[#17231C] hover:bg-[#1E2E25] text-left text-xs font-medium m3-transition"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="text-[11px] text-[#93A69B] leading-relaxed pt-2 border-t border-[#26382E]">
            Usa la rueda del ratón para acercar o alejar cualquier zona y arrastra con el ratón
            para desplazarte libremente por el fractal.
          </div>
        </aside>
      </div>
    </div>
  );
}
