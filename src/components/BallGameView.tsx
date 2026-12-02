import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, CircleDot, Grid3X3 } from 'lucide-react';

type BallGameState = 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
}

interface BallGameViewProps {
  onSwitchToXO: () => void;
}

const LOGICAL_W = 760;
const LOGICAL_H = 440;
const PADDLE_W = 112;
const PADDLE_H = 14;
const BALL_R = 9;

function createBricks(level: number): Brick[] {
  const rows = Math.min(4 + Math.floor((level - 1) / 2), 6);
  const cols = 8;
  const padX = 24;
  const padTop = 36;
  const gap = 8;
  const totalGap = gap * (cols - 1);
  const bw = (LOGICAL_W - padX * 2 - totalGap) / cols;
  const bh = 20;
  const bricks: Brick[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hp = r === 0 && level >= 2 ? 2 : 1;
      bricks.push({
        x: padX + c * (bw + gap),
        y: padTop + r * (bh + gap),
        w: bw,
        h: bh,
        hp,
        maxHp: hp,
      });
    }
  }
  return bricks;
}

export function BallGameView({ onSwitchToXO }: BallGameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [gameState, setGameState] = useState<BallGameState>('PLAYING');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [muted, setMuted] = useState(false);

  const simRef = useRef({
    paddleX: LOGICAL_W / 2 - PADDLE_W / 2,
    ballX: LOGICAL_W / 2,
    ballY: LOGICAL_H - 64,
    vx: 250,
    vy: -280,
    bricks: createBricks(1),
    trail: [] as Array<{ x: number; y: number }>,
    keys: { left: false, right: false },
    score: 0,
    lives: 3,
    level: 1,
    state: 'PLAYING' as BallGameState,
  });

  const playTone = useCallback(
    (freq: number, duration = 0.06, type: OscillatorType = 'sine') => {
      if (muted) return;
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // ignore audio errors
      }
    },
    [muted]
  );

  const resetGame = useCallback((nextLevel = 1, keepScore = false) => {
    const baseSpeed = 260 + (nextLevel - 1) * 28;
    const prevScore = keepScore ? simRef.current.score : 0;
    const prevLives = keepScore ? simRef.current.lives : 3;

    simRef.current = {
      paddleX: LOGICAL_W / 2 - PADDLE_W / 2,
      ballX: LOGICAL_W / 2,
      ballY: LOGICAL_H - 64,
      vx: baseSpeed * (Math.random() > 0.5 ? 1 : -1) * 0.85,
      vy: -baseSpeed,
      bricks: createBricks(nextLevel),
      trail: [],
      keys: { left: false, right: false },
      score: prevScore,
      lives: prevLives,
      level: nextLevel,
      state: 'PLAYING',
    };

    setScore(prevScore);
    setLives(prevLives);
    setLevel(nextLevel);
    setGameState('PLAYING');
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') {
        simRef.current.state = 'PAUSED';
        return 'PAUSED';
      }
      if (prev === 'PAUSED') {
        simRef.current.state = 'PLAYING';
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  // Keyboard paddle controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        simRef.current.keys.right = true;
      } else if (e.key === ' ' && !e.altKey) {
        e.preventDefault();
        if (simRef.current.state === 'GAME_OVER' || simRef.current.state === 'VICTORY') {
          resetGame(1, false);
        } else {
          togglePause();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        simRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        simRef.current.keys.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetGame, togglePause]);

  // Main requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      const sim = simRef.current;

      if (sim.state === 'PLAYING') {
        // Keyboard paddle move
        const paddleSpeed = 520;
        if (sim.keys.left) sim.paddleX -= paddleSpeed * dt;
        if (sim.keys.right) sim.paddleX += paddleSpeed * dt;
        sim.paddleX = Math.max(8, Math.min(LOGICAL_W - PADDLE_W - 8, sim.paddleX));

        // Update trail
        sim.trail.push({ x: sim.ballX, y: sim.ballY });
        if (sim.trail.length > 10) sim.trail.shift();

        // Move ball
        sim.ballX += sim.vx * dt;
        sim.ballY += sim.vy * dt;

        // Wall collisions
        if (sim.ballX - BALL_R <= 0) {
          sim.ballX = BALL_R;
          sim.vx = Math.abs(sim.vx);
          playTone(360, 0.04);
        } else if (sim.ballX + BALL_R >= LOGICAL_W) {
          sim.ballX = LOGICAL_W - BALL_R;
          sim.vx = -Math.abs(sim.vx);
          playTone(360, 0.04);
        }

        if (sim.ballY - BALL_R <= 0) {
          sim.ballY = BALL_R;
          sim.vy = Math.abs(sim.vy);
          playTone(420, 0.04);
        }

        // Paddle collision
        const paddleY = LOGICAL_H - 28;
        if (
          sim.vy > 0 &&
          sim.ballY + BALL_R >= paddleY &&
          sim.ballY - BALL_R <= paddleY + PADDLE_H &&
          sim.ballX >= sim.paddleX - BALL_R &&
          sim.ballX <= sim.paddleX + PADDLE_W + BALL_R
        ) {
          const hitRatio = (sim.ballX - (sim.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
          const speed = Math.hypot(sim.vx, sim.vy);
          const maxAngle = (65 * Math.PI) / 180;
          const angle = Math.max(-1, Math.min(1, hitRatio)) * maxAngle;
          sim.vx = speed * Math.sin(angle);
          sim.vy = -Math.abs(speed * Math.cos(angle));
          sim.ballY = paddleY - BALL_R;
          playTone(520, 0.06, 'triangle');
        }

        // Brick collisions
        for (let i = 0; i < sim.bricks.length; i++) {
          const b = sim.bricks[i];
          if (b.hp <= 0) continue;
          if (
            sim.ballX + BALL_R > b.x &&
            sim.ballX - BALL_R < b.x + b.w &&
            sim.ballY + BALL_R > b.y &&
            sim.ballY - BALL_R < b.y + b.h
          ) {
            b.hp -= 1;
            const overlapLeft = sim.ballX + BALL_R - b.x;
            const overlapRight = b.x + b.w - (sim.ballX - BALL_R);
            const overlapTop = sim.ballY + BALL_R - b.y;
            const overlapBottom = b.y + b.h - (sim.ballY - BALL_R);
            const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
            if (minOverlap === overlapLeft || minOverlap === overlapRight) {
              sim.vx = -sim.vx;
            } else {
              sim.vy = -sim.vy;
            }

            sim.score += 10 * sim.level;
            setScore(sim.score);
            setBestScore((prev) => Math.max(prev, sim.score));
            playTone(b.hp === 0 ? 680 : 480, 0.07);
            break;
          }
        }

        // Check level clear
        if (sim.bricks.every((b) => b.hp <= 0)) {
          const nextLvl = sim.level + 1;
          playTone(880, 0.14);
          if (nextLvl > 5) {
            sim.state = 'VICTORY';
            setGameState('VICTORY');
          } else {
            resetGame(nextLvl, true);
          }
        }

        // Missed bottom
        if (sim.ballY - BALL_R > LOGICAL_H) {
          sim.lives -= 1;
          setLives(sim.lives);
          playTone(180, 0.18, 'sawtooth');
          if (sim.lives <= 0) {
            sim.state = 'GAME_OVER';
            setGameState('GAME_OVER');
          } else {
            sim.ballX = sim.paddleX + PADDLE_W / 2;
            sim.ballY = LOGICAL_H - 54;
            sim.vx = 240 * (Math.random() > 0.5 ? 1 : -1);
            sim.vy = -270;
            sim.trail = [];
          }
        }
      }

      // Draw frame
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

          // Arena background
          ctx.fillStyle = '#0B120E';
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

          // Subtle grid lines
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.06)';
          ctx.lineWidth = 1;
          for (let gx = 40; gx < LOGICAL_W; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, LOGICAL_H);
            ctx.stroke();
          }
          for (let gy = 40; gy < LOGICAL_H; gy += 40) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(LOGICAL_W, gy);
            ctx.stroke();
          }

          // Bricks
          for (const b of sim.bricks) {
            if (b.hp <= 0) continue;
            ctx.fillStyle = b.hp > 1 ? '#34D399' : '#16A34A';
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.w, b.h, 6);
            ctx.fill();
            if (b.hp > 1) {
              ctx.strokeStyle = '#DCFCE7';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }

          // Ball trail
          sim.trail.forEach((pt, idx) => {
            const alpha = ((idx + 1) / sim.trail.length) * 0.25;
            ctx.fillStyle = `rgba(74, 222, 128, ${alpha})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, BALL_R * (0.5 + idx * 0.05), 0, Math.PI * 2);
            ctx.fill();
          });

          // Ball
          ctx.fillStyle = '#86EFAC';
          ctx.beginPath();
          ctx.arc(sim.ballX, sim.ballY, BALL_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#DCFCE7';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Paddle
          const paddleY = LOGICAL_H - 28;
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.roundRect(sim.paddleX, paddleY, PADDLE_W, PADDLE_H, 7);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playTone, resetGame]);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || simRef.current.state !== 'PLAYING') return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    simRef.current.paddleX = Math.max(
      8,
      Math.min(LOGICAL_W - PADDLE_W - 8, relX - PADDLE_W / 2)
    );
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-5">
        {/* Header & HUD */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D0DCD4] dark:border-[#26382E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-[#143324] text-[#16A34A] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <CircleDot className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-display">Pelota Verde (Alt + T)</h1>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
                Mueve la barra con el ratón o las flechas ← → · Pulsa Espacio para pausar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToXO}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#17231C] m3-transition whitespace-nowrap"
            >
              <Grid3X3 className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
              <span>Ir a X / O (Alt + 1)</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="p-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] hover:bg-[#EBF1ED] dark:hover:bg-[#17231C] m3-transition"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={togglePause}
              disabled={gameState === 'GAME_OVER' || gameState === 'VICTORY'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#17231C] disabled:opacity-40 m3-transition whitespace-nowrap"
            >
              {gameState === 'PAUSED' ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Reanudar</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => resetGame(1, false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>
          </div>
        </div>

        {/* Score Strip */}
        <div className="grid grid-cols-4 gap-3">
          <HudMetric label="Puntuación" value={score} />
          <HudMetric label="Mejor marca" value={bestScore} />
          <HudMetric label="Nivel" value={level} />
          <HudMetric label="Vidas" value={lives} />
        </div>

        {/* Game Canvas Container */}
        <div className="relative rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] overflow-hidden shadow-lg">
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            onMouseMove={(e) => handlePointerMove(e.clientX)}
            onTouchMove={(e) => {
              if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
            }}
            className="w-full h-auto block cursor-crosshair touch-none"
          />

          {(gameState === 'PAUSED' || gameState === 'GAME_OVER' || gameState === 'VICTORY') && (
            <div className="absolute inset-0 bg-[#0B120E]/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-4">
              <h2 className="text-2xl font-bold font-display text-[#E6ECE8]">
                {gameState === 'PAUSED'
                  ? 'Juego en pausa'
                  : gameState === 'VICTORY'
                    ? '¡Completaste los 5 niveles!'
                    : 'Fin de la partida'}
              </h2>
              <p className="text-sm text-[#93A69B] font-mono tabular-nums">
                Puntuación final: {score} · Mejor: {bestScore}
              </p>
              <div className="flex items-center gap-3">
                {gameState === 'PAUSED' ? (
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-5 py-2.5 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-semibold"
                  >
                    Continuar jugando
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => resetGame(1, false)}
                    className="px-5 py-2.5 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-semibold"
                  >
                    Jugar de nuevo
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HudMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] px-4 py-2.5">
      <div className="text-[11px] text-[#4B5E53] dark:text-[#93A69B]">{label}</div>
      <div className="text-lg font-bold font-mono tabular-nums text-[#16A34A] dark:text-[#34D399]">
        {value}
      </div>
    </div>
  );
}
