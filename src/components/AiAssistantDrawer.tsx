import { useEffect, useRef, useState } from 'react';
import { Send, X, AlertTriangle, Siren, Trash2, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blocked?: boolean;
  category?: string;
}

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTabTitle?: string;
  activeTabUrl?: string;
}

const CHARACTER_AVATAR = '/assets/aistudio/image_48ac6996.png';

const QUICK_PROMPTS = [
  '¿Cómo funciona el bloqueo de rastreadores?',
  'Dame consejos para navegar más anónimo',
  '¿Por qué usar modo oscuro forzado?',
];

export function AiAssistantDrawer({
  open,
  onClose,
  activeTabTitle,
  activeTabUrl,
}: AiAssistantDrawerProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hola, soy el Asistente Guardián de Green Chrome. Pregúntame lo que necesites en modo privado. Mantén una conversación respetuosa o activaré los límites de seguridad.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [alertShakeKey, setAlertShakeKey] = useState(0);
  const [activeAlert, setActiveAlert] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, open]);

  if (!open) return null;

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);
    setActiveAlert(null);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome' && !m.blocked)
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          pageTitle: activeTabTitle,
          pageUrl: activeTabUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo obtener respuesta.');
      }

      if (data.blocked) {
        const warningText =
          data.warning || 'No intentes eso de nuevo o llamamos a 991';
        setWarningCount((c) => c + 1);
        setAlertShakeKey((k) => k + 1);
        setActiveAlert(warningText);

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: warningText,
            blocked: true,
            category: data.category || 'Contenido restringido',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            blocked: false,
          },
        ]);
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Error de conexión con el asistente.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        text: 'Chat reiniciado en incógnito. Estoy listo para responder tus dudas con total privacidad.',
      },
    ]);
    setActiveAlert(null);
    setWarningCount(0);
  };

  return (
    <aside
      aria-label="Asistente Guardián Green AI"
      className="w-full sm:w-[390px] shrink-0 h-full flex flex-col border-l border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] text-[#0F1A14] dark:text-[#E6ECE8] z-30"
    >
      {/* Header with User's Character Icon */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C]">
        <div className="flex items-center gap-3 min-w-0">
          {!avatarFailed ? (
            <img
              src={CHARACTER_AVATAR}
              alt="Guardián Green AI"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-10 h-10 rounded-xl object-cover object-top border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#143324] text-[#34D399] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold font-display truncate">
              Guardián Green AI
            </h2>
            <p className="text-[11px] text-[#4B5E53] dark:text-[#93A69B] truncate">
              Asistente privado con límites activos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleResetChat}
            title="Reiniciar conversación"
            aria-label="Reiniciar conversación"
            className="p-1.5 rounded-lg text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] m3-transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Cerrar asistente"
            aria-label="Cerrar asistente"
            className="p-1.5 rounded-lg text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] m3-transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* High-Impact Security Warning Banner when Censored/Harassment triggered */}
      {activeAlert && (
        <motion.div
          key={alertShakeKey}
          initial={{ opacity: 0, x: 0 }}
          animate={{ opacity: 1, x: [-6, 6, -5, 5, -2, 2, 0] }}
          transition={{ duration: 0.35 }}
          role="alert"
          className="mx-3 mt-3 p-3.5 rounded-2xl border-2 border-[#DC2626] bg-[#DC2626]/15 dark:bg-[#7F1D1D]/50 text-[#991B1B] dark:text-[#FECACA] shadow-lg"
        >
          <div className="flex items-start gap-2.5">
            <Siren className="w-5 h-5 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-1">
              <div className="text-xs font-bold tracking-tight text-[#DC2626] dark:text-[#FCA5A5]">
                ALERTA DE SEGURIDAD · ADVERTENCIA {warningCount}
              </div>
              <p className="text-sm font-bold leading-snug text-[#7F1D1D] dark:text-white">
                {activeAlert}
              </p>
              <p className="text-[11px] opacity-90">
                El acoso y el contenido censurado están bloqueados en Green Chrome.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm px-3.5 py-2.5 bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs md:text-sm leading-relaxed">
                  {msg.text}
                </div>
              </div>
            );
          }

          if (msg.blocked) {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <img
                  src={CHARACTER_AVATAR}
                  alt="Advertencia del Guardián"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover object-top border border-[#DC2626] shrink-0 mt-0.5"
                />
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 border border-[#DC2626] bg-[#FEE2E2] dark:bg-[#450A0A] text-[#7F1D1D] dark:text-[#FECACA] text-xs md:text-sm space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#DC2626] dark:text-[#FCA5A5]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Límite activado</span>
                  </div>
                  <p className="font-semibold">{msg.text}</p>
                  {msg.category && (
                    <p className="text-[11px] opacity-80">Motivo: {msg.category}</p>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              {!avatarFailed ? (
                <img
                  src={CHARACTER_AVATAR}
                  alt="Guardián Green AI"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover object-top border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] shrink-0 mt-0.5"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-[#143324] text-[#34D399] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              )}
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[#F4F7F5] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E] text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
                {msg.text}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start gap-2.5">
            <img
              src={CHARACTER_AVATAR}
              alt="Pensando"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover object-top border border-[#D0DCD4] dark:border-[#26382E] shrink-0"
            />
            <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[#F4F7F5] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E] text-xs text-[#4B5E53] dark:text-[#93A69B]">
              Verificando y escribiendo respuesta...
            </div>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Quick Prompts */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="text-[11px] px-2.5 py-1.5 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-left m3-transition"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C]"
      >
        <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#FFFFFF] dark:bg-[#0B120E] border border-[#D0DCD4] dark:border-[#26382E] focus-within:border-[#16A34A] dark:focus-within:border-[#34D399]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregunta algo al Guardián..."
            aria-label="Mensaje para Guardián Green AI"
            className="flex-1 min-w-0 bg-transparent text-xs md:text-sm outline-none placeholder:text-[#4B5E53]/70 dark:placeholder:text-[#93A69B]/70"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Enviar mensaje"
            className="p-2 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] disabled:opacity-40 m3-transition shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
