import { VideoSource } from 'expo-video';
import { normalizeUrl } from '../settings/preferences';
import { DesktopVideo } from '../video/model';

export function secureDesktopOrigin(origin: string): string {
  let normalized: string;
  try {
    normalized = normalizeUrl(origin);
  } catch {
    throw new Error('Endereço do desktop inválido. Revise em Configurações.');
  }

  if (!normalized) {
    throw new Error('Configure o endereço do desktop em Configurações.');
  }

  return normalized;
}

export async function listDesktopVideos(
  origin: string,
  token: string,
): Promise<DesktopVideo[]> {
  const base = secureDesktopOrigin(origin);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${base}/videos`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Sessão não autorizada pelo desktop.');
      }
      throw new Error(`Não foi possível listar vídeos (${response.status}).`);
    }

    const data = await response.json();
    const list = Array.isArray(data)
      ? data
      : Array.isArray((data as { videos?: unknown }).videos)
        ? (data as { videos: unknown[] }).videos
        : [];

    return list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map(item => ({
        id: String(item.id || '').trim(),
        title: String(item.title || item.name || 'Vídeo sem título').trim(),
        duration: typeof item.duration === 'number' ? item.duration : undefined,
      }))
      .filter(item => item.id.length > 0);
  } finally {
    clearTimeout(timeout);
  }
}

export function desktopVideoSource(
  origin: string,
  videoId: string,
  token: string,
): VideoSource {
  const base = secureDesktopOrigin(origin);
  return {
    uri: `${base}/videos/${encodeURIComponent(videoId)}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}
