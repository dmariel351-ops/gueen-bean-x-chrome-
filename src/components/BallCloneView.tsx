import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Circle,
  ArrowDownToLine,
  RotateCcw,
  Volume2,
  VolumeX,
  Move,
  Infinity as InfinityIcon,
  Play,
  Pause,
} from 'lucide-react';

const LOGICAL_W = 900;
const LOGICAL_H = 500;
// Maximum live physics particles drawn per frame so 60fps remains smooth even at 10^1000+ total balls
const SIM_CAP = 100_000;
const VECTOR_RENDER_THRESHOLD = 2_400;
const LOG10_2 = Math.log10(2);

function formatInfiniteBallCount(doublings: number): string {
  if (doublings <= 0) return '1';
  if (doublings < 40) {
    return (1n << BigInt(doublings)).toLocaleString('es-ES');
  }
  if (doublings <= 3000) {
    const s = (1n << BigInt(doublings)).toString();
    const exp = s.length - 1;
    const head = s[0];
    const frac = s.slice(1, 16);
    return `${head}.${frac}E+${exp.toLocaleString('es-ES')}`;
  }
  const log10Val = doublings * LOG10_2;
  const exp = Math.floor(log10Val);
  const mantissa = Math.pow(10, log10Val - exp);
  return `${mantissa.toFixed(12)}E+${exp.toLocaleString('es-ES')}`;
}

function hslToAbgr(h: number, s: number, l: number): number {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hp < 1) {
    r1 = c;
    g1 = x;
  } else if (hp < 2) {
    r1 = x;
    g1 = c;
  } else if (hp < 3) {
    g1 = c;
    b1 = x;
  } else if (hp < 4) {
    g1 = x;
    b1 = c;
  } else if (hp < 5) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  const m = l - c / 2;
  const r = Math.round((r1 + m) * 255);
  const g = Math.round((g1 + m) * 255);
  const b = Math.round((b1 + m) * 255);
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

function getAccentColorHex(): string {
  if (typeof window === 'undefined') return '#22C55E';
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--gc-accent-solid')
    .trim();
  return raw || '#22C55E';
}

export function BallCloneView() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);
  const buf32Ref = useRef<Uint32Array | null>(null);

  const [doublings, setDoublings] = useState(0);
  const [muted, setMuted] = useState(false);
  const [autoSquash, setAutoSquash] = useState(false);
  const [squashPulse, setSquashPulse] = useState(false);

  // Pre-allocated typed arrays for live physics simulation (up to 100,000 visible particles representing ∞ total)
  const simRef = useRef({
    simCount: 1,
    doublings: 0,
    bx: new Float32Array(SIM_CAP),
    by: new Float32Array(SIM_CAP),
    bvx: new Float32Array(SIM_CAP),
    bvy: new Float32Array(SIM_CAP),
    bhue: new Float32Array(SIM_CAP),
    babgr: new Uint32Array(SIM_CAP),
    pressAnim: 0,
    keys: { up: false, down: false, left: false, right: false },
    pointer: {
      active: false,
      x: LOGICAL_W / 2,
      y: LOGICAL_H / 2,
      prevX: LOGICAL_W / 2,
      prevY: LOGICAL_H / 2,
    },
    initialized: false,
  });

  const initSingleBall = useCallback(() => {
    const sim = simRef.current;
    sim.simCount = 1;
    sim.doublings = 0;
    sim.bx[0] = LOGICAL_W / 2;
    sim.by[0] = LOGICAL_H / 2;
    sim.bvx[0] = 0;
    sim.bvy[0] = 0;
    sim.bhue[0] = 142;
    sim.babgr[0] = hslToAbgr(142, 0.78, 0.56);
    sim.pressAnim = 0;
    sim.initialized = true;
    setDoublings(0);
    setAutoSquash(false);
  }, []);

  useEffect(() => {
    if (!simRef.current.initialized) {
      initSingleBall();
    }
  }, [initSingleBall]);

  const playSquashSound = useCallback(
    (nextDoublings: number) => {
      if (muted) return;
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const baseFreq = Math.max(130, 430 - (nextDoublings % 24) * 10);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.055);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.14);

        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      } catch {
        // ignore audio errors
      }
    },
    [muted]
  );

  // Squash without exploding and duplicate infinitely (x2 every press, no upper limit)
  const handleSquashAndDuplicate = useCallback(() => {
    const sim = simRef.current;
    const currentSim = sim.simCount;
    const nextDoublings = sim.doublings + 1;
    sim.doublings = nextDoublings;
    sim.pressAnim = 1;

    setSquashPulse(true);
    window.setTimeout(() => setSquashPulse(false), 160);

    if (currentSim < SIM_CAP) {
      const nextSim = Math.min(SIM_CAP, currentSim * 2);
      const toSpawn = nextSim - currentSim;

      for (let i = 0; i < toSpawn; i++) {
        const srcIdx = i % currentSim;
        const dstIdx = currentSim + i;
        const angle = (Math.random() - 0.5) * 1.4;
        const pushSpeed = 110 + Math.random() * 180;
        const side = i % 2 === 0 ? 1 : -1;

        sim.bvx[srcIdx] = sim.bvx[srcIdx] * 0.7 - side * (pushSpeed * 0.55);
        sim.bvy[srcIdx] = -Math.abs(sim.bvy[srcIdx]) * 0.45 - 65 - Math.random() * 60;

        sim.bx[dstIdx] = Math.max(8, Math.min(LOGICAL_W - 8, sim.bx[srcIdx] + side * 4));
        sim.by[dstIdx] = Math.max(8, Math.min(LOGICAL_H - 8, sim.by[srcIdx]));
        sim.bvx[dstIdx] = side * pushSpeed + Math.sin(angle) * 50;
        sim.bvy[dstIdx] = -80 - Math.random() * 140;

        const nextHue = (sim.bhue[srcIdx] + 11 + (i % 7) * 2) % 360;
        sim.bhue[dstIdx] = nextHue;
        sim.babgr[dstIdx] = hslToAbgr(nextHue, 0.78, 0.56);
      }

      sim.simCount = nextSim;
    } else {
      // Past 100,000 visible particles: keep squashing & evolving all 100k particles smoothly while total count doubles infinitely
      const hueShift = (nextDoublings * 19) % 360;
      const batchStart = (nextDoublings * 12500) % SIM_CAP;
      for (let k = 0; k < 25000; k++) {
        const idx = (batchStart + k) % SIM_CAP;
        sim.bvx[idx] += (Math.random() - 0.5) * 140;
        sim.bvy[idx] = -Math.abs(sim.bvy[idx]) * 0.55 - 70 - Math.random() * 80;
        const h = (sim.bhue[idx] + hueShift + (k % 13)) % 360;
        sim.bhue[idx] = h;
        sim.babgr[idx] = hslToAbgr(h, 0.82, 0.58);
      }
    }

    setDoublings(nextDoublings);
    playSquashSound(nextDoublings);
  }, [playSquashSound]);

  // Optional auto-squash interval for continuous infinite multiplication
  useEffect(() => {
    if (!autoSquash) return;
    const id = window.setInterval(() => {
      handleSquashAndDuplicate();
    }, 140);
    return () => window.clearInterval(id);
  }, [autoSquash, handleSquashAndDuplicate]);

  // Keyboard movement (WASD / Arrows) + Spacebar to press squash button
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase() || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        simRef.current.keys.right = true;
      } else if (e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        simRef.current.keys.up = true;
      } else if (e.key === 'ArrowDown' || k === 's') {
        e.preventDefault();
        simRef.current.keys.down = true;
      } else if (e.key === ' ' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
        e.preventDefault();
        handleSquashAndDuplicate();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') simRef.current.keys.left = false;
      else if (e.key === 'ArrowRight' || k === 'd') simRef.current.keys.right = false;
      else if (e.key === 'ArrowUp' || k === 'w') simRef.current.keys.up = false;
      else if (e.key === 'ArrowDown' || k === 's') simRef.current.keys.down = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleSquashAndDuplicate]);

  // Main 60fps Simulation & Hybrid Canvas Renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      const sim = simRef.current;
      const n = sim.simCount;

      const radius =
        n === 1
          ? 26
          : n <= 16
            ? 20
            : n <= 128
              ? 13
              : n <= 1024
                ? 7.5
                : n <= 8192
                  ? 4.2
                  : n <= 32768
                    ? 2.8
                    : 2;

      if (sim.pressAnim > 0) {
        sim.pressAnim = Math.max(0, sim.pressAnim - dt * 4.5);
      }

      let keyAx = 0;
      let keyAy = 0;
      const moveForce = n === 1 ? 1450 : 950;
      if (sim.keys.left) keyAx -= moveForce;
      if (sim.keys.right) keyAx += moveForce;
      if (sim.keys.up) keyAy -= moveForce;
      if (sim.keys.down) keyAy += moveForce;

      const damping = n === 1 ? Math.pow(0.08, dt) : Math.pow(0.45, dt);
      const gravity = n === 1 ? 0 : 210;
      const minX = radius + 2;
      const maxX = LOGICAL_W - radius - 2;
      const minY = radius + 2;
      const maxY = LOGICAL_H - radius - 2;

      const ptr = sim.pointer;
      const ptrVx = (ptr.x - ptr.prevX) / Math.max(dt, 0.008);
      const ptrVy = (ptr.y - ptr.prevY) / Math.max(dt, 0.008);
      ptr.prevX = ptr.x;
      ptr.prevY = ptr.y;

      for (let i = 0; i < n; i++) {
        let vx = sim.bvx[i];
        let vy = sim.bvy[i];

        vx += keyAx * dt;
        vy += (keyAy + gravity) * dt;

        if (ptr.active) {
          if (n === 1) {
            sim.bx[0] += (ptr.x - sim.bx[0]) * Math.min(1, dt * 18);
            sim.by[0] += (ptr.y - sim.by[0]) * Math.min(1, dt * 18);
            vx = ptrVx * 0.45;
            vy = ptrVy * 0.45;
          } else {
            const dx = ptr.x - sim.bx[i];
            const dy = ptr.y - sim.by[i];
            const distSq = dx * dx + dy * dy;
            if (distSq < 34_000 && distSq > 4) {
              const invDist = 1 / Math.sqrt(distSq);
              const pull = 1200 * (1 - distSq / 34_000) * dt;
              vx += dx * invDist * pull + ptrVx * 0.14 * dt;
              vy += dy * invDist * pull + ptrVy * 0.14 * dt;
            }
          }
        }

        vx *= damping;
        vy *= damping;

        let x = sim.bx[i] + vx * dt;
        let y = sim.by[i] + vy * dt;

        if (x < minX) {
          x = minX;
          vx = Math.abs(vx) * 0.82;
        } else if (x > maxX) {
          x = maxX;
          vx = -Math.abs(vx) * 0.82;
        }

        if (y < minY) {
          y = minY;
          vy = Math.abs(vy) * 0.82;
        } else if (y > maxY) {
          y = maxY;
          vy = -Math.abs(vy) * 0.78;
        }

        sim.bx[i] = x;
        sim.by[i] = y;
        sim.bvx[i] = vx;
        sim.bvy[i] = vy;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const squashFactor = sim.pressAnim;
          const scaleX = 1 + squashFactor * 0.65;
          const scaleY = 1 - squashFactor * 0.58;

          if (n <= VECTOR_RENDER_THRESHOLD) {
            ctx.fillStyle = '#0B120E';
            ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 1;
            for (let gx = 45; gx < LOGICAL_W; gx += 45) {
              ctx.beginPath();
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, LOGICAL_H);
              ctx.stroke();
            }
            for (let gy = 50; gy < LOGICAL_H; gy += 50) {
              ctx.beginPath();
              ctx.moveTo(0, gy);
              ctx.lineTo(LOGICAL_W, gy);
              ctx.stroke();
            }

            const accentHex = getAccentColorHex();

            for (let i = 0; i < n; i++) {
              const x = sim.bx[i];
              const y = sim.by[i];
              const rx = radius * scaleX;
              const ry = Math.max(2, radius * scaleY);

              ctx.fillStyle = i === 0 ? accentHex : `hsl(${sim.bhue[i]}, 78%, 58%)`;
              ctx.beginPath();
              ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
              ctx.fill();

              if (radius >= 8) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                ctx.beginPath();
                ctx.ellipse(
                  x - rx * 0.28,
                  y - ry * 0.28,
                  rx * 0.26,
                  Math.max(1.2, ry * 0.24),
                  -0.4,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
            }
          } else {
            if (!imageDataRef.current) {
              imageDataRef.current = ctx.createImageData(LOGICAL_W, LOGICAL_H);
              buf32Ref.current = new Uint32Array(imageDataRef.current.data.buffer);
            }
            const buf32 = buf32Ref.current!;
            buf32.fill(0xff0e120b);

            const rx = Math.max(1, Math.round(radius * scaleX));
            const ry = Math.max(1, Math.round(radius * scaleY));

            if (rx <= 2 && ry <= 2) {
              for (let i = 0; i < n; i++) {
                const cx = sim.bx[i] | 0;
                const cy = sim.by[i] | 0;
                if (cx < 2 || cx >= LOGICAL_W - 2 || cy < 2 || cy >= LOGICAL_H - 2) continue;
                const col = sim.babgr[i];
                const rowCenter = cy * LOGICAL_W + cx;
                buf32[rowCenter - LOGICAL_W] = col;
                buf32[rowCenter - 1] = col;
                buf32[rowCenter] = col;
                buf32[rowCenter + 1] = col;
                buf32[rowCenter + LOGICAL_W] = col;
                if (squashFactor > 0.25) {
                  buf32[rowCenter - 2] = col;
                  buf32[rowCenter + 2] = col;
                }
              }
            } else {
              const rxSq = rx * rx;
              const rySq = ry * ry;
              for (let i = 0; i < n; i++) {
                const cx = sim.bx[i] | 0;
                const cy = sim.by[i] | 0;
                const col = sim.babgr[i];
                const yStart = Math.max(0, cy - ry);
                const yEnd = Math.min(LOGICAL_H - 1, cy + ry);
                const xStart = Math.max(0, cx - rx);
                const xEnd = Math.min(LOGICAL_W - 1, cx + rx);
                for (let py = yStart; py <= yEnd; py++) {
                  const dy = py - cy;
                  const dyTerm = (dy * dy) / rySq;
                  const rowOffset = py * LOGICAL_W;
                  for (let px = xStart; px <= xEnd; px++) {
                    const dx = px - cx;
                    if ((dx * dx) / rxSq + dyTerm <= 1) {
                      buf32[rowOffset + px] = col;
                    }
                  }
                }
              }
            }

            ctx.putImageData(imageDataRef.current, 0, 0);
          }

          // Mechanical Squash Press-Plate overlay
          if (sim.pressAnim > 0.02) {
            const plateY = (1 - Math.abs(sim.pressAnim - 0.5) * 2) * (LOGICAL_H * 0.22);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.14 * sim.pressAnim})`;
            ctx.fillRect(0, 0, LOGICAL_W, plateY + 18);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.65 * sim.pressAnim})`;
            ctx.fillRect(0, plateY + 14, LOGICAL_W, 4);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updatePointerPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_H;
    simRef.current.pointer.x = Math.max(0, Math.min(LOGICAL_W, x));
    simRef.current.pointer.y = Math.max(0, Math.min(LOGICAL_H, y));
  };

  const formattedCount = formatInfiniteBallCount(doublings);

  return (
    <div className="h-full w-full overflow-y-auto bg-gc-bg text-gc-text">
      <div className="max-w-5xl mx-auto px-6 py-6 space-y-5">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gc-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
              <Circle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-display">
                Pelota Multiplicadora Infinita (C)
              </h1>
              <p className="text-xs text-gc-muted">
                Mueve la pelota con el ratón, dedo o WASD · Al aplastarla no explota, ¡se duplica sin límite hasta el infinito!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="p-2.5 rounded-xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 m3-transition shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setAutoSquash((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold m3-transition whitespace-nowrap shrink-0 ${
                autoSquash
                  ? 'border-gc-accent bg-gc-tonal text-gc-on-tonal'
                  : 'border-gc-border bg-gc-surface hover:bg-gc-surface-2'
              }`}
            >
              {autoSquash ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoSquash ? 'Pausar auto' : 'Auto-aplastar'}</span>
            </button>

            <button
              type="button"
              onClick={initSingleBall}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-xs font-semibold m3-transition whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar a 1</span>
            </button>

            <button
              type="button"
              onClick={handleSquashAndDuplicate}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-xs md:text-sm font-bold shadow-md hover:opacity-95 active:scale-95 m3-transition whitespace-nowrap shrink-0 ${
                squashPulse ? 'scale-95' : ''
              }`}
            >
              <ArrowDownToLine className="w-4 h-4 shrink-0" />
              <span>Aplastar pelota (x2)</span>
            </button>
          </div>
        </header>

        {/* Live Infinite Counter */}
        <section className="rounded-2xl border border-gc-border bg-gc-surface p-4 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="flex flex-wrap items-baseline gap-3 min-w-0">
              <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-gc-accent break-all">
                {formattedCount}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-gc-muted whitespace-nowrap">
                <InfinityIcon className="w-3.5 h-3.5 text-gc-accent" />
                <span>pelotas (sin límite · infinito)</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gc-muted">
              <span className="inline-flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-gc-accent" />
                <span>Arrastra o usa WASD para mover</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Aplastadas: {doublings.toLocaleString('es-ES')} (2^{doublings.toLocaleString('es-ES')})
              </span>
              <span aria-hidden="true">·</span>
              <span>Espacio = Aplastar</span>
            </div>
          </div>
        </section>

        {/* Interactive Arena */}
        <section className="relative rounded-2xl border border-gc-border bg-[#0B120E] overflow-hidden shadow-lg">
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              simRef.current.pointer.active = true;
              updatePointerPos(e.clientX, e.clientY);
              simRef.current.pointer.prevX = simRef.current.pointer.x;
              simRef.current.pointer.prevY = simRef.current.pointer.y;
            }}
            onPointerMove={(e) => {
              updatePointerPos(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              simRef.current.pointer.active = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => {
              simRef.current.pointer.active = false;
            }}
            className="w-full h-auto block cursor-grab active:cursor-grabbing touch-none"
          />

          {/* Tactile On-Arena Big Press Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gc-surface border-t border-gc-border">
            <span className="text-xs text-gc-muted">
              Pulsa el botón para aplastar la pelota contra el suelo y duplicarla infinitamente (∞).
            </span>
            <button
              type="button"
              onClick={handleSquashAndDuplicate}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-sm font-bold hover:opacity-95 active:scale-95 m3-transition whitespace-nowrap shrink-0"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>Presionar para aplastar (x2)</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
