import { ShieldCheck, Lock, Moon, EyeOff, Eraser, Check, Ban } from 'lucide-react';
import type { BrowserTab, ShieldSettings } from '../types/browser';

interface PrivacyShieldPopoverProps {
  tab: BrowserTab;
  settings: ShieldSettings;
  onToggleSetting: (key: keyof ShieldSettings) => void;
  onClose: () => void;
}

export function PrivacyShieldPopover({
  tab,
  settings,
  onToggleSetting,
  onClose,
}: PrivacyShieldPopoverProps) {
  const totalPageBlocked = tab.blockedAds + tab.blockedTrackers;

  return (
    <div
      role="dialog"
      aria-label="Escudo de privacidad y seguridad"
      className="absolute left-0 top-full mt-2 w-[360px] max-w-[calc(100vw-2rem)] z-50 rounded-2xl border border-gc-border bg-gc-surface text-gc-text shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-gc-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold font-display leading-tight">
              Escudo Green Chrome
            </h3>
            <p className="text-xs text-gc-muted mt-0.5 truncate max-w-[220px]">
              {tab.mode === 'web' ? tab.displayUrl : 'Sesión Incógnito Protegida'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-gc-muted hover:text-gc-text px-2 py-1 rounded-lg hover:bg-gc-surface-3 m3-transition whitespace-nowrap shrink-0"
        >
          Cerrar
        </button>
      </div>

      {/* Real counters */}
      <div className="grid grid-cols-3 gap-2 py-3 border-b border-gc-border text-center">
        <div className="rounded-xl bg-gc-bg p-2">
          <div className="text-base font-semibold font-mono tabular-nums text-gc-accent">
            {tab.blockedAds}
          </div>
          <div className="text-[11px] text-gc-muted">Anuncios</div>
        </div>
        <div className="rounded-xl bg-gc-bg p-2">
          <div className="text-base font-semibold font-mono tabular-nums text-gc-accent">
            {tab.blockedTrackers}
          </div>
          <div className="text-[11px] text-gc-muted">Rastreadores</div>
        </div>
        <div className="rounded-xl bg-gc-bg p-2">
          <div className="text-base font-semibold font-mono tabular-nums text-gc-accent">
            {tab.strippedParams.length}
          </div>
          <div className="text-[11px] text-gc-muted">UTM limpios</div>
        </div>
      </div>

      {/* Protection Toggles */}
      <div className="py-2 space-y-1">
        <ShieldToggleRow
          icon={<Ban className="w-4 h-4" />}
          label="Bloqueador de anuncios"
          description="Filtra scripts de publicidad y píxeles"
          checked={settings.adBlock}
          onToggle={() => onToggleSetting('adBlock')}
        />
        <ShieldToggleRow
          icon={<Moon className="w-4 h-4" />}
          label="Modo oscuro forzado"
          description="Tema oscuro Material en toda la web"
          checked={settings.forcedDarkMode}
          onToggle={() => onToggleSetting('forcedDarkMode')}
        />
        <ShieldToggleRow
          icon={<EyeOff className="w-4 h-4" />}
          label="Protección anti-huella"
          description="Bloquea beacons y oculta hardware real"
          checked={settings.antiFingerprint}
          onToggle={() => onToggleSetting('antiFingerprint')}
        />
        <ShieldToggleRow
          icon={<Lock className="w-4 h-4" />}
          label="Actualizar siempre a HTTPS"
          description="Cifra conexiones HTTP automáticamente"
          checked={settings.httpsUpgrade}
          onToggle={() => onToggleSetting('httpsUpgrade')}
        />
      </div>

      {/* Blocked elements log */}
      {totalPageBlocked > 0 || tab.strippedParams.length > 0 ? (
        <div className="mt-2 pt-2 border-t border-gc-border">
          <div className="flex items-center justify-between text-xs font-medium text-gc-muted mb-1.5">
            <span>Elementos neutralizados en esta página</span>
            <span className="font-mono tabular-nums">{totalPageBlocked}</span>
          </div>
          <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
            {tab.strippedParams.map((param) => (
              <div
                key={`param-${param}`}
                className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-gc-bg"
              >
                <span className="font-mono truncate">?{param}</span>
                <span className="text-[11px] text-gc-accent shrink-0">
                  Eliminado
                </span>
              </div>
            ))}
            {tab.blockedItems.map((item, idx) => (
              <div
                key={`${item.domain}-${idx}`}
                className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-gc-bg"
              >
                <span className="font-mono truncate max-w-[200px]">{item.domain}</span>
                <span className="text-[11px] text-gc-muted shrink-0">
                  {item.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-2 pt-2 border-t border-gc-border flex items-center gap-2 text-xs text-gc-muted">
          <Check className="w-3.5 h-3.5 text-gc-accent shrink-0" />
          <span>Sin rastreadores activos ni cookies persistentes en disco.</span>
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-gc-border flex items-center gap-2 text-[11px] text-gc-muted">
        <Eraser className="w-3.5 h-3.5 shrink-0" />
        <span>Las cookies se descartan automáticamente al cerrar la pestaña.</span>
      </div>
    </div>
  );
}

function ShieldToggleRow({
  icon,
  label,
  description,
  checked,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-gc-surface-3 text-left m3-transition"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-gc-accent shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-xs font-medium truncate">{label}</div>
          <div className="text-[11px] text-gc-muted truncate">
            {description}
          </div>
        </div>
      </div>
      <span
        className={`w-9 h-5 rounded-full p-0.5 flex items-center shrink-0 m3-transition ${
          checked
            ? 'bg-gc-accent-solid justify-end'
            : 'bg-gc-border justify-start'
        }`}
      >
        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
