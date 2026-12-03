import {
  Palette,
  Check,
  RotateCcw,
  Moon,
  Ban,
  EyeOff,
  Lock,
  ShieldCheck,
  Flame,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BROWSER_THEMES,
  resolveThemeHex,
  type BrowserThemeId,
} from '../utils/browserTheme';
import type { ShieldSettings } from '../types/browser';

interface SettingsViewProps {
  themeId: BrowserThemeId;
  customHex: string;
  settings: ShieldSettings;
  onSelectTheme: (themeId: BrowserThemeId, customHex?: string) => void;
  onToggleSetting: (key: keyof ShieldSettings) => void;
  onShredSession: () => void;
}

export function SettingsView({
  themeId,
  customHex,
  settings,
  onSelectTheme,
  onToggleSetting,
  onShredSession,
}: SettingsViewProps) {
  const activeHex = resolveThemeHex(themeId, customHex);

  return (
    <div className="h-full w-full overflow-y-auto bg-gc-bg text-gc-text">
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-gc-border">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gc-tonal text-gc-accent flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold font-display tracking-tight">
                Configuración de Green Chrome
              </h1>
              <p className="text-xs text-gc-muted mt-0.5">
                Personaliza el color del navegador, el modo oscuro y las protecciones de privacidad
              </p>
            </div>
          </div>

          {themeId !== 'green' && (
            <button
              type="button"
              onClick={() => onSelectTheme('green', '#16A34A')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gc-border bg-gc-surface hover:bg-gc-surface-2 text-xs font-medium m3-transition whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-gc-accent" />
              <span>Restablecer verde clásico</span>
            </button>
          )}
        </header>

        {/* Browser Color Theme Picker */}
        <section className="rounded-2xl border border-gc-border bg-gc-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Palette className="w-5 h-5 text-gc-accent shrink-0" />
              <div>
                <h2 className="text-base font-bold font-display">
                  Color y tema del navegador
                </h2>
                <p className="text-xs text-gc-muted">
                  Cambia los botones, pestañas activas, barra de direcciones y fondo en tiempo real.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs text-gc-accent font-semibold">
              {activeHex}
            </span>
          </div>

          {/* Preset Swatches */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {BROWSER_THEMES.map((preset) => {
              const isSelected = themeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectTheme(preset.id, preset.hex)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-center m3-transition ${
                    isSelected
                      ? 'border-gc-accent bg-gc-tonal/70'
                      : 'border-gc-border bg-gc-bg hover:bg-gc-surface-2'
                  }`}
                >
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center shadow-sm border border-black/15"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected && <Check className="w-4 h-4 text-white" />}
                  </span>
                  <span className="text-xs font-medium leading-tight">{preset.name}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker */}
          <div className="pt-4 border-t border-gc-border flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Color personalizado</div>
              <div className="text-xs text-gc-muted">
                Elige cualquier color exacto para toda la interfaz de Green Chrome
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gc-border bg-gc-bg cursor-pointer hover:bg-gc-surface-2 m3-transition">
                <input
                  type="color"
                  value={activeHex}
                  onChange={(e) => onSelectTheme('custom', e.target.value)}
                  aria-label="Selector de color personalizado"
                  className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="text-xs font-medium">Elegir color</span>
              </label>

              <input
                type="text"
                value={activeHex}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^#[0-9a-f]{0,6}$/i.test(val)) {
                    onSelectTheme('custom', val);
                  }
                }}
                maxLength={7}
                aria-label="Código hexadecimal del color"
                className="w-24 px-3 py-2 rounded-xl border border-gc-border bg-gc-bg text-xs font-mono uppercase outline-none focus:border-gc-accent"
              />
            </div>
          </div>

          {/* Live Mini-Chrome Preview */}
          <div className="rounded-xl border border-gc-border bg-gc-surface-2 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <div className="px-3 py-1 rounded-t-lg bg-gc-surface border-b-2 border-gc-accent text-[11px] font-medium">
                Pestaña activa
              </div>
              <div className="px-3 py-1 text-[11px] text-gc-muted">Nueva pestaña</div>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gc-bg border border-gc-border">
              <span className="px-2 py-0.5 rounded-full bg-gc-tonal text-gc-on-tonal text-[10px] font-semibold">
                Escudo activo
              </span>
              <span className="text-xs text-gc-muted flex-1 truncate">
                gc://settings · Vista previa del color elegido
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-gc-accent-solid text-gc-accent-on-solid text-[10px] font-semibold">
                Botón
              </span>
            </div>
          </div>
        </section>

        {/* Privacy, Dark Mode & Security Controls */}
        <section className="rounded-2xl border border-gc-border bg-gc-surface p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-gc-accent shrink-0" />
            <div>
              <h2 className="text-base font-bold font-display">
                Privacidad, Modo Oscuro y Seguridad
              </h2>
              <p className="text-xs text-gc-muted">
                Ajustes activos de tu sesión incógnito actual
              </p>
            </div>
          </div>

          <div className="divide-y divide-gc-border">
            <SettingToggleRow
              icon={<Moon className="w-4 h-4" />}
              title="Modo oscuro forzado"
              description="Aplica paleta oscura tanto al navegador como a los sitios web cargados"
              checked={settings.forcedDarkMode}
              onToggle={() => onToggleSetting('forcedDarkMode')}
            />
            <SettingToggleRow
              icon={<Ban className="w-4 h-4" />}
              title="Bloqueador de anuncios y rastreadores"
              description="Bloquea publicidad, píxeles 1x1 y scripts de telemetría"
              checked={settings.adBlock}
              onToggle={() => onToggleSetting('adBlock')}
            />
            <SettingToggleRow
              icon={<EyeOff className="w-4 h-4" />}
              title="Incógnito automático"
              description="Sesión efímera en RAM sin historial ni cookies persistentes"
              checked={settings.autoIncognito}
              onToggle={() => onToggleSetting('autoIncognito')}
            />
            <SettingToggleRow
              icon={<ShieldCheck className="w-4 h-4" />}
              title="Protección anti-huella digital"
              description="Oculta datos de hardware y limpia parámetros UTM de rastreo"
              checked={settings.antiFingerprint}
              onToggle={() => onToggleSetting('antiFingerprint')}
            />
            <SettingToggleRow
              icon={<Lock className="w-4 h-4" />}
              title="Actualizar siempre a HTTPS"
              description="Cifra conexiones HTTP automáticamente cuando el sitio lo permite"
              checked={settings.httpsUpgrade}
              onToggle={() => onToggleSetting('httpsUpgrade')}
            />
          </div>

          <div className="pt-3 border-t border-gc-border flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-gc-muted">
              ¿Quieres empezar de cero? Destruye todas las pestañas y contadores al instante.
            </div>
            <button
              type="button"
              onClick={onShredSession}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gc-accent-solid text-gc-accent-on-solid text-xs font-semibold hover:opacity-95 m3-transition"
            >
              <Flame className="w-4 h-4" />
              <span>Destruir sesión y reiniciar</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function SettingToggleRow({
  icon,
  title,
  description,
  checked,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-4 py-3 text-left hover:opacity-90 m3-transition"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-gc-accent shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-sm font-medium">{title}</div>
          <div className="text-xs text-gc-muted">{description}</div>
        </div>
      </div>
      <span
        className={`w-10 h-5 rounded-full p-0.5 flex items-center shrink-0 m3-transition ${
          checked ? 'bg-gc-accent-solid justify-end' : 'bg-gc-border justify-start'
        }`}
      >
        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
