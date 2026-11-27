export const tabs = ['Chat', 'Música', 'Casa', 'Vídeos', 'Config'] as const;

export type TabName = (typeof tabs)[number];
export type TextSize = 'small' | 'normal' | 'large';

export type Preferences = {
  name: string;
  textSize: TextSize;
  showTimestamps: boolean;
  showMascot: boolean;
  startTab: TabName;
  desktopUrl: string;
};

export const DEFAULT_PREFERENCES: Preferences = {
  name: '',
  textSize: 'normal',
  showTimestamps: true,
  showMascot: true,
  startTab: 'Chat',
  desktopUrl: '',
};

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) {
    return true;
  }
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) {
    return true;
  }
  const match172 = /^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(host);
  if (match172) {
    const second = Number(match172[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  if (/\s/.test(trimmed)) {
    throw new Error('URL inválida.');
  }
  const url = new URL(trimmed);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('URL inválida.');
  }
  if (url.pathname !== '/' && url.pathname !== '') {
    throw new Error('URL inválida.');
  }
  const isHttps = url.protocol === 'https:';
  const isLocalHttp = url.protocol === 'http:' && isLocalHostname(url.hostname);
  if (!isHttps && !isLocalHttp) {
    throw new Error('URL inválida.');
  }
  return url.origin;
}

export function sanitizePreferences(raw: unknown): Preferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  const textSize: TextSize =
    obj.textSize === 'small' || obj.textSize === 'normal' || obj.textSize === 'large'
      ? obj.textSize
      : DEFAULT_PREFERENCES.textSize;

  const startTab: TabName = tabs.includes(obj.startTab as TabName)
    ? (obj.startTab as TabName)
    : DEFAULT_PREFERENCES.startTab;

  let desktopUrl = '';
  if (typeof obj.desktopUrl === 'string' && obj.desktopUrl.trim()) {
    try {
      desktopUrl = normalizeUrl(obj.desktopUrl);
    } catch {
      desktopUrl = '';
    }
  }

  return {
    name: typeof obj.name === 'string' ? obj.name.trim().slice(0, 40) : '',
    textSize,
    showTimestamps:
      typeof obj.showTimestamps === 'boolean'
        ? obj.showTimestamps
        : DEFAULT_PREFERENCES.showTimestamps,
    showMascot:
      typeof obj.showMascot === 'boolean' ? obj.showMascot : DEFAULT_PREFERENCES.showMascot,
    startTab,
    desktopUrl,
  };
}
