import { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Moon,
  EyeOff,
  Lock,
  Globe,
  BookOpen,
  Code2,
  Map,
  Newspaper,
  Archive,
  Puzzle,
  Download,
  ArrowUpRight,
  CircleDot,
  Grid3X3,
  Triangle,
  HeartHandshake,
  Radio,
  Pi,
  Gamepad2,
  Palette,
  Circle,
} from 'lucide-react';
import type { SessionStats, ShieldSettings } from '../types/browser';

interface NewTabViewProps {
  stats: SessionStats;
  settings: ShieldSettings;
  onNavigate: (input: string) => void;
  onOpenExtensionStudio: () => void;
  onOpenSettings: () => void;
  onOpenGame: (
    game: 'ball' | 'ball-clone' | 'xo' | 'fractals' | 'journal' | 'morse' | 'pi' | 'roblox'
  ) => void;
}

const QUICK_SITES = [
  {
    name: 'Wikipedia (ES)',
    url: 'https://es.wikipedia.org',
    domain: 'es.wikipedia.org',
    icon: BookOpen,
  },
  {
    name: 'Hacker News',
    url: 'https://news.ycombinator.com',
    domain: 'news.ycombinator.com',
    icon: Globe,
  },
  {
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/es/',
    domain: 'developer.mozilla.org',
    icon: Code2,
  },
  {
    name: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org',
    domain: 'openstreetmap.org',
    icon: Map,
  },
  {
    name: 'BBC Mundo',
    url: 'https://www.bbc.com/mundo',
    domain: 'bbc.com/mundo',
    icon: Newspaper,
  },
  {
    name: 'Internet Archive',
    url: 'https://archive.org',
    domain: 'archive.org',
    icon: Archive,
  },
  {
    name: 'DuckDuckGo',
    url: 'https://html.duckduckgo.com/html/',
    domain: 'duckduckgo.com',
    icon: Search,
  },
  {
    name: 'Extensión Escritorio',
    url: 'gc://extension',
    domain: 'Manifest V3 .zip',
    icon: Puzzle,
  },
];

export function NewTabView({
  stats,
  settings,
  onNavigate,
  onOpenExtensionStudio,
  onOpenSettings,
  onOpenGame,
}: NewTabViewProps) {
  const [query, setQuery] = useState('');
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [emblemFailed, setEmblemFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onNavigate(trimmed);
  };

  return (
    <div className="relative h-full w-full overflow-y-auto bg-gc-bg text-gc-text">
      {/* Subtle atmospheric Material header backdrop */}
      <div className="relative w-full border-b border-gc-border overflow-hidden">
        {!backdropFailed ? (
          <img
            src="/src/assets/images/incognito_dark_backdrop_1796209205100.jpg"
            alt="Fondo oscuro arquitectónico de Green Chrome"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-15 dark:opacity-50 pointer-events-none select-none"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gc-tonal/40 via-gc-bg to-gc-surface" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-gc-bg/65 via-gc-bg/80 to-gc-bg" />

        <div className="relative max-w-4xl mx-auto px-6 py-12 md:py-16 flex flex-col items-center text-center">
          <div className="flex items-center gap-3.5 mb-5">
            {!emblemFailed ? (
              <img
                src="/src/assets/images/green_chrome_icon_1796209740154.jpg"
                alt="Green Chrome"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="w-14 h-14 rounded-full object-cover border border-gc-border shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gc-tonal border border-gc-border flex items-center justify-center text-gc-accent">
                <ShieldCheck className="w-7 h-7" />
              </div>
            )}
            <div className="text-left">
              <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight">
                Green Chrome
              </h1>
              <p className="text-xs md:text-sm text-gc-muted">
                Sesión Incógnito Automática · Sin historial en disco
              </p>
            </div>
          </div>

          <p
            style={{ textWrap: 'balance' }}
            className="max-w-xl text-sm md:text-base text-gc-muted mb-7"
          >
            Navega en cualquier sitio web con bloqueador de anuncios integrado, modo oscuro
            forzado y protección anti-rastreo desde el primer segundo.
          </p>

          {/* Material Search Bar */}
          <form onSubmit={handleSubmit} className="w-full max-w-2xl">
            <div className="flex items-center gap-3 px-4 py-3 rounded-full bg-gc-surface border border-gc-border focus-within:border-gc-accent focus-within:ring-2 focus-within:ring-gc-accent/20 shadow-sm m3-transition">
              <Search className="w-5 h-5 text-gc-muted shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar en DuckDuckGo privado o escribir una URL (ej. wikipedia.org)"
                aria-label="Buscar o escribir dirección web"
                className="flex-1 bg-transparent text-sm md:text-base outline-none placeholder:text-gc-muted/70"
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-gc-accent-solid text-gc-accent-on-solid text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap shrink-0"
              >
                Ir
              </button>
            </div>
          </form>

          {/* Unboxed status metadata line */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-gc-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gc-accent" />
              <span>Bloqueador {settings.adBlock ? 'activo' : 'en pausa'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-gc-accent" />
              <span>Modo oscuro {settings.forcedDarkMode ? 'forzado' : 'desactivado'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-gc-accent" />
              <span>Anti-huella {settings.antiFingerprint ? 'activo' : 'desactivado'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-gc-accent" />
              <span>HTTPS automático</span>
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 text-gc-accent hover:underline font-medium"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Cambiar color del navegador</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Session Stats Strip (Single-elevation surface, tabular-nums) */}
        <section aria-label="Resumen de privacidad en sesión">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile
              value={stats.totalAdsBlocked}
              label="Anuncios bloqueados"
              detail="En esta sesión"
            />
            <StatTile
              value={stats.totalTrackersBlocked}
              label="Rastreadores detenidos"
              detail="Scripts y píxeles"
            />
            <StatTile
              value={stats.totalParamsStripped}
              label="Parámetros UTM limpiados"
              detail="Enlaces sanitizados"
            />
            <StatTile
              value={stats.pagesVisited}
              label="Páginas en incógnito"
              detail="0 bytes en disco"
            />
          </div>
        </section>

        {/* Quick Sites Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold font-display text-gc-text">
              Acceso rápido protegido
            </h2>
            <span className="text-xs text-gc-muted">
              Cada enlace se abre con limpieza de rastreadores
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_SITES.map((site) => {
              const Icon = site.icon;
              return (
                <button
                  key={site.name}
                  type="button"
                  onClick={() => {
                    if (site.url === 'gc://extension') {
                      onOpenExtensionStudio();
                    } else {
                      onNavigate(site.url);
                    }
                  }}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{site.name}</div>
                      <div className="text-xs text-gc-muted truncate">
                        {site.domain}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-gc-muted opacity-0 group-hover:opacity-100 shrink-0 m3-transition" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Mini-games for boredom (Alt + T / Alt + 1) */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold font-display text-gc-text">
              Juegos y herramientas rápidas
            </h2>
            <span className="text-xs text-gc-muted">
              También puedes escribir 67 o buscar xeno en la barra superior
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onOpenGame('ball')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <CircleDot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Pelota Verde</div>
                  <div className="text-xs text-gc-muted truncate">
                    Arcade de pelota y bloques
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                Alt+T
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('xo')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Grid3X3 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Juego X / O</div>
                  <div className="text-xs text-gc-muted truncate">
                    Bot o 2 jugadores
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                Alt+1
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('fractals')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Triangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Fractales</div>
                  <div className="text-xs text-gc-muted truncate">
                    Triángulos infinitos y más
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                Z+X
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('journal')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Desahogo</div>
                  <div className="text-xs text-gc-muted truncate">
                    Texto libre y fondos propios
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                Z
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('morse')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Código Morse</div>
                  <div className="text-xs text-gc-muted truncate">
                    Traductor, audio y telégrafo
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                1+0
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('pi')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Pi className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Explorador de Pi</div>
                  <div className="text-xs text-gc-muted truncate">
                    Números, colores y píxeles
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                Alt+&lt;
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('roblox')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition sm:col-span-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Modo Robloxiano</div>
                  <div className="text-xs text-gc-muted truncate">
                    Datos curiosos, trucos pro, códigos de DOORS / Barco / MM2 y botón secreto
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                M
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGame('ball-clone')}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-left m3-transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
                  <Circle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Pelota Multiplicadora</div>
                  <div className="text-xs text-gc-muted truncate">
                    Aplasta y duplica sin límites hasta el infinito (∞)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-gc-accent shrink-0">
                C
              </span>
            </button>
          </div>
        </section>

        {/* Desktop Browser Extension Integration Banner */}
        <section className="rounded-2xl border border-gc-border bg-gc-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-base font-semibold font-display">
              Úsalo también como extensión en tu navegador de escritorio
            </h2>
            <p className="text-sm text-gc-muted">
              Descarga el paquete Manifest V3 listo para Chrome, Edge, Brave, Opera o Vivaldi con
              bloqueo de red, modo oscuro forzado e inicio automático en incógnito.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenExtensionStudio}
              className="px-4 py-2.5 rounded-xl border border-gc-border bg-gc-bg text-xs font-semibold hover:bg-gc-surface-2 m3-transition whitespace-nowrap"
            >
              Ver código e instrucciones
            </button>
            <a
              href="/api/extension/download"
              download="green-chrome-extension.zip"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar Extensión (.zip)</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatTile({
  value,
  label,
  detail,
}: {
  value: number;
  label: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-gc-border bg-gc-surface p-4">
      <div className="text-2xl font-bold font-mono tabular-nums text-gc-accent">
        {value}
      </div>
      <div className="text-xs font-medium mt-1">{label}</div>
      <div className="text-[11px] text-gc-muted mt-0.5">{detail}</div>
    </div>
  );
}
