import { Download, EyeOff, Moon, Shield, Trash2, ExternalLink } from 'lucide-react';
import type { ShieldSettings, SessionStats } from '../types/browser';

interface ExtensionPopupPopoverProps {
  settings: ShieldSettings;
  stats: SessionStats;
  onToggleSetting: (key: keyof ShieldSettings) => void;
  onShredSession: () => void;
  onOpenExtensionStudio: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export function ExtensionPopupPopover({
  settings,
  stats,
  onToggleSetting,
  onShredSession,
  onOpenExtensionStudio,
  onClose,
  embedded = false,
}: ExtensionPopupPopoverProps) {
  const totalBlocked = stats.totalAdsBlocked + stats.totalTrackersBlocked;

  return (
    <div
      className={`${
        embedded
          ? 'w-full max-w-[360px]'
          : 'absolute right-0 top-full mt-2 w-[360px] max-w-[calc(100vw-2rem)] z-50 shadow-2xl'
      } rounded-2xl border border-gc-border bg-gc-surface text-gc-text p-4`}
    >
      {/* Header matching the packaged Chrome/Edge extension popup */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-gc-border">
        <div className="flex items-center gap-2.5">
          <img
            src="/src/assets/images/green_chrome_icon_1796209740154.jpg"
            alt="Ícono de Green Chrome"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-gc-border"
          />
          <div>
            <div className="text-sm font-semibold font-display leading-tight">
              Green Chrome
            </div>
            <div className="text-[11px] text-gc-muted">
              Extensión de Escritorio MV3
            </div>
          </div>
        </div>
        <span className="text-xs font-mono tabular-nums text-gc-accent font-medium">
          {totalBlocked} bloqueados
        </span>
      </div>

      {/* Controls */}
      <div className="py-2 divide-y divide-gc-border">
        <PopupSwitch
          icon={<Shield className="w-4 h-4" />}
          title="Bloqueador de anuncios"
          subtitle="Filtra banners, scripts y rastreadores"
          active={settings.adBlock}
          onClick={() => onToggleSetting('adBlock')}
        />
        <PopupSwitch
          icon={<Moon className="w-4 h-4" />}
          title="Modo oscuro forzado"
          subtitle="Adapta sitios claros a paleta oscura"
          active={settings.forcedDarkMode}
          onClick={() => onToggleSetting('forcedDarkMode')}
        />
        <PopupSwitch
          icon={<EyeOff className="w-4 h-4" />}
          title="Inicio auto-incógnito"
          subtitle="Abre sesiones nuevas en incógnito"
          active={settings.autoIncognito}
          onClick={() => onToggleSetting('autoIncognito')}
        />
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-gc-border space-y-2">
        <a
          href="/api/extension/download"
          download="green-chrome-extension.zip"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Descargar Extensión (.zip)</span>
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onShredSession();
              onClose?.();
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gc-bg border border-gc-border text-xs font-medium hover:bg-gc-surface-3 m3-transition whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Limpiar rastros</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenExtensionStudio();
              onClose?.();
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gc-bg border border-gc-border text-xs font-medium hover:bg-gc-surface-3 m3-transition whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>Ver archivos</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function PopupSwitch({
  icon,
  title,
  subtitle,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-3 py-2.5 text-left hover:opacity-90 m3-transition"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-gc-accent shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-xs font-medium truncate">{title}</div>
          <div className="text-[11px] text-gc-muted truncate">{subtitle}</div>
        </div>
      </div>
      <span
        className={`w-9 h-5 rounded-full p-0.5 flex items-center shrink-0 m3-transition ${
          active
            ? 'bg-gc-accent-solid justify-end'
            : 'bg-gc-border justify-start'
        }`}
      >
        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
