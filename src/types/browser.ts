export interface ShieldSettings {
  adBlock: boolean;
  forcedDarkMode: boolean;
  autoIncognito: boolean;
  antiFingerprint: boolean;
  httpsUpgrade: boolean;
}

export interface BlockedItem {
  domain: string;
  category: 'Anuncio' | 'Rastreador' | 'Píxel';
}

export interface SearchResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  displayUrl: string;
  mode:
    | 'newtab'
    | 'web'
    | 'search'
    | 'extension'
    | 'error'
    | 'game-ball'
    | 'game-xo'
    | 'fractals'
    | 'journal'
    | 'morse'
    | 'pi'
    | 'roblox'
    | 'ball-clone'
    | 'settings';
  isLoading: boolean;
  html: string;
  errorMessage?: string;
  blockedByOrigin?: boolean;
  blockedAds: number;
  blockedTrackers: number;
  strippedParams: string[];
  blockedItems: BlockedItem[];
  searchQuery?: string;
  searchEngine?: string;
  searchResults?: SearchResultItem[];
  history: string[];
  historyIndex: number;
}

export interface SessionStats {
  totalAdsBlocked: number;
  totalTrackersBlocked: number;
  totalParamsStripped: number;
  pagesVisited: number;
  sessionStartedAt: number;
}
