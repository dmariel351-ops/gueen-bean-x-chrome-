import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  ShieldCheck,
  ShieldAlert,
  Moon,
  Sun,
  Puzzle,
  Flame,
  Plus,
  X,
  Globe,
  EyeOff,
  MoreVertical,
  Download,
  Lock,
  Search,
  ExternalLink,
  CircleDot,
  Grid3X3,
  Triangle,
  HeartHandshake,
  Radio,
  Pi,
} from 'lucide-react';
import { NewTabView } from './components/NewTabView';
import { SearchView } from './components/SearchView';
import { ExtensionStudioView } from './components/ExtensionStudioView';
import { PrivacyShieldPopover } from './components/PrivacyShieldPopover';
import { ExtensionPopupPopover } from './components/ExtensionPopupPopover';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { BallGameView } from './components/BallGameView';
import { TicTacToeView } from './components/TicTacToeView';
import { FractalsView } from './components/FractalsView';
import { JournalVentView } from './components/JournalVentView';
import { MorseView } from './components/MorseView';
import { PiExplorerView } from './components/PiExplorerView';
import { Storm67Overlay } from './components/Storm67Overlay';
import type {
  BrowserTab,
  SessionStats,
  ShieldSettings,
  SearchResultItem,
} from './types/browser';

function createId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function createNewTab(
  initialMode:
    | 'newtab'
    | 'extension'
    | 'game-ball'
    | 'game-xo'
    | 'fractals'
    | 'journal'
    | 'morse'
    | 'pi' = 'newtab'
): BrowserTab {
  const titleMap = {
    newtab: 'Nueva pestaña incógnito',
    extension: 'Extensión de Escritorio',
    'game-ball': 'Pelota Verde',
    'game-xo': 'Juego X / O',
    fractals: 'Fractales Infinitos',
    journal: 'Espacio de Desahogo',
    morse: 'Traductor Morse',
    pi: 'Explorador de Pi (π)',
  } as const;
  const urlMap = {
    newtab: 'gc://newtab',
    extension: 'gc://extension',
    'game-ball': 'gc://game-ball',
    'game-xo': 'gc://game-xo',
    fractals: 'gc://fractals',
    journal: 'gc://journal',
    morse: 'gc://morse',
    pi: 'gc://pi',
  } as const;

  return {
    id: createId(),
    title: titleMap[initialMode],
    url: urlMap[initialMode],
    displayUrl: initialMode === 'newtab' ? '' : urlMap[initialMode],
    mode: initialMode,
    isLoading: false,
    html: '',
    blockedAds: 0,
    blockedTrackers: 0,
    strippedParams: [],
    blockedItems: [],
    history: [urlMap[initialMode]],
    historyIndex: 0,
  };
}

function looksLikeUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (/^gc:\/\//i.test(value)) return true;
  if (/^https?:\/\//i.test(value)) return true;
  if (!/\s/.test(value) && /^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(value)) {
    return true;
  }
  return false;
}

export default function App() {
  const [settings, setSettings] = useState<ShieldSettings>({
    adBlock: true,
    forcedDarkMode: true,
    autoIncognito: true,
    antiFingerprint: true,
    httpsUpgrade: true,
  });

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createNewTab('newtab')]);
  const [activeTabId, setActiveTabId] = useState<string>(() => '');
  const [omniboxValue, setOmniboxValue] = useState('');
  const [stats, setStats] = useState<SessionStats>(() => ({
    totalAdsBlocked: 0,
    totalTrackersBlocked: 0,
    totalParamsStripped: 0,
    pagesVisited: 0,
    sessionStartedAt: Date.now(),
  }));

  const [shieldOpen, setShieldOpen] = useState(false);
  const [extensionOpen, setExtensionOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [storm67Open, setStorm67Open] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const omniboxRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const resolvedActiveTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  useEffect(() => {
    if (!activeTabId && tabs[0]) {
      setActiveTabId(tabs[0].id);
    }
  }, [activeTabId, tabs]);

  // Keep <html class="dark"> strictly synchronized with forcedDarkMode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.forcedDarkMode);
  }, [settings.forcedDarkMode]);

  // Sync omnibox text when switching tabs
  useEffect(() => {
    if (resolvedActiveTab) {
      setOmniboxValue(
        resolvedActiveTab.mode === 'newtab' ? '' : resolvedActiveTab.displayUrl
      );
    }
  }, [resolvedActiveTab?.id, resolvedActiveTab?.displayUrl, resolvedActiveTab?.mode]);

  // Close popovers on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setShieldOpen(false);
        setExtensionOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const updateTab = useCallback(
    (tabId: string, updater: (prev: BrowserTab) => BrowserTab) => {
      setTabs((prevTabs) =>
        prevTabs.map((t) => (t.id === tabId ? updater(t) : t))
      );
    },
    []
  );

  const loadTargetInTab = useCallback(
    async (
      tabId: string,
      rawInput: string,
      overrideSettings?: ShieldSettings,
      pushHistory = true
    ) => {
      const activeSettings = overrideSettings || settings;
      const input = rawInput.trim();
      if (!input) return;

      // Internal gc:// routes
      if (input === 'gc://newtab') {
        updateTab(tabId, (prev) => {
          const nextHistory = pushHistory
            ? [...prev.history.slice(0, prev.historyIndex + 1), 'gc://newtab']
            : prev.history;
          return {
            ...prev,
            title: 'Nueva pestaña incógnito',
            url: 'gc://newtab',
            displayUrl: '',
            mode: 'newtab',
            isLoading: false,
            html: '',
            errorMessage: undefined,
            blockedByOrigin: false,
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : prev.historyIndex,
          };
        });
        return;
      }

      if (input === 'gc://extension') {
        updateTab(tabId, (prev) => {
          const nextHistory = pushHistory
            ? [...prev.history.slice(0, prev.historyIndex + 1), 'gc://extension']
            : prev.history;
          return {
            ...prev,
            title: 'Extensión de Escritorio',
            url: 'gc://extension',
            displayUrl: 'gc://extension',
            mode: 'extension',
            isLoading: false,
            html: '',
            errorMessage: undefined,
            blockedByOrigin: false,
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : prev.historyIndex,
          };
        });
        return;
      }

      if (input === '67') {
        setStorm67Open(true);
        return;
      }

      if (
        input === 'gc://game-ball' ||
        input === 'gc://game-xo' ||
        input === 'gc://fractals' ||
        input === 'gc://journal' ||
        input === 'gc://morse' ||
        input === 'gc://pi'
      ) {
        const mode =
          input === 'gc://game-ball'
            ? 'game-ball'
            : input === 'gc://game-xo'
              ? 'game-xo'
              : input === 'gc://fractals'
                ? 'fractals'
                : input === 'gc://journal'
                  ? 'journal'
                  : input === 'gc://morse'
                    ? 'morse'
                    : 'pi';
        const title =
          mode === 'game-ball'
            ? 'Pelota Verde'
            : mode === 'game-xo'
              ? 'Juego X / O'
              : mode === 'fractals'
                ? 'Fractales Infinitos'
                : mode === 'journal'
                  ? 'Espacio de Desahogo'
                  : mode === 'morse'
                    ? 'Traductor Morse'
                    : 'Explorador de Pi (π)';
        updateTab(tabId, (prev) => {
          const nextHistory = pushHistory
            ? [...prev.history.slice(0, prev.historyIndex + 1), input]
            : prev.history;
          return {
            ...prev,
            title,
            url: input,
            displayUrl: input,
            mode,
            isLoading: false,
            html: '',
            errorMessage: undefined,
            blockedByOrigin: false,
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : prev.historyIndex,
          };
        });
        return;
      }

      // Private Search Query
      if (!looksLikeUrl(input) || input.startsWith('gc://search?q=')) {
        const searchQuery = input.startsWith('gc://search?q=')
          ? decodeURIComponent(input.slice('gc://search?q='.length))
          : input;
        const gcSearchUrl = `gc://search?q=${encodeURIComponent(searchQuery)}`;

        updateTab(tabId, (prev) => {
          const nextHistory = pushHistory
            ? [...prev.history.slice(0, prev.historyIndex + 1), gcSearchUrl]
            : prev.history;
          return {
            ...prev,
            title: `${searchQuery} — Búsqueda`,
            url: gcSearchUrl,
            displayUrl: searchQuery,
            mode: 'search',
            isLoading: true,
            searchQuery,
            searchEngine: 'DuckDuckGo Privado',
            searchResults: [],
            errorMessage: undefined,
            blockedByOrigin: false,
            history: nextHistory,
            historyIndex: pushHistory ? nextHistory.length - 1 : prev.historyIndex,
          };
        });

        try {
          const res = await fetch('/api/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: searchQuery }),
          });
          const data = (await res.json()) as {
            engine?: string;
            results?: SearchResultItem[];
          };

          updateTab(tabId, (prev) => ({
            ...prev,
            isLoading: false,
            searchEngine: data.engine || 'DuckDuckGo Privado',
            searchResults: data.results || [],
          }));
        } catch {
          updateTab(tabId, (prev) => ({
            ...prev,
            isLoading: false,
            searchResults: [],
          }));
        }
        return;
      }

      // Live Web URL via Privacy Proxy
      const normalizedUrl = /^https?:\/\//i.test(input) ? input : `https://${input}`;

      updateTab(tabId, (prev) => {
        const nextHistory = pushHistory
          ? [...prev.history.slice(0, prev.historyIndex + 1), normalizedUrl]
          : prev.history;
        return {
          ...prev,
          title: normalizedUrl.replace(/^https?:\/\//i, '').split('/')[0] || 'Cargando...',
          url: normalizedUrl,
          displayUrl: normalizedUrl,
          mode: 'web',
          isLoading: true,
          errorMessage: undefined,
          blockedByOrigin: false,
          history: nextHistory,
          historyIndex: pushHistory ? nextHistory.length - 1 : prev.historyIndex,
        };
      });

      try {
        const res = await fetch('/api/browse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: normalizedUrl,
            adBlock: activeSettings.adBlock,
            darkMode: activeSettings.forcedDarkMode,
            antiFingerprint: activeSettings.antiFingerprint,
            httpsUpgrade: activeSettings.httpsUpgrade,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'No se pudo abrir la dirección solicitada.');
        }

        const ads = Number(data.blockedAds || 0);
        const trackers = Number(data.blockedTrackers || 0);
        const stripped = Array.isArray(data.strippedParams) ? data.strippedParams : [];

        setStats((prev) => ({
          ...prev,
          totalAdsBlocked: prev.totalAdsBlocked + ads,
          totalTrackersBlocked: prev.totalTrackersBlocked + trackers,
          totalParamsStripped: prev.totalParamsStripped + stripped.length,
          pagesVisited: prev.pagesVisited + 1,
        }));

        updateTab(tabId, (prev) => ({
          ...prev,
          title: data.title || data.finalUrl,
          url: data.finalUrl || normalizedUrl,
          displayUrl: data.finalUrl || normalizedUrl,
          mode: data.blockedByOrigin ? 'error' : 'web',
          isLoading: false,
          html: data.html || '',
          blockedByOrigin: Boolean(data.blockedByOrigin),
          errorMessage: data.reason,
          blockedAds: ads,
          blockedTrackers: trackers,
          strippedParams: stripped,
          blockedItems: Array.isArray(data.blockedItems) ? data.blockedItems : [],
        }));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Error de red al cargar el sitio.';
        updateTab(tabId, (prev) => ({
          ...prev,
          mode: 'error',
          isLoading: false,
          errorMessage: message,
          blockedByOrigin: false,
        }));
      }
    },
    [settings, updateTab]
  );

  const openGameTab = useCallback(
    (game: 'ball' | 'xo' | 'fractals' | 'journal' | 'morse' | 'pi') => {
      const targetMode =
        game === 'ball'
          ? 'game-ball'
          : game === 'xo'
            ? 'game-xo'
            : game === 'fractals'
              ? 'fractals'
              : game === 'journal'
                ? 'journal'
                : game === 'morse'
                  ? 'morse'
                  : 'pi';
      const existing = tabs.find((t) => t.mode === targetMode);
      if (existing) {
        setActiveTabId(existing.id);
      } else {
        const tab = createNewTab(targetMode);
        setTabs((prev) => [...prev, tab]);
        setActiveTabId(tab.id);
      }
      setShieldOpen(false);
      setExtensionOpen(false);
      setMenuOpen(false);
    },
    [tabs]
  );

  // Listen for safe link-click navigation & keyboard shortcuts from the sandboxed iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      if (
        event.data &&
        event.data.type === 'greenchrome:navigate' &&
        typeof event.data.url === 'string' &&
        /^https?:\/\//i.test(event.data.url) &&
        resolvedActiveTab
      ) {
        loadTargetInTab(resolvedActiveTab.id, event.data.url);
      } else if (event.data && event.data.type === 'greenchrome:shortcut') {
        if (event.data.action === 'game-ball') {
          openGameTab('ball');
        } else if (event.data.action === 'game-xo') {
          openGameTab('xo');
        } else if (event.data.action === 'fractals') {
          openGameTab('fractals');
        } else if (event.data.action === 'journal') {
          openGameTab('journal');
        } else if (event.data.action === 'morse') {
          openGameTab('morse');
        } else if (event.data.action === 'pi') {
          openGameTab('pi');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadTargetInTab, openGameTab, resolvedActiveTab]);

  // Global Keyboard shortcuts (Ctrl+L Omnibox, Alt+T Pelota, Alt+1 X/O, Z Desahogo, Z+X Fractales)
  useEffect(() => {
    const pressedKeys = new Set<string>();
    let singleZTimer: number | null = null;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase() || '';
      const inInput =
        tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(target?.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
        return;
      }

      const keyLower = e.key.toLowerCase();
      if (keyLower === 'z' || keyLower === 'x' || keyLower === '1' || keyLower === '0') {
        pressedKeys.add(keyLower);
      }

      if (
        !inInput &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        pressedKeys.has('1') &&
        pressedKeys.has('0')
      ) {
        e.preventDefault();
        pressedKeys.clear();
        openGameTab('morse');
        return;
      }

      if (!inInput && pressedKeys.has('z') && pressedKeys.has('x')) {
        e.preventDefault();
        if (singleZTimer) {
          window.clearTimeout(singleZTimer);
          singleZTimer = null;
        }
        pressedKeys.clear();
        openGameTab('fractals');
        return;
      }

      if (
        !inInput &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        keyLower === 'z' &&
        !e.repeat
      ) {
        if (singleZTimer) window.clearTimeout(singleZTimer);
        singleZTimer = window.setTimeout(() => {
          singleZTimer = null;
          openGameTab('journal');
        }, 220);
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (
          e.key === '<' ||
          e.key === '>' ||
          e.code === 'IntlBackslash' ||
          (e.shiftKey && e.code === 'Comma')
        ) {
          e.preventDefault();
          openGameTab('pi');
        } else if (e.code === 'KeyT' || keyLower === 't') {
          e.preventDefault();
          openGameTab('ball');
        } else if (e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1') {
          e.preventDefault();
          openGameTab('xo');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      pressedKeys.clear();
      if (singleZTimer) {
        window.clearTimeout(singleZTimer);
        singleZTimer = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      if (singleZTimer) window.clearTimeout(singleZTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [openGameTab]);

  const handleToggleSetting = (key: keyof ShieldSettings) => {
    const nextSettings: ShieldSettings = {
      ...settings,
      [key]: !settings[key],
    };
    setSettings(nextSettings);

    if (
      resolvedActiveTab &&
      resolvedActiveTab.mode === 'web' &&
      (key === 'adBlock' ||
        key === 'forcedDarkMode' ||
        key === 'antiFingerprint' ||
        key === 'httpsUpgrade')
    ) {
      loadTargetInTab(resolvedActiveTab.id, resolvedActiveTab.url, nextSettings, false);
    }
  };

  const handleAddTab = (mode: 'newtab' | 'extension' | 'game-ball' | 'game-xo' = 'newtab') => {
    const tab = createNewTab(mode);
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
    setShieldOpen(false);
    setExtensionOpen(false);
    setMenuOpen(false);
  };

  const handleCloseTab = (tabId: string) => {
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== tabId);
      if (remaining.length === 0) {
        const fresh = createNewTab('newtab');
        setActiveTabId(fresh.id);
        return [fresh];
      }
      if (tabId === resolvedActiveTab?.id) {
        const idx = prev.findIndex((t) => t.id === tabId);
        const fallback = remaining[Math.max(0, idx - 1)] || remaining[0];
        setActiveTabId(fallback.id);
      }
      return remaining;
    });
  };

  const handleShredSession = () => {
    const fresh = createNewTab('newtab');
    setTabs([fresh]);
    setActiveTabId(fresh.id);
    setStats({
      totalAdsBlocked: 0,
      totalTrackersBlocked: 0,
      totalParamsStripped: 0,
      pagesVisited: 0,
      sessionStartedAt: Date.now(),
    });
    setOmniboxValue('');
    setShieldOpen(false);
    setExtensionOpen(false);
    setMenuOpen(false);
    showToast('Rastros destruidos · Nueva sesión incógnito lista');
  };

  const canGoBack = resolvedActiveTab ? resolvedActiveTab.historyIndex > 0 : false;
  const canGoForward = resolvedActiveTab
    ? resolvedActiveTab.historyIndex < resolvedActiveTab.history.length - 1
    : false;

  const handleGoBack = () => {
    if (!resolvedActiveTab || !canGoBack) return;
    const targetIdx = resolvedActiveTab.historyIndex - 1;
    const targetUrl = resolvedActiveTab.history[targetIdx];
    updateTab(resolvedActiveTab.id, (prev) => ({ ...prev, historyIndex: targetIdx }));
    loadTargetInTab(resolvedActiveTab.id, targetUrl, settings, false);
  };

  const handleGoForward = () => {
    if (!resolvedActiveTab || !canGoForward) return;
    const targetIdx = resolvedActiveTab.historyIndex + 1;
    const targetUrl = resolvedActiveTab.history[targetIdx];
    updateTab(resolvedActiveTab.id, (prev) => ({ ...prev, historyIndex: targetIdx }));
    loadTargetInTab(resolvedActiveTab.id, targetUrl, settings, false);
  };

  const handleReload = () => {
    if (!resolvedActiveTab) return;
    if (resolvedActiveTab.mode === 'web' || resolvedActiveTab.mode === 'error' || resolvedActiveTab.mode === 'search') {
      loadTargetInTab(resolvedActiveTab.id, resolvedActiveTab.url, settings, false);
    }
  };

  const handleOmniboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedActiveTab) return;
    const val = omniboxValue.trim();
    if (!val) return;
    omniboxRef.current?.blur();
    loadTargetInTab(resolvedActiveTab.id, val);
  };

  const openExtensionStudio = () => {
    const existing = tabs.find((t) => t.mode === 'extension');
    if (existing) {
      setActiveTabId(existing.id);
    } else {
      handleAddTab('extension');
    }
  };

  const pageBlockedTotal =
    (resolvedActiveTab?.blockedAds || 0) + (resolvedActiveTab?.blockedTrackers || 0);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      {/* Material Design 3 Browser Top Chrome */}
      <header
        ref={toolbarRef}
        className="relative z-40 shrink-0 bg-[#EBF1ED] dark:bg-[#111A15] border-b border-[#D0DCD4] dark:border-[#26382E]"
      >
        {/* Row 1: Tab Strip */}
        <div className="flex items-center justify-between gap-2 px-3 pt-2 pb-1">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
            {/* Brand Emblem */}
            <button
              type="button"
              onClick={() =>
                resolvedActiveTab && loadTargetInTab(resolvedActiveTab.id, 'gc://newtab')
              }
              title="Green Chrome — Inicio Incógnito"
              className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-[#DFE8E2] dark:hover:bg-[#1E2E25] shrink-0 m3-transition"
            >
              <img
                src="/src/assets/images/green_chrome_icon_1796209740154.jpg"
                alt="Green Chrome"
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="hidden sm:inline text-xs font-bold font-display tracking-tight whitespace-nowrap">
                Green Chrome
              </span>
            </button>

            {/* Tabs */}
            <div className="flex items-center gap-1 min-w-0">
              {tabs.map((tab) => {
                const isActive = tab.id === resolvedActiveTab?.id;
                return (
                  <div
                    key={tab.id}
                    className={`group flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-t-xl border-b-2 text-xs max-w-[200px] min-w-[110px] cursor-pointer select-none m3-transition ${
                      isActive
                        ? 'bg-[#FFFFFF] dark:bg-[#17231C] border-[#16A34A] dark:border-[#34D399] text-[#0F1A14] dark:text-[#E6ECE8] font-medium'
                        : 'border-transparent text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#DFE8E2]/70 dark:hover:bg-[#1E2E25]/60'
                    }`}
                    onClick={() => setActiveTabId(tab.id)}
                  >
                    {tab.mode === 'extension' ? (
                      <Puzzle className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'game-ball' ? (
                      <CircleDot className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'game-xo' ? (
                      <Grid3X3 className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'fractals' ? (
                      <Triangle className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'journal' ? (
                      <HeartHandshake className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'morse' ? (
                      <Radio className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'pi' ? (
                      <Pi className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'search' ? (
                      <Search className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : tab.mode === 'newtab' ? (
                      <EyeOff className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    )}
                    <span className="truncate flex-1">{tab.title}</span>
                    <button
                      type="button"
                      aria-label={`Cerrar ${tab.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseTab(tab.id);
                      }}
                      className="p-0.5 rounded-md opacity-70 hover:opacity-100 hover:bg-[#EBF1ED] dark:hover:bg-[#26382E] shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleAddTab('newtab')}
              aria-label="Nueva pestaña incógnito"
              title="Nueva pestaña incógnito"
              className="p-1.5 rounded-xl text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8] hover:bg-[#DFE8E2] dark:hover:bg-[#1E2E25] shrink-0 m3-transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Auto-Incognito indicator */}
          <div className="hidden md:flex items-center gap-2 text-[11px] text-[#4B5E53] dark:text-[#93A69B] shrink-0 pr-1">
            <EyeOff className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
            <span className="whitespace-nowrap">
              {settings.autoIncognito ? 'Incógnito automático activo' : 'Modo estándar'}
            </span>
          </div>
        </div>

        {/* Row 2: Material Design Navigation Bar & Omnibox */}
        <div className="flex items-center gap-2 px-3 py-2 bg-[#FFFFFF] dark:bg-[#17231C]">
          {/* Nav Controls */}
          <div className="flex items-center gap-0.5 shrink-0">
            <IconButton
              label="Atrás"
              disabled={!canGoBack}
              onClick={handleGoBack}
              icon={<ArrowLeft className="w-4 h-4" />}
            />
            <IconButton
              label="Adelante"
              disabled={!canGoForward}
              onClick={handleGoForward}
              icon={<ArrowRight className="w-4 h-4" />}
            />
            <IconButton
              label="Recargar"
              onClick={handleReload}
              icon={
                <RotateCw
                  className={`w-4 h-4 ${resolvedActiveTab?.isLoading ? 'animate-spin' : ''}`}
                />
              }
            />
            <IconButton
              label="Inicio incógnito"
              onClick={() =>
                resolvedActiveTab && loadTargetInTab(resolvedActiveTab.id, 'gc://newtab')
              }
              icon={<Home className="w-4 h-4" />}
            />
          </div>

          {/* Material 3 Omnibox */}
          <div className="relative flex-1 min-w-0">
            <form
              onSubmit={handleOmniboxSubmit}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F4F7F5] dark:bg-[#0B120E] border border-[#D0DCD4] dark:border-[#26382E] focus-within:border-[#16A34A] dark:focus-within:border-[#34D399] focus-within:ring-2 focus-within:ring-[#22C55E]/20 m3-transition"
            >
              {/* Privacy Shield Trigger */}
              <button
                type="button"
                onClick={() => {
                  setShieldOpen((v) => !v);
                  setExtensionOpen(false);
                  setMenuOpen(false);
                }}
                title="Escudo de seguridad y privacidad"
                className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] text-xs font-medium shrink-0 hover:opacity-90 m3-transition"
              >
                {settings.adBlock ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                )}
                {pageBlockedTotal > 0 && (
                  <span className="font-mono tabular-nums text-[11px]">
                    {pageBlockedTotal}
                  </span>
                )}
              </button>

              {resolvedActiveTab?.mode === 'web' && (
                <Lock
                  aria-label="Conexión protegida"
                  className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399] shrink-0 hidden sm:block"
                />
              )}

              <input
                ref={omniboxRef}
                type="text"
                value={omniboxValue}
                onChange={(e) => setOmniboxValue(e.target.value)}
                placeholder="Buscar en privado o escribir URL (ej. wikipedia.org)"
                aria-label="Barra de direcciones y búsqueda privada"
                className="flex-1 min-w-0 bg-transparent text-xs md:text-sm outline-none placeholder:text-[#4B5E53]/70 dark:placeholder:text-[#93A69B]/70"
              />

              {omniboxValue && (
                <button
                  type="button"
                  aria-label="Limpiar dirección"
                  onClick={() => {
                    setOmniboxValue('');
                    omniboxRef.current?.focus();
                  }}
                  className="p-1 rounded-full text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Quick Forced Dark Mode Toggle inside Omnibox */}
              <button
                type="button"
                onClick={() => handleToggleSetting('forcedDarkMode')}
                title={
                  settings.forcedDarkMode
                    ? 'Modo oscuro forzado activado'
                    : 'Activar modo oscuro forzado'
                }
                aria-label="Alternar modo oscuro forzado"
                className={`p-1.5 rounded-full shrink-0 m3-transition ${
                  settings.forcedDarkMode
                    ? 'text-[#16A34A] dark:text-[#34D399] bg-[#DCFCE7]/70 dark:bg-[#143324]'
                    : 'text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]'
                }`}
              >
                {settings.forcedDarkMode ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
              </button>
            </form>

            {shieldOpen && resolvedActiveTab && (
              <PrivacyShieldPopover
                tab={resolvedActiveTab}
                settings={settings}
                onToggleSetting={handleToggleSetting}
                onClose={() => setShieldOpen(false)}
              />
            )}
          </div>

          {/* Right Toolbar Actions */}
          <div className="relative flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAiOpen((v) => !v);
                setShieldOpen(false);
                setExtensionOpen(false);
                setMenuOpen(false);
              }}
              title="Guardián Green AI — Asistente privado"
              className={`flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl text-xs font-medium m3-transition whitespace-nowrap shrink-0 ${
                aiOpen
                  ? 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0]'
                  : 'text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
              }`}
            >
              <img
                src="/assets/aistudio/image_48ac6996.png"
                alt="Guardián Green AI"
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-lg object-cover object-top border border-[#D0DCD4] dark:border-[#26382E] bg-[#0B120E] shrink-0"
              />
              <span className="hidden md:inline">Guardián IA</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setExtensionOpen((v) => !v);
                setShieldOpen(false);
                setMenuOpen(false);
              }}
              title="Extensión Green Chrome para navegadores de escritorio"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium m3-transition whitespace-nowrap shrink-0 ${
                extensionOpen
                  ? 'bg-[#DCFCE7] dark:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0]'
                  : 'text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
              }`}
            >
              <Puzzle className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline">Extensión</span>
            </button>

            <button
              type="button"
              onClick={handleShredSession}
              title="Destruir sesión e iniciar nuevo incógnito"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8] m3-transition whitespace-nowrap shrink-0"
            >
              <Flame className="w-4 h-4 shrink-0 text-[#16A34A] dark:text-[#34D399]" />
              <span className="hidden xl:inline">Nueva sesión</span>
            </button>

            <IconButton
              label="Menú de Green Chrome"
              onClick={() => {
                setMenuOpen((v) => !v);
                setShieldOpen(false);
                setExtensionOpen(false);
              }}
              icon={<MoreVertical className="w-4 h-4" />}
            />

            {extensionOpen && (
              <ExtensionPopupPopover
                settings={settings}
                stats={stats}
                onToggleSetting={handleToggleSetting}
                onShredSession={handleShredSession}
                onOpenExtensionStudio={openExtensionStudio}
                onClose={() => setExtensionOpen(false)}
              />
            )}

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-64 z-50 rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] shadow-2xl p-1.5 text-xs"
              >
                <MenuButton
                  icon={<Plus className="w-4 h-4" />}
                  label="Nueva pestaña incógnito"
                  onClick={() => handleAddTab('newtab')}
                />
                <MenuButton
                  icon={<Puzzle className="w-4 h-4" />}
                  label="Centro de extensión escritorio"
                  onClick={() => {
                    openExtensionStudio();
                    setMenuOpen(false);
                  }}
                />
                <a
                  href="/api/extension/download"
                  download="green-chrome-extension.zip"
                  onClick={() => setMenuOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] m3-transition"
                >
                  <Download className="w-4 h-4 text-[#16A34A] dark:text-[#34D399]" />
                  <span>Descargar extensión (.zip)</span>
                </a>
                <MenuButton
                  icon={<CircleDot className="w-4 h-4" />}
                  label="Pelota Verde (Alt + T)"
                  onClick={() => openGameTab('ball')}
                />
                <MenuButton
                  icon={<Grid3X3 className="w-4 h-4" />}
                  label="Juego X / O (Alt + 1)"
                  onClick={() => openGameTab('xo')}
                />
                <MenuButton
                  icon={<Triangle className="w-4 h-4" />}
                  label="Fractales Infinitos (Z + X)"
                  onClick={() => openGameTab('fractals')}
                />
                <MenuButton
                  icon={<HeartHandshake className="w-4 h-4" />}
                  label="Espacio de Desahogo (Z)"
                  onClick={() => openGameTab('journal')}
                />
                <MenuButton
                  icon={<Radio className="w-4 h-4" />}
                  label="Traductor Morse (1 + 0)"
                  onClick={() => openGameTab('morse')}
                />
                <MenuButton
                  icon={<Pi className="w-4 h-4" />}
                  label="Explorador de Pi (Alt + <)"
                  onClick={() => openGameTab('pi')}
                />
                <div className="my-1 border-t border-[#D0DCD4] dark:border-[#26382E]" />
                <MenuButton
                  icon={<Moon className="w-4 h-4" />}
                  label={
                    settings.forcedDarkMode
                      ? 'Desactivar modo oscuro forzado'
                      : 'Activar modo oscuro forzado'
                  }
                  onClick={() => {
                    handleToggleSetting('forcedDarkMode');
                    setMenuOpen(false);
                  }}
                />
                <MenuButton
                  icon={<Flame className="w-4 h-4" />}
                  label="Destruir sesión y reiniciar"
                  onClick={handleShredSession}
                />
              </div>
            )}
          </div>
        </div>

        {/* Thin Material loading progress bar */}
        {resolvedActiveTab?.isLoading && (
          <div className="h-0.5 w-full bg-[#DCFCE7] dark:bg-[#143324] overflow-hidden">
            <div className="h-full w-1/3 bg-[#16A34A] dark:bg-[#34D399] animate-pulse" />
          </div>
        )}
      </header>

      {/* Main Browser Content Viewport + AI Assistant Drawer */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        <main className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
        {resolvedActiveTab?.mode === 'newtab' && (
          <NewTabView
            stats={stats}
            settings={settings}
            onNavigate={(input) => loadTargetInTab(resolvedActiveTab.id, input)}
            onOpenExtensionStudio={openExtensionStudio}
            onOpenGame={openGameTab}
          />
        )}

        {resolvedActiveTab?.mode === 'game-ball' && (
          <BallGameView onSwitchToXO={() => openGameTab('xo')} />
        )}

        {resolvedActiveTab?.mode === 'game-xo' && (
          <TicTacToeView onSwitchToBall={() => openGameTab('ball')} />
        )}

        {resolvedActiveTab?.mode === 'fractals' && <FractalsView />}

        {resolvedActiveTab?.mode === 'journal' && (
          <JournalVentView onTrigger67={() => setStorm67Open(true)} />
        )}

        {resolvedActiveTab?.mode === 'morse' && <MorseView />}

        {resolvedActiveTab?.mode === 'pi' && <PiExplorerView />}

        {resolvedActiveTab?.mode === 'extension' && (
          <ExtensionStudioView
            settings={settings}
            stats={stats}
            onToggleSetting={handleToggleSetting}
            onShredSession={handleShredSession}
          />
        )}

        {resolvedActiveTab?.mode === 'search' && (
          <SearchView
            query={resolvedActiveTab.searchQuery || ''}
            engine={resolvedActiveTab.searchEngine || 'DuckDuckGo Privado'}
            results={resolvedActiveTab.searchResults || []}
            isLoading={resolvedActiveTab.isLoading}
            onOpenUrl={(url) => loadTargetInTab(resolvedActiveTab.id, url)}
            onSearchAgain={(q) => loadTargetInTab(resolvedActiveTab.id, q)}
          />
        )}

        {resolvedActiveTab?.mode === 'web' && (
          <div className="relative h-full w-full bg-[#FFFFFF] dark:bg-[#0B120E]">
            {resolvedActiveTab.isLoading && !resolvedActiveTab.html ? (
              <div className="h-full w-full flex flex-col items-center justify-center gap-3 text-sm text-[#4B5E53] dark:text-[#93A69B]">
                <ShieldCheck className="w-8 h-8 text-[#16A34A] dark:text-[#34D399] animate-pulse" />
                <span>Limpiando rastreadores y aplicando modo oscuro...</span>
              </div>
            ) : (
              <iframe
                ref={iframeRef}
                title={resolvedActiveTab.title}
                srcDoc={resolvedActiveTab.html}
                sandbox="allow-scripts allow-forms"
                referrerPolicy="no-referrer"
                className="w-full h-full border-0 bg-transparent"
              />
            )}
          </div>
        )}

        {resolvedActiveTab?.mode === 'error' && (
          <div className="h-full w-full overflow-y-auto flex items-center justify-center p-6 bg-[#F4F7F5] dark:bg-[#0B120E]">
            <div className="max-w-lg w-full rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-[#143324] text-[#16A34A] dark:text-[#34D399] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold font-display">
                    No se pudo cargar dentro del proxy aislado
                  </h2>
                  <p className="text-xs text-[#4B5E53] dark:text-[#93A69B] truncate max-w-[340px]">
                    {resolvedActiveTab.displayUrl}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#4B5E53] dark:text-[#93A69B] leading-relaxed">
                {resolvedActiveTab.errorMessage ||
                  'El servidor de destino rechazó la conexión mediante proxy.'}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    loadTargetInTab(
                      resolvedActiveTab.id,
                      resolvedActiveTab.displayUrl
                        .replace(/^https?:\/\//i, '')
                        .split('/')[0]
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs font-semibold"
                >
                  Buscar en DuckDuckGo privado
                </button>
                <a
                  href={resolvedActiveTab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] text-xs font-medium hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]"
                >
                  <span>Abrir directamente</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => loadTargetInTab(resolvedActiveTab.id, 'gc://newtab')}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#4B5E53] dark:text-[#93A69B] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25]"
                >
                  Volver al inicio
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Transient Material Snackbar */}
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111A15] dark:bg-[#E6ECE8] text-[#E6ECE8] dark:text-[#0B120E] text-xs font-medium shadow-xl border border-[#26382E] dark:border-[#D0DCD4]"
          >
            {toastMessage}
          </div>
        )}
        </main>

        <AiAssistantDrawer
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          activeTabTitle={resolvedActiveTab?.title}
          activeTabUrl={resolvedActiveTab?.url}
        />
      </div>

      <Storm67Overlay open={storm67Open} onStop={() => setStorm67Open(false)} />
    </div>
  );
}

function IconButton({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="p-2 rounded-full text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8] hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] disabled:opacity-35 disabled:pointer-events-none m3-transition shrink-0"
    >
      {icon}
    </button>
  );
}

function MenuButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#EBF1ED] dark:hover:bg-[#1E2E25] text-left m3-transition"
    >
      <span className="text-[#16A34A] dark:text-[#34D399] shrink-0">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
