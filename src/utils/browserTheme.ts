export type BrowserThemeId =
  | 'green'
  | 'blue'
  | 'purple'
  | 'red'
  | 'amber'
  | 'cyan'
  | 'pink'
  | 'custom';

export interface BrowserThemePreset {
  id: Exclude<BrowserThemeId, 'custom'>;
  name: string;
  hex: string;
}

export const BROWSER_THEMES: readonly BrowserThemePreset[] = [
  { id: 'green', name: 'Verde Clásico', hex: '#16A34A' },
  { id: 'blue', name: 'Azul Cobalto', hex: '#2563EB' },
  { id: 'purple', name: 'Violeta Cósmico', hex: '#7C3AED' },
  { id: 'red', name: 'Rojo Carmesí', hex: '#DC2626' },
  { id: 'amber', name: 'Ámbar Dorado', hex: '#D97706' },
  { id: 'cyan', name: 'Cian Oceánico', hex: '#0891B2' },
  { id: 'pink', name: 'Rosa Neón', hex: '#DB2777' },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [22, 163, 74];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + hn / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function resolveThemeHex(themeId: BrowserThemeId, customHex: string): string {
  if (themeId === 'custom') {
    return /^#[0-9a-f]{6}$/i.test(customHex) ? customHex.toUpperCase() : '#16A34A';
  }
  return BROWSER_THEMES.find((t) => t.id === themeId)?.hex || '#16A34A';
}

export function applyBrowserTheme(
  themeId: BrowserThemeId,
  customHex: string,
  isDark: boolean
): void {
  const baseHex = resolveThemeHex(themeId, customHex);
  const [r, g, b] = parseHex(baseHex);
  const [h, rawS, rawL] = rgbToHsl(r, g, b);
  const s = Math.max(24, rawS);
  const surfaceSat = clamp(Math.round(s * 0.28), 6, 22);

  let vars: Record<string, string>;

  if (isDark) {
    const accentSolid = hslToHex(h, clamp(s, 55, 92), clamp(rawL < 45 ? 54 : rawL, 48, 64));
    const onSolid = relativeLuminance(accentSolid) > 0.36 ? '#07100B' : '#FFFFFF';
    vars = {
      '--gc-surface-0': hslToHex(h, surfaceSat, 6),
      '--gc-surface-1': hslToHex(h, surfaceSat, 9),
      '--gc-surface-2': hslToHex(h, surfaceSat, 12),
      '--gc-surface-3': hslToHex(h, surfaceSat, 16),
      '--gc-border': hslToHex(h, surfaceSat, 20),
      '--gc-text': hslToHex(h, 12, 92),
      '--gc-text-muted': hslToHex(h, 10, 64),
      '--gc-accent': hslToHex(h, clamp(s + 6, 62, 95), 65),
      '--gc-accent-solid': accentSolid,
      '--gc-accent-on-solid': onSolid,
      '--gc-accent-tonal': hslToHex(h, clamp(Math.round(s * 0.6), 24, 52), 16),
      '--gc-accent-on-tonal': hslToHex(h, clamp(s, 60, 92), 82),
    };
  } else {
    const accentSolid = hslToHex(h, clamp(s, 55, 92), clamp(rawL, 36, 48));
    const onSolid = relativeLuminance(accentSolid) > 0.42 ? '#0F1A14' : '#FFFFFF';
    vars = {
      '--gc-surface-0': hslToHex(h, surfaceSat, 96),
      '--gc-surface-1': '#FFFFFF',
      '--gc-surface-2': hslToHex(h, surfaceSat, 93),
      '--gc-surface-3': hslToHex(h, surfaceSat, 89),
      '--gc-border': hslToHex(h, surfaceSat, 83),
      '--gc-text': hslToHex(h, 18, 9),
      '--gc-text-muted': hslToHex(h, 12, 36),
      '--gc-accent': hslToHex(h, clamp(s, 62, 92), 37),
      '--gc-accent-solid': accentSolid,
      '--gc-accent-on-solid': onSolid,
      '--gc-accent-tonal': hslToHex(h, clamp(s, 55, 88), 91),
      '--gc-accent-on-tonal': hslToHex(h, clamp(s, 55, 88), 22),
    };
  }

  const root = document.documentElement;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}
