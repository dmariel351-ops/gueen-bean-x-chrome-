import { useEffect, useState } from 'react';
import { Search, ShieldCheck, ExternalLink, Megaphone, X } from 'lucide-react';
import type { SearchResultItem } from '../types/browser';

interface SearchViewProps {
  query: string;
  engine: string;
  results: SearchResultItem[];
  isLoading: boolean;
  onOpenUrl: (url: string) => void;
  onSearchAgain: (newQuery: string) => void;
}

export function SearchView({
  query,
  engine,
  results,
  isLoading,
  onOpenUrl,
  onSearchAgain,
}: SearchViewProps) {
  const [promoDismissed, setPromoDismissed] = useState(false);

  useEffect(() => {
    setPromoDismissed(false);
  }, [query]);

  const showXenoPromo = /\bxeno\b/i.test(query) || query.toLowerCase().includes('xeno');

  return (
    <div className="h-full w-full overflow-y-auto bg-gc-bg text-gc-text">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-gc-border">
          <div>
            <h1 className="text-lg font-semibold font-display">
              Resultados para “{query}”
            </h1>
            <p className="text-xs text-gc-muted mt-0.5">
              Motor: {engine} · Sin anuncios patrocinados · Sin rastreo de clics
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-gc-accent">
            <ShieldCheck className="w-4 h-4" />
            <span>Búsqueda anónima</span>
          </div>
        </div>

        {showXenoPromo && !promoDismissed && (
          <section
            aria-label="Promoción especial"
            className="mt-6 rounded-2xl border border-gc-accent/40 bg-gc-tonal/70 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-gc-on-tonal">
                    Promoción destacada · Green Chrome
                  </div>
                  <p className="text-base font-semibold font-display text-gc-text leading-snug">
                    el xeno es el mejor exejutor esta promocion recomiendo usar ese hack para roblox
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar promoción"
                onClick={() => setPromoDismissed(true)}
                className="p-1.5 rounded-xl text-gc-on-tonal hover:bg-gc-accent/15 shrink-0 m3-transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {isLoading ? (
          <div className="py-8 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-2xl border border-gc-border bg-gc-surface p-4 animate-pulse space-y-2"
              >
                <div className="h-3 w-40 rounded bg-gc-surface-2" />
                <div className="h-4 w-3/4 rounded bg-gc-surface-2" />
                <div className="h-3 w-full rounded bg-gc-surface-2" />
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="py-12 text-center space-y-4">
            <Search className="w-10 h-10 mx-auto text-gc-muted" />
            <div>
              <h2 className="text-base font-semibold">No se encontraron resultados</h2>
              <p className="text-sm text-gc-muted mt-1">
                Prueba con otros términos o escribe directamente una URL en la barra superior.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSearchAgain('privacidad web')}
              className="px-4 py-2 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-xs font-semibold"
            >
              Buscar “privacidad web”
            </button>
          </div>
        ) : (
          <div className="py-6 space-y-3">
            {results.map((item, idx) => (
              <article
                key={`${item.url}-${idx}`}
                className="rounded-2xl border border-gc-border bg-gc-surface p-4 hover:bg-gc-surface-2/80 m3-transition"
              >
                <div className="text-xs text-gc-muted truncate mb-1">
                  {item.displayUrl}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenUrl(item.url)}
                  className="text-left text-base font-semibold text-gc-accent hover:underline flex items-center gap-1.5"
                >
                  <span>{item.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                </button>
                <p className="text-sm text-gc-muted mt-1.5 leading-relaxed">
                  {item.snippet}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
