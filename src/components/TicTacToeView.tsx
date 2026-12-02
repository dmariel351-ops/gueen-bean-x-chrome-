import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
  RotateCcw,
  Volume2,
  VolumeX,
  Bot,
  Users,
  CircleDot,
} from 'lucide-react';

type Cell = 'X' | 'O' | null;
type PlayMode = 'bot' | 'pvp';
type Difficulty = 'easy' | 'smart';

interface TicTacToeViewProps {
  onSwitchToBall: () => void;
}

const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function evaluateBoard(board: Cell[]): {
  winner: 'X' | 'O' | 'draw' | null;
  line: number[] | null;
} {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function minimax(board: Cell[], isBotTurn: boolean, depth: number): number {
  const { winner } = evaluateBoard(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'draw') return 0;

  let best = isBotTurn ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = isBotTurn ? 'O' : 'X';
      const score = minimax(board, !isBotTurn, depth + 1);
      board[i] = null;
      best = isBotTurn ? Math.max(best, score) : Math.min(best, score);
    }
  }
  return best;
}

function chooseBotMove(board: Cell[], difficulty: Difficulty): number {
  const empty = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (empty.length === 0) return -1;

  if (difficulty === 'easy') {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    const score = minimax(copy, false, 0);
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

export function TicTacToeView({ onSwitchToBall }: TicTacToeViewProps) {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [difficulty, setDifficulty] = useState<Difficulty>('smart');
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const [botThinking, setBotThinking] = useState(false);
  const [muted, setMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const botTimerRef = useRef<number | null>(null);

  const { winner, line: winningLine } = evaluateBoard(board);

  const playSound = useCallback(
    (freq: number, dur = 0.07) => {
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
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch {
        // ignore audio error
      }
    },
    [muted]
  );

  const resetRound = useCallback(() => {
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    setBoard(Array(9).fill(null));
    setTurn('X');
    setBotThinking(false);
  }, []);

  const resetAll = () => {
    resetRound();
    setScores({ X: 0, O: 0, draws: 0 });
  };

  useEffect(() => {
    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, []);

  // Bot move effect
  useEffect(() => {
    if (mode !== 'bot' || turn !== 'O' || winner) return;
    setBotThinking(true);
    botTimerRef.current = window.setTimeout(() => {
      const move = chooseBotMove(board, difficulty);
      if (move !== -1) {
        const next = [...board];
        next[move] = 'O';
        const outcome = evaluateBoard(next);
        setBoard(next);
        setTurn('X');
        if (outcome.winner === 'O') {
          playSound(300, 0.14);
          setScores((s) => ({ ...s, O: s.O + 1 }));
        } else if (outcome.winner === 'draw') {
          playSound(420, 0.1);
          setScores((s) => ({ ...s, draws: s.draws + 1 }));
        } else {
          playSound(460, 0.05);
        }
      }
      setBotThinking(false);
    }, 350);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [board, difficulty, mode, playSound, turn, winner]);

  const handleCellClick = (index: number) => {
    if (board[index] !== null || winner || botThinking) return;
    if (mode === 'bot' && turn === 'O') return;

    const next = [...board];
    next[index] = turn;
    const outcome = evaluateBoard(next);

    setBoard(next);
    if (outcome.winner === 'X') {
      playSound(720, 0.14);
      setScores((s) => ({ ...s, X: s.X + 1 }));
    } else if (outcome.winner === 'O') {
      playSound(640, 0.14);
      setScores((s) => ({ ...s, O: s.O + 1 }));
    } else if (outcome.winner === 'draw') {
      playSound(420, 0.1);
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
    } else {
      playSound(turn === 'X' ? 560 : 460, 0.05);
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  const statusText = winner
    ? winner === 'draw'
      ? '¡Empate! Ninguno cedió'
      : winner === 'X'
        ? '¡Ganó X!'
        : mode === 'bot'
          ? 'Ganó el Bot (O)'
          : '¡Ganó O!'
    : botThinking
      ? 'Bot pensando jugada...'
      : `Turno de ${turn}`;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D0DCD4] dark:border-[#26382E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-[#143324] text-[#16A34A] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-display">Juego X / O (Alt + 1)</h1>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
                Tres en raya clásico contra el Bot o en modo 2 jugadores
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToBall}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#17231C] m3-transition whitespace-nowrap"
            >
              <CircleDot className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
              <span>Ir a Pelota (Alt + T)</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="p-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] hover:bg-[#EBF1ED] dark:hover:bg-[#17231C] m3-transition"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mode & Difficulty Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
            <button
              type="button"
              onClick={() => {
                setMode('bot');
                resetRound();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium m3-transition whitespace-nowrap ${
                mode === 'bot'
                  ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-xs'
                  : 'text-[#4B5E53] dark:text-[#93A69B]'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Contra Bot</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('pvp');
                resetRound();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium m3-transition whitespace-nowrap ${
                mode === 'pvp'
                  ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-xs'
                  : 'text-[#4B5E53] dark:text-[#93A69B]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>2 Jugadores</span>
            </button>
          </div>

          {mode === 'bot' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
              <button
                type="button"
                onClick={() => {
                  setDifficulty('easy');
                  resetRound();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium m3-transition whitespace-nowrap ${
                  difficulty === 'easy'
                    ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#0F1A14] dark:text-[#E6ECE8] shadow-xs'
                    : 'text-[#4B5E53] dark:text-[#93A69B]'
                }`}
              >
                Bot relajado
              </button>
              <button
                type="button"
                onClick={() => {
                  setDifficulty('smart');
                  resetRound();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium m3-transition whitespace-nowrap ${
                  difficulty === 'smart'
                    ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#0F1A14] dark:text-[#E6ECE8] shadow-xs'
                    : 'text-[#4B5E53] dark:text-[#93A69B]'
                }`}
              >
                Bot estratega
              </button>
            </div>
          )}
        </div>

        {/* Scoreboard */}
        <div className="grid grid-cols-3 gap-3">
          <ScoreCard label="Jugador X" value={scores.X} active={!winner && turn === 'X'} />
          <ScoreCard label="Empates" value={scores.draws} active={false} />
          <ScoreCard
            label={mode === 'bot' ? 'Bot (O)' : 'Jugador O'}
            value={scores.O}
            active={!winner && turn === 'O'}
          />
        </div>

        {/* Turn / Outcome Banner + 3x3 Board */}
        <div className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-6 flex flex-col items-center space-y-5">
          <div className="text-sm font-semibold font-display text-[#16A34A] dark:text-[#34D399]">
            {statusText}
          </div>

          <div
            role="grid"
            aria-label="Tablero de X y O"
            className="grid grid-cols-3 gap-3 w-full max-w-[330px]"
          >
            {board.map((cell, idx) => {
              const isWinCell = winningLine?.includes(idx) ?? false;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellClick(idx)}
                  disabled={cell !== null || Boolean(winner) || botThinking}
                  aria-label={`Casilla ${idx + 1}${cell ? `: ${cell}` : ''}`}
                  className={`aspect-square rounded-2xl border text-4xl font-bold font-display flex items-center justify-center m3-transition select-none ${
                    isWinCell
                      ? 'bg-[#DCFCE7] dark:bg-[#143324] border-[#16A34A] dark:border-[#34D399] scale-[1.03]'
                      : 'bg-[#F4F7F5] dark:bg-[#17231C] border-[#D0DCD4] dark:border-[#26382E] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]'
                  } ${
                    cell === 'X'
                      ? 'text-[#16A34A] dark:text-[#4ADE80]'
                      : 'text-[#0284C7] dark:text-[#38BDF8]'
                  }`}
                >
                  {cell}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={resetRound}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs font-semibold hover:opacity-95 m3-transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{winner ? 'Jugar otra ronda' : 'Reiniciar tablero'}</span>
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="px-4 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] text-xs font-medium text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] m3-transition"
            >
              Reiniciar marcador
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreCard({
  label,
  value,
  active,
}: {
  label: string;
  value: number;
  active: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 m3-transition ${
        active
          ? 'border-[#16A34A] dark:border-[#34D399] bg-[#DCFCE7]/50 dark:bg-[#143324]/60'
          : 'border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15]'
      }`}
    >
      <div className="text-[11px] text-[#4B5E53] dark:text-[#93A69B]">{label}</div>
      <div className="text-xl font-bold font-mono tabular-nums mt-0.5">{value}</div>
    </div>
  );
}
