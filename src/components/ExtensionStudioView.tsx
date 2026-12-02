import { useState } from 'react';
import { Download, Copy, Check, Puzzle, Chrome, ShieldCheck, EyeOff, Moon } from 'lucide-react';
import { getExtensionFiles } from '../extension/extensionFiles';
import { ExtensionPopupPopover } from './ExtensionPopupPopover';
import type { SessionStats, ShieldSettings } from '../types/browser';

interface ExtensionStudioViewProps {
  settings: ShieldSettings;
  stats: SessionStats;
  onToggleSetting: (key: keyof ShieldSettings) => void;
  onShredSession: () => void;
}

const EXTENSION_FILES = getExtensionFiles();

export function ExtensionStudioView({
  settings,
  stats,
  onToggleSetting,
  onShredSession,
}: ExtensionStudioViewProps) {
  const [selectedPath, setSelectedPath] = useState(EXTENSION_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile =
    EXTENSION_FILES.find((f) => f.path === selectedPath) || EXTENSION_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Top Hero */}
        <section className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#16A34A] dark:text-[#34D399]">
              <Puzzle className="w-4 h-4" />
              <span>Extensión Manifest V3 · Chrome, Edge, Brave, Opera y Vivaldi</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight">
              Integra Green Chrome en tu navegador de escritorio
            </h1>
            <p className="text-sm text-[#4B5E53] dark:text-[#93A69B] leading-relaxed">
              Este paquete incluye bloqueo de anuncios a nivel de red con{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#EBF1ED] dark:bg-[#17231C]">
                declarativeNetRequest
              </code>
              , inyección automática de modo oscuro Material, limpieza de parámetros UTM y apertura
              automática en ventanas incógnito.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <a
              href="/api/extension/download"
              download="green-chrome-extension.zip"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-sm font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar Extensión (.zip)</span>
            </a>
            <span className="text-xs text-center text-[#4B5E53] dark:text-[#93A69B]">
              Incluye manifest.json, reglas e iconos PNG
            </span>
          </div>
        </section>

        {/* 3-Step Installation Guide */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StepCard
            step="01"
            icon={<Download className="w-4 h-4" />}
            title="Descarga y descomprime"
            body="Haz clic en Descargar Extensión (.zip) y extrae la carpeta en un lugar seguro de tu ordenador."
          />
          <StepCard
            step="02"
            icon={<Chrome className="w-4 h-4" />}
            title="Abre extensiones"
            body="Ve a chrome://extensions (o edge://extensions / brave://extensions) y activa el Modo desarrollador."
          />
          <StepCard
            step="03"
            icon={<EyeOff className="w-4 h-4" />}
            title="Carga y habilita incógnito"
            body="Pulsa Cargar descomprimida, selecciona la carpeta y en Detalles activa Permitir en modo incógnito."
          />
        </section>

        {/* Live Popup Preview + Source Code Inspector */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold font-display">
              Vista previa de la extensión
            </h2>
            <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
              Así luce el menú emergente al fijar Green Chrome en la barra de tu navegador:
            </p>
            <ExtensionPopupPopover
              embedded
              settings={settings}
              stats={stats}
              onToggleSetting={onToggleSetting}
              onShredSession={onShredSession}
              onOpenExtensionStudio={() => {}}
            />
            <div className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-4 space-y-2 text-xs text-[#4B5E53] dark:text-[#93A69B]">
              <div className="flex items-center gap-2 text-[#0F1A14] dark:text-[#E6ECE8] font-medium">
                <ShieldCheck className="w-4 h-4 text-[#16A34A] dark:text-[#34D399]" />
                <span>Capacidades verificadas en el paquete</span>
              </div>
              <div className="flex items-center gap-2">
                <Moon className="w-3.5 h-3.5 shrink-0" />
                <span>Modo oscuro forzado desde document_start</span>
              </div>
              <div className="flex items-center gap-2">
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
                <span>Redirección automática a ventanas incógnito</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#D0DCD4] dark:border-[#26382E]">
              <div className="flex flex-wrap items-center gap-1.5">
                {EXTENSION_FILES.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono m3-transition whitespace-nowrap ${
                      selectedPath === file.path
                        ? 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] font-semibold'
                        : 'text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]'
                    }`}
                  >
                    {file.path}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0DCD4] dark:border-[#26382E] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] m3-transition whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar archivo</span>
                  </>
                )}
              </button>
            </div>

            <div className="px-4 py-2 border-b border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] text-xs text-[#4B5E53] dark:text-[#93A69B]">
              {activeFile.description}
            </div>

            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[460px] overflow-y-auto text-[#0F1A14] dark:text-[#E6ECE8]">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}

function StepCard({
  step,
  icon,
  title,
  body,
}: {
  step: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-semibold text-[#16A34A] dark:text-[#34D399]">
          Paso {step}
        </span>
        <span className="text-[#16A34A] dark:text-[#34D399]">{icon}</span>
      </div>
      <h3 className="text-sm font-semibold font-display">{title}</h3>
      <p className="text-xs text-[#4B5E53] dark:text-[#93A69B] leading-relaxed">{body}</p>
    </div>
  );
}
