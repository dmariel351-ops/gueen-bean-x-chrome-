import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  Play,
  Square,
  Radio,
  Trash2,
  Volume2,
} from 'lucide-react';

type SymbolCategory = 'all' | 'letters' | 'numbers' | 'punctuation';

const LETTER_ENTRIES: [string, string][] = [
  ['A', '.-'],
  ['B', '-...'],
  ['C', '-.-.'],
  ['D', '-..'],
  ['E', '.'],
  ['F', '..-.'],
  ['G', '--.'],
  ['H', '....'],
  ['I', '..'],
  ['J', '.---'],
  ['K', '-.-'],
  ['L', '.-..'],
  ['M', '--'],
  ['N', '-.'],
  ['Ñ', '--.--'],
  ['O', '---'],
  ['P', '.--.'],
  ['Q', '--.-'],
  ['R', '.-.'],
  ['S', '...'],
  ['T', '-'],
  ['U', '..-'],
  ['V', '...-'],
  ['W', '.--'],
  ['X', '-..-'],
  ['Y', '-.--'],
  ['Z', '--..'],
];

const NUMBER_ENTRIES: [string, string][] = [
  ['0', '-----'],
  ['1', '.----'],
  ['2', '..---'],
  ['3', '...--'],
  ['4', '....-'],
  ['5', '.....'],
  ['6', '-....'],
  ['7', '--...'],
  ['8', '---..'],
  ['9', '----.'],
];

const PUNCTUATION_ENTRIES: [string, string][] = [
  ['.', '.-.-.-'],
  [',', '--..--'],
  ['?', '..--..'],
  ['!', '-.-.--'],
  ['/', '-..-.'],
  ['(', '-.--.'],
  [')', '-.--.-'],
  ['&', '.-...'],
  [':', '---...'],
  [';', '-.-.-.'],
  ['=', '-...-'],
  ['+', '.-.-.'],
  ['-', '-....-'],
  ['_', '..--.-'],
  ['"', '.-..-.'],
  ['$', '...-..-'],
  ['@', '.--.-.'],
];

const ALL_ENTRIES: [string, string][] = [
  ...LETTER_ENTRIES,
  ...NUMBER_ENTRIES,
  ...PUNCTUATION_ENTRIES,
];

const CHAR_TO_MORSE: Record<string, string> = Object.fromEntries(ALL_ENTRIES);

const MORSE_TO_CHAR: Record<string, string> = Object.fromEntries(
  ALL_ENTRIES.map(([ch, code]) => [code, ch])
);

function normalizeSpanishText(input: string): string {
  // Preserve Ñ/ñ while stripping diacritics from vowels (ÁÉÍÓÚÜ)
  return input
    .replace(/ñ/g, '__ENIE__')
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ')
    .toUpperCase();
}

function encodeTextToMorse(text: string): string {
  const normalized = normalizeSpanishText(text).trim();
  if (!normalized) return '';
  return normalized
    .split(/\s+/)
    .map((word) =>
      word
        .split('')
        .map((ch) => CHAR_TO_MORSE[ch] ?? '')
        .filter(Boolean)
        .join(' ')
    )
    .filter(Boolean)
    .join(' / ');
}

function decodeMorseToText(morse: string): string {
  const cleaned = morse
    .replace(/[·•]/g, '.')
    .replace(/[—–]/g, '-')
    .trim();
  if (!cleaned) return '';

  return cleaned
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((symbol) => MORSE_TO_CHAR[symbol] ?? (symbol ? '?' : ''))
        .join('')
    )
    .join(' ');
}

export function MorseView() {
  const [direction, setDirection] = useState<'text-to-morse' | 'morse-to-text'>(
    'text-to-morse'
  );
  const [input, setInput] = useState('HOLA GREEN CHROME');
  const [wpm, setWpm] = useState(14);
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSignalLit, setIsSignalLit] = useState(false);
  const [activeCharIndex, setActiveCharIndex] = useState<number | null>(null);
  const [refCategory, setRefCategory] = useState<SymbolCategory>('all');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const playAbortRef = useRef(false);
  const keyOscRef = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null);
  const keyPressStartRef = useRef<number>(0);

  const output = useMemo(() => {
    return direction === 'text-to-morse'
      ? encodeTextToMorse(input)
      : decodeMorseToText(input);
  }, [direction, input]);

  const morseForPlayback = useMemo(() => {
    return direction === 'text-to-morse'
      ? output
      : input
          .replace(/[·•]/g, '.')
          .replace(/[—–]/g, '-')
          .trim();
  }, [direction, input, output]);

  const visibleReference = useMemo(() => {
    if (refCategory === 'letters') return LETTER_ENTRIES;
    if (refCategory === 'numbers') return NUMBER_ENTRIES;
    if (refCategory === 'punctuation') return PUNCTUATION_ENTRIES;
    return ALL_ENTRIES;
  }, [refCategory]);

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    playAbortRef.current = true;
    setIsPlaying(false);
    setIsSignalLit(false);
    setActiveCharIndex(null);
  }, []);

  useEffect(() => {
    return () => {
      playAbortRef.current = true;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const playTone = useCallback(
    async (durationMs: number) => {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.012);
      gain.gain.setValueAtTime(0.22, ctx.currentTime + Math.max(0.02, durationMs / 1000 - 0.015));
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);

      setIsSignalLit(true);
      await sleep(durationMs);
      setIsSignalLit(false);
    },
    [getAudioCtx]
  );

  const handlePlayMorse = async () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (!morseForPlayback) return;

    playAbortRef.current = false;
    setIsPlaying(true);

    const unit = Math.round(1200 / wpm);
    const chars = morseForPlayback.split('');

    for (let i = 0; i < chars.length; i++) {
      if (playAbortRef.current) break;
      const ch = chars[i];
      setActiveCharIndex(i);

      if (ch === '.') {
        await playTone(unit);
        await sleep(unit);
      } else if (ch === '-') {
        await playTone(unit * 3);
        await sleep(unit);
      } else if (ch === ' ') {
        await sleep(unit * 2);
      } else if (ch === '/') {
        await sleep(unit * 4);
      }
    }

    setIsPlaying(false);
    setIsSignalLit(false);
    setActiveCharIndex(null);
  };

  const handleSwapDirection = () => {
    stopPlayback();
    const nextDir = direction === 'text-to-morse' ? 'morse-to-text' : 'text-to-morse';
    setDirection(nextDir);
    if (output) {
      setInput(output);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some restricted previews
    }
  };

  const appendMorseToken = (token: string) => {
    stopPlayback();
    if (direction !== 'morse-to-text') {
      setDirection('morse-to-text');
      setInput(token === ' ' || token === ' / ' ? '' : token);
      return;
    }
    setInput((prev) => `${prev}${token}`);
  };

  const handleTelegraphDown = () => {
    const ctx = getAudioCtx();
    if (keyOscRef.current) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.01);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    keyOscRef.current = { osc, gain };
    keyPressStartRef.current = performance.now();
    setIsSignalLit(true);
  };

  const handleTelegraphUp = () => {
    if (!keyOscRef.current) return;
    const { osc, gain } = keyOscRef.current;
    const ctx = getAudioCtx();
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.015);
    osc.stop(ctx.currentTime + 0.02);
    keyOscRef.current = null;
    setIsSignalLit(false);

    const elapsed = performance.now() - keyPressStartRef.current;
    appendMorseToken(elapsed >= 190 ? '-' : '.');
  };

  const handlePlaySingleSymbol = async (ch: string, code: string) => {
    if (isPlaying) stopPlayback();
    if (direction === 'text-to-morse') {
      setInput((prev) => `${prev}${ch}`);
    } else {
      setInput((prev) => (prev ? `${prev} ${code}` : code));
    }
    const unit = Math.round(1200 / wpm);
    for (const sym of code) {
      await playTone(sym === '-' ? unit * 3 : unit);
      await sleep(unit);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-5xl mx-auto px-6 py-7 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#D0DCD4] dark:border-[#26382E]">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center m3-transition ${
                isSignalLit
                  ? 'bg-[#22C55E] text-[#052E16] scale-105 shadow-lg shadow-[#22C55E]/30'
                  : 'bg-[#DCFCE7] dark:bg-[#143324] text-[#16A34A] dark:text-[#34D399]'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display tracking-tight">
                Traductor Completo de Código Morse
              </h1>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B] mt-0.5">
                Atajo rápido 1 + 0 · Letras (A–Z, Ñ), números, signos completos, audio y tecla telegráfica
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setDirection('text-to-morse');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold m3-transition whitespace-nowrap ${
                  direction === 'text-to-morse'
                    ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                    : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                }`}
              >
                Texto → Morse
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setDirection('morse-to-text');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold m3-transition whitespace-nowrap ${
                  direction === 'morse-to-text'
                    ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                    : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                }`}
              >
                Morse → Texto
              </button>
            </div>

            <button
              type="button"
              onClick={handleSwapDirection}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium m3-transition whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
              <span>Intercambiar</span>
            </button>
          </div>
        </div>

        {/* Main Translator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Input Pane */}
          <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="morse-input"
                  className="text-xs font-semibold text-[#4B5E53] dark:text-[#93A69B]"
                >
                  {direction === 'text-to-morse'
                    ? 'Escribe tu mensaje normal (admite Ñ, acentos, números y signos)'
                    : 'Escribe o pulsa código Morse (. y -, / entre palabras)'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    setInput('');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              </div>

              <textarea
                id="morse-input"
                value={input}
                onChange={(e) => {
                  stopPlayback();
                  setInput(e.target.value);
                }}
                rows={5}
                placeholder={
                  direction === 'text-to-morse'
                    ? 'Ejemplo: HOLA MUNDO, ¿CÓMO ESTÁS?'
                    : 'Ejemplo: .... --- .-.. .- / -- ..- -. -.. ---'
                }
                className="w-full flex-1 min-h-[140px] rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] p-3.5 text-sm font-mono outline-none focus:border-[#16A34A] dark:focus:border-[#34D399] resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D0DCD4] dark:border-[#26382E]">
              <span className="text-xs text-[#4B5E53] dark:text-[#93A69B]">Ejemplos:</span>
              {['SOS', 'HOLA MUNDO!', 'ESPAÑA 2026', 'GREEN CHROME'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    setDirection('text-to-morse');
                    setInput(sample);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#EBF1ED] dark:bg-[#17231C] hover:bg-[#DCFCE7] dark:hover:bg-[#143324] text-xs font-medium m3-transition"
                >
                  {sample}
                </button>
              ))}
            </div>
          </section>

          {/* Output & Audio Playback Pane */}
          <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4B5E53] dark:text-[#93A69B]">
                  {direction === 'text-to-morse' ? 'Resultado en Morse' : 'Texto traducido'}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!output}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] disabled:opacity-40 m3-transition"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 min-h-[140px] rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] p-3.5 font-mono text-base leading-relaxed break-words overflow-y-auto">
                {!output ? (
                  <span className="text-xs text-[#4B5E53]/70 dark:text-[#93A69B]/70">
                    La traducción aparecerá aquí automáticamente...
                  </span>
                ) : direction === 'text-to-morse' ? (
                  <span>
                    {output.split('').map((ch, idx) => (
                      <span
                        key={idx}
                        className={
                          activeCharIndex === idx
                            ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] rounded px-0.5 font-bold'
                            : ''
                        }
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="tracking-wide">{output}</span>
                )}
              </div>
            </div>

            {/* Playback & Speed Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D0DCD4] dark:border-[#26382E]">
              <button
                type="button"
                onClick={handlePlayMorse}
                disabled={!morseForPlayback}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs font-semibold hover:opacity-95 disabled:opacity-40 m3-transition"
              >
                {isPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Detener audio</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Escuchar en Morse</span>
                  </>
                )}
              </button>

              <label className="flex items-center gap-2.5 text-xs text-[#4B5E53] dark:text-[#93A69B]">
                <Volume2 className="w-4 h-4 text-[#16A34A] dark:text-[#34D399]" />
                <span className="whitespace-nowrap">Velocidad: {wpm} PPM</span>
                <input
                  type="range"
                  min={8}
                  max={25}
                  value={wpm}
                  onChange={(e) => setWpm(Number(e.target.value))}
                  className="w-24 accent-[#16A34A] dark:accent-[#22C55E]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Interactive Telegraph Key */}
        <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className={`w-4 h-4 rounded-full shrink-0 m3-transition ${
                isSignalLit
                  ? 'bg-[#22C55E] shadow-[0_0_16px_#22C55E]'
                  : 'bg-[#D0DCD4] dark:bg-[#26382E]'
              }`}
            />
            <div>
              <h2 className="text-sm font-semibold font-display">
                Tecla telegráfica interactiva
              </h2>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B] mt-0.5">
                Mantén presionado (o usa Espacio enfocado) corto para punto (·) o largo para raya (—).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onPointerDown={handleTelegraphDown}
              onPointerUp={handleTelegraphUp}
              onPointerLeave={() => {
                if (keyOscRef.current) handleTelegraphUp();
              }}
              onKeyDown={(e) => {
                if (e.code === 'Space' && !e.repeat) {
                  e.preventDefault();
                  handleTelegraphDown();
                }
              }}
              onKeyUp={(e) => {
                if (e.code === 'Space') {
                  e.preventDefault();
                  handleTelegraphUp();
                }
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold border m3-transition select-none ${
                isSignalLit
                  ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] border-transparent scale-[0.98]'
                  : 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] border-[#16A34A]/30 dark:border-[#34D399]/30'
              }`}
            >
              Mantener para transmitir
            </button>
            <button
              type="button"
              onClick={() => appendMorseToken('.')}
              className="px-3.5 py-2.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-mono font-bold"
            >
              Punto (·)
            </button>
            <button
              type="button"
              onClick={() => appendMorseToken('-')}
              className="px-3.5 py-2.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-mono font-bold"
            >
              Raya (—)
            </button>
            <button
              type="button"
              onClick={() => appendMorseToken(' ')}
              className="px-3.5 py-2.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium"
            >
              Espacio letra
            </button>
            <button
              type="button"
              onClick={() => appendMorseToken(' / ')}
              className="px-3.5 py-2.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-xs font-medium"
            >
              Nueva palabra (/)
            </button>
          </div>
        </section>

        {/* Complete Reference Alphabet Table */}
        <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold font-display">
                Diccionario Morse completo ({ALL_ENTRIES.length} caracteres)
              </h2>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
                Haz clic en cualquier carácter para insertarlo y escuchar su señal sonora
              </p>
            </div>

            <div className="flex items-center p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
              {(
                [
                  { id: 'all', label: 'Todo' },
                  { id: 'letters', label: 'Letras' },
                  { id: 'numbers', label: 'Números' },
                  { id: 'punctuation', label: 'Símbolos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRefCategory(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium m3-transition ${
                    refCategory === tab.id
                      ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] font-semibold shadow-sm'
                      : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-2">
            {visibleReference.map(([char, code]) => (
              <button
                key={char}
                type="button"
                onClick={() => void handlePlaySingleSymbol(char, code)}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#0B120E] hover:border-[#16A34A] dark:hover:border-[#34D399] hover:bg-[#DCFCE7]/50 dark:hover:bg-[#143324]/70 m3-transition"
              >
                <span className="text-sm font-bold font-display">{char}</span>
                <span className="text-xs font-mono text-[#16A34A] dark:text-[#34D399] mt-0.5">
                  {code}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
