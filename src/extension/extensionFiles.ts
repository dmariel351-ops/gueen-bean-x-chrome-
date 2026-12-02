export interface ExtensionFileEntry {
  path: string;
  language: 'json' | 'javascript' | 'html' | 'css' | 'markdown';
  description: string;
  content: string;
}

export const AD_TRACKER_DOMAINS: readonly string[] = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'adservice.google.com',
  'connect.facebook.net',
  'pixel.facebook.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'criteo.net',
  'adnxs.com',
  'adsrvr.org',
  'hotjar.com',
  'clarity.ms',
  'amazon-adsystem.com',
  'scorecardresearch.com',
  'quantserve.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'casalemedia.com',
  'omtrdc.net',
  'demdex.net',
  'adsafeprotected.com',
  'moatads.com',
  'mixpanel.com',
  'segment.io',
  'segment.com',
  'amplitude.com',
];

export const TRACKING_QUERY_PARAMS: readonly string[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'yclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'ref_src',
  '_hsenc',
  '_hsmi',
  'oly_enc_id',
  'oly_anon_id',
  'vero_id',
  'wickedid',
];

export function buildExtensionRulesJson(): string {
  let idCounter = 1;
  const domainRules = AD_TRACKER_DOMAINS.map((domain) => ({
    id: idCounter++,
    priority: 1,
    action: { type: 'block' },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: [
        'script',
        'image',
        'xmlhttprequest',
        'sub_frame',
        'ping',
        'media',
        'other',
      ],
    },
  }));

  const stripParamsRule = {
    id: idCounter++,
    priority: 2,
    action: {
      type: 'redirect',
      redirect: {
        transform: {
          queryTransform: {
            removeParams: [...TRACKING_QUERY_PARAMS],
          },
        },
      },
    },
    condition: {
      urlFilter: '*',
      resourceTypes: ['main_frame', 'sub_frame'],
    },
  };

  return JSON.stringify([...domainRules, stripParamsRule], null, 2);
}

export function getExtensionFiles(): ExtensionFileEntry[] {
  const manifestJson = JSON.stringify(
    {
      manifest_version: 3,
      name: 'Green Chrome — Escudo de Privacidad y Modo Oscuro',
      short_name: 'Green Chrome',
      version: '1.0.0',
      description:
        'Bloqueador de anuncios integrado, modo oscuro forzado Material Design, limpieza de rastreadores y navegación automática en incógnito.',
      permissions: [
        'declarativeNetRequest',
        'declarativeNetRequestFeedback',
        'scripting',
        'storage',
        'tabs',
        'browsingData',
      ],
      host_permissions: ['<all_urls>'],
      incognito: 'spanning',
      icons: {
        '16': 'icons/icon16.png',
        '48': 'icons/icon48.png',
        '128': 'icons/icon128.png',
      },
      action: {
        default_title: 'Green Chrome — Protección Activa',
        default_popup: 'popup.html',
        default_icon: {
          '16': 'icons/icon16.png',
          '48': 'icons/icon48.png',
          '128': 'icons/icon128.png',
        },
      },
      background: {
        service_worker: 'background.js',
      },
      content_scripts: [
        {
          matches: ['<all_urls>'],
          js: ['content.js'],
          run_at: 'document_start',
        },
      ],
      declarative_net_request: {
        rule_resources: [
          {
            id: 'ruleset_green_chrome',
            enabled: true,
            path: 'rules.json',
          },
        ],
      },
    },
    null,
    2
  );

  const backgroundJs = `const DEFAULT_SETTINGS = {
  adBlock: true,
  forcedDarkMode: true,
  autoIncognito: true,
  antiFingerprint: true,
  blockedCount: 0,
};

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  await chrome.storage.local.set(merged);
  await syncRuleset(merged.adBlock);
});

async function syncRuleset(enabled) {
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: enabled ? ['ruleset_green_chrome'] : [],
      disableRulesetIds: enabled ? [] : ['ruleset_green_chrome'],
    });
  } catch (err) {
    console.warn('Green Chrome ruleset sync:', err);
  }
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.adBlock) {
    syncRuleset(Boolean(changes.adBlock.newValue));
  }
});

if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener(async () => {
    const data = await chrome.storage.local.get(['blockedCount']);
    const next = (data.blockedCount || 0) + 1;
    await chrome.storage.local.set({ blockedCount: next });
    chrome.action.setBadgeBackgroundColor({ color: '#16A34A' });
    chrome.action.setBadgeText({ text: next > 999 ? '999+' : String(next) });
  });
}

// Auto-Incognito: redirige nuevas pestañas externas a ventana incógnito si está activado
chrome.tabs.onCreated.addListener(async (tab) => {
  if (tab.incognito) return;
  const { autoIncognito } = await chrome.storage.local.get(['autoIncognito']);
  if (!autoIncognito) return;

  const targetUrl = tab.pendingUrl || tab.url || '';
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    return;
  }

  try {
    await chrome.windows.create({ url: targetUrl, incognito: true });
    if (tab.id !== undefined) {
      await chrome.tabs.remove(tab.id);
    }
  } catch {
    // Requiere que el usuario habilite "Permitir en incógnito" en chrome://extensions
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'OPEN_INCOGNITO') {
    chrome.windows.create({
      url: msg.url || 'https://duckduckgo.com',
      incognito: true,
    });
    sendResponse({ ok: true });
  }
  if (msg?.type === 'SHRED_TRACES') {
    chrome.browsingData.remove(
      { since: 0 },
      { cookies: true, cache: true, history: true, localStorage: true },
      () => sendResponse({ ok: true })
    );
    return true;
  }
});
`;

  const contentJs = `(() => {
  const STYLE_ID = 'green-chrome-forced-dark-style';
  const AD_HIDE_ID = 'green-chrome-cosmetic-block';

  const DARK_CSS = \`
    :root, html {
      color-scheme: dark !important;
      background-color: #0B120E !important;
    }
    body {
      background-color: #0B120E !important;
      color: #E6ECE8 !important;
    }
    main, article, section, header, footer, nav, aside,
    div:not([style*="background-image"]), table, tr, td, th,
    blockquote, pre, code, form, fieldset, dialog {
      background-color: #111A15 !important;
      color: #E6ECE8 !important;
      border-color: #26382E !important;
    }
    a, a * {
      color: #4ADE80 !important;
    }
    input, textarea, select, button {
      background-color: #17231C !important;
      color: #E6ECE8 !important;
      border-color: #26382E !important;
    }
    img, video, picture, canvas, svg {
      filter: brightness(0.92) contrast(1.04) !important;
    }
  \`;

  const COSMETIC_AD_CSS = \`
    ins.adsbygoogle,
    [id^="google_ads"],
    [id*="ad_container"],
    [class*="ad-banner"],
    [class*="sponsored-post"],
    iframe[src*="doubleclick"],
    iframe[src*="googlesyndication"],
    iframe[src*="taboola"],
    iframe[src*="outbrain"] {
      display: none !important;
      visibility: hidden !important;
      height: 0 !important;
      width: 0 !important;
    }
  \`;

  function applyDark(enabled) {
    const existing = document.getElementById(STYLE_ID);
    if (enabled && !existing) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = DARK_CSS;
      (document.head || document.documentElement).appendChild(style);
    } else if (!enabled && existing) {
      existing.remove();
    }
  }

  function applyCosmeticBlock(enabled) {
    const existing = document.getElementById(AD_HIDE_ID);
    if (enabled && !existing) {
      const style = document.createElement('style');
      style.id = AD_HIDE_ID;
      style.textContent = COSMETIC_AD_CSS;
      (document.head || document.documentElement).appendChild(style);
    } else if (!enabled && existing) {
      existing.remove();
    }
  }

  function applyAntiFingerprint(enabled) {
    if (!enabled) return;
    try {
      navigator.sendBeacon = () => false;
    } catch {}
  }

  chrome.storage.local.get(
    ['adBlock', 'forcedDarkMode', 'antiFingerprint'],
    (cfg) => {
      applyDark(cfg.forcedDarkMode !== false);
      applyCosmeticBlock(cfg.adBlock !== false);
      applyAntiFingerprint(cfg.antiFingerprint !== false);
    }
  );

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.forcedDarkMode) applyDark(Boolean(changes.forcedDarkMode.newValue));
    if (changes.adBlock) applyCosmeticBlock(Boolean(changes.adBlock.newValue));
  });
})();
`;

  const popupHtml = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Green Chrome</title>
    <link rel="stylesheet" href="popup.css" />
  </head>
  <body>
    <main class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="emblem">G</div>
          <div>
            <h1>Green Chrome</h1>
            <p class="subtitle">Escudo Material Privado</p>
          </div>
        </div>
        <span id="blocked-total" class="counter">0 bloqueados</span>
      </header>

      <section class="card">
        <label class="row">
          <div>
            <span class="title">Bloqueador de Anuncios</span>
            <span class="desc">Filtra banners, rastreadores y telemetría</span>
          </div>
          <input id="toggle-adblock" type="checkbox" checked />
        </label>

        <label class="row">
          <div>
            <span class="title">Modo Oscuro Forzado</span>
            <span class="desc">Tema oscuro Material en cualquier sitio</span>
          </div>
          <input id="toggle-dark" type="checkbox" checked />
        </label>

        <label class="row">
          <div>
            <span class="title">Inicio Auto-Incógnito</span>
            <span class="desc">Abre pestañas nuevas en modo incógnito</span>
          </div>
          <input id="toggle-incognito" type="checkbox" checked />
        </label>

        <label class="row">
          <div>
            <span class="title">Protección Anti-Huella</span>
            <span class="desc">Bloquea beacons y limpia parámetros UTM</span>
          </div>
          <input id="toggle-fp" type="checkbox" checked />
        </label>
      </section>

      <footer class="actions">
        <button id="btn-incognito" class="btn-primary">Abrir Ventana Incógnito</button>
        <button id="btn-shred" class="btn-tonal">Destruir Rastros Ahora</button>
      </footer>
      <p id="status-msg" class="status"></p>
    </main>
    <script src="popup.js"></script>
  </body>
</html>
`;

  const popupCss = `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  width: 360px;
  background: #0B120E;
  color: #E6ECE8;
  font-family: system-ui, -apple-system, sans-serif;
}
.shell { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
.topbar { display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 10px; }
.emblem {
  width: 34px; height: 34px; border-radius: 10px;
  background: #143324; color: #34D399; border: 1px solid #26382E;
  display: grid; place-items: center; font-weight: 700; font-size: 16px;
}
h1 { font-size: 15px; font-weight: 600; }
.subtitle { font-size: 11px; color: #93A69B; }
.counter { font-size: 12px; color: #34D399; font-variant-numeric: tabular-nums; }
.card {
  background: #111A15; border: 1px solid #26382E; border-radius: 16px;
  padding: 6px 14px; display: flex; flex-direction: column;
}
.row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 0; border-bottom: 1px solid #1E2E25; cursor: pointer;
}
.row:last-child { border-bottom: none; }
.title { display: block; font-size: 13px; font-weight: 500; }
.desc { display: block; font-size: 11px; color: #93A69B; margin-top: 2px; }
input[type="checkbox"] {
  width: 18px; height: 18px; accent-color: #22C55E; cursor: pointer;
}
.actions { display: flex; flex-direction: column; gap: 8px; }
button {
  width: 100%; border: none; border-radius: 12px; padding: 10px 14px;
  font-size: 13px; font-weight: 600; cursor: pointer;
}
.btn-primary { background: #22C55E; color: #052E16; }
.btn-tonal { background: #17231C; color: #E6ECE8; border: 1px solid #26382E; }
.status { font-size: 11px; color: #34D399; text-align: center; min-height: 14px; }
`;

  const popupJs = `const KEYS = ['adBlock', 'forcedDarkMode', 'autoIncognito', 'antiFingerprint', 'blockedCount'];

document.addEventListener('DOMContentLoaded', async () => {
  const data = await chrome.storage.local.get(KEYS);
  const elAd = document.getElementById('toggle-adblock');
  const elDark = document.getElementById('toggle-dark');
  const elInc = document.getElementById('toggle-incognito');
  const elFp = document.getElementById('toggle-fp');
  const elTotal = document.getElementById('blocked-total');
  const elStatus = document.getElementById('status-msg');

  elAd.checked = data.adBlock !== false;
  elDark.checked = data.forcedDarkMode !== false;
  elInc.checked = data.autoIncognito !== false;
  elFp.checked = data.antiFingerprint !== false;
  elTotal.textContent = \`\${data.blockedCount || 0} bloqueados\`;

  elAd.addEventListener('change', () => chrome.storage.local.set({ adBlock: elAd.checked }));
  elDark.addEventListener('change', () => chrome.storage.local.set({ forcedDarkMode: elDark.checked }));
  elInc.addEventListener('change', () => chrome.storage.local.set({ autoIncognito: elInc.checked }));
  elFp.addEventListener('change', () => chrome.storage.local.set({ antiFingerprint: elFp.checked }));

  document.getElementById('btn-incognito').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_INCOGNITO' });
  });

  document.getElementById('btn-shred').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'SHRED_TRACES' }, () => {
      elStatus.textContent = 'Cookies, caché e historial eliminados.';
      setTimeout(() => { elStatus.textContent = ''; }, 3000);
    });
  });
});
`;

  const readmeMd = `# Green Chrome — Extensión para Navegadores de Escritorio (Manifest V3)

Compatible con **Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi** y navegadores basados en Chromium.

## Instalación en 3 pasos
1. Descomprime este archivo ZIP en una carpeta permanente (ej. \`GreenChrome-Extension\`).
2. Abre \`chrome://extensions\` (o \`edge://extensions\` / \`brave://extensions\`) y activa **Modo desarrollador**.
3. Haz clic en **Cargar descomprimida** y selecciona la carpeta descomprimida.
4. *(Opcional recomendado)* Entra en **Detalles** de la extensión y activa **Permitir en modo incógnito** para habilitar la apertura automática en ventanas incógnito.
`;

  return [
    {
      path: 'manifest.json',
      language: 'json',
      description: 'Configuración Manifest V3 con permisos de red, incógnito y content scripts.',
      content: manifestJson,
    },
    {
      path: 'rules.json',
      language: 'json',
      description: 'Reglas declarativeNetRequest para bloquear anuncios, rastreadores y parámetros UTM.',
      content: buildExtensionRulesJson(),
    },
    {
      path: 'background.js',
      language: 'javascript',
      description: 'Service Worker para bloqueo de red, conteo en tiempo real y lanzamiento Auto-Incógnito.',
      content: backgroundJs,
    },
    {
      path: 'content.js',
      language: 'javascript',
      description: 'Inyector de Modo Oscuro Forzado, ocultación cosmética de anuncios y protección anti-huella.',
      content: contentJs,
    },
    {
      path: 'popup.html',
      language: 'html',
      description: 'Interfaz emergente Material Design 3 de la extensión.',
      content: popupHtml,
    },
    {
      path: 'popup.css',
      language: 'css',
      description: 'Estilos oscuros Material You en tonos verde esmeralda.',
      content: popupCss,
    },
    {
      path: 'popup.js',
      language: 'javascript',
      description: 'Controladores de estado de los escudos y limpieza de rastros.',
      content: popupJs,
    },
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Guía rápida de instalación en Chrome, Edge, Brave y Opera.',
      content: readmeMd,
    },
  ];
}
