export type Track = {
  id: string;
  title: string;
  channel: string;
};

export type Playlist = {
  id: string;
  name: string;
  tracks: Track[];
};

export type MusicLibrary = {
  favorites: Track[];
  playlists: Playlist[];
};

export type Playback = {
  current: Track | null;
  upcoming: Track[];
  history: Track[];
};

export type RepeatMode = 'off' | 'all' | 'one';

export const EMPTY_LIBRARY: MusicLibrary = {
  favorites: [],
  playlists: [],
};

export const EMPTY_PLAYBACK: Playback = {
  current: null,
  upcoming: [],
  history: [],
};

export const LIMITS = {
  favorites: 200,
  playlists: 30,
  playlistTracks: 100,
} as const;

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function imageFor(track: Track): string {
  return `https://i.ytimg.com/vi/${track.id}/mqdefault.jpg`;
}

export function getYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] || null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      candidate = url.searchParams.get('v');
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
        candidate = parts[1];
      }
    }
  }

  return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
}

export function decodeYoutubeTitle(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    });
}

export function normalizeTrack(raw: {
  id?: unknown;
  title?: unknown;
  channel?: unknown;
}): Track | null {
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!YOUTUBE_ID_PATTERN.test(id)) {
    return null;
  }
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim().slice(0, 180)
      : 'Vídeo do YouTube';
  const channel =
    typeof raw.channel === 'string' && raw.channel.trim()
      ? raw.channel.trim().slice(0, 100)
      : 'YouTube';
  return { id, title, channel };
}

export function toggleFavorite(library: MusicLibrary, track: Track): MusicLibrary {
  const exists = library.favorites.some(t => t.id === track.id);
  if (exists) {
    return {
      ...library,
      favorites: library.favorites.filter(t => t.id !== track.id),
    };
  }
  if (library.favorites.length >= LIMITS.favorites) {
    return library;
  }
  return {
    ...library,
    favorites: [track, ...library.favorites],
  };
}

export function createPlaylist(library: MusicLibrary, name: string, id: string): MusicLibrary {
  const cleanName = name.trim().slice(0, 40);
  if (!cleanName || library.playlists.length >= LIMITS.playlists) {
    return library;
  }
  return {
    ...library,
    playlists: [...library.playlists, { id, name: cleanName, tracks: [] }],
  };
}

export function renamePlaylist(library: MusicLibrary, id: string, name: string): MusicLibrary {
  const cleanName = name.trim().slice(0, 40);
  if (!cleanName) return library;
  return {
    ...library,
    playlists: library.playlists.map(p => (p.id === id ? { ...p, name: cleanName } : p)),
  };
}

export function deletePlaylist(library: MusicLibrary, id: string): MusicLibrary {
  return {
    ...library,
    playlists: library.playlists.filter(p => p.id !== id),
  };
}

export function addToPlaylist(library: MusicLibrary, id: string, track: Track): MusicLibrary {
  return {
    ...library,
    playlists: library.playlists.map(p => {
      if (p.id !== id) return p;
      if (p.tracks.some(t => t.id === track.id)) return p;
      if (p.tracks.length >= LIMITS.playlistTracks) return p;
      return { ...p, tracks: [...p.tracks, track] };
    }),
  };
}

export function removeFromPlaylist(
  library: MusicLibrary,
  id: string,
  trackId: string,
): MusicLibrary {
  return {
    ...library,
    playlists: library.playlists.map(p =>
      p.id === id ? { ...p, tracks: p.tracks.filter(t => t.id !== trackId) } : p,
    ),
  };
}

export function startPlayback(track: Track, list: Track[] = [track]): Playback {
  const index = list.findIndex(item => item.id === track.id);
  if (index === -1) {
    return {
      current: track,
      upcoming: [],
      history: [],
    };
  }
  return {
    current: list[index],
    upcoming: list.slice(index + 1),
    history: list.slice(0, index),
  };
}

export function enqueue(playback: Playback, track: Track): Playback {
  if (!playback.current) {
    return startPlayback(track);
  }
  return {
    ...playback,
    upcoming: [...playback.upcoming, track],
  };
}

export function nextPlayback(
  playback: Playback,
  repeat: RepeatMode,
  shuffle: boolean,
  random: number,
): Playback {
  if (!playback.current) {
    return playback;
  }

  if (playback.upcoming.length > 0) {
    const clampedRandom = Math.max(0, Math.min(0.999999, random));
    const pickIndex = shuffle ? Math.floor(clampedRandom * playback.upcoming.length) : 0;
    const nextTrack = playback.upcoming[pickIndex];
    const remaining = playback.upcoming.filter((_, i) => i !== pickIndex);
    return {
      current: nextTrack,
      upcoming: remaining,
      history: [...playback.history, playback.current],
    };
  }

  if (repeat === 'all') {
    const cycle = [...playback.history, playback.current];
    if (cycle.length <= 1) {
      return playback;
    }
    if (shuffle) {
      const clampedRandom = Math.max(0, Math.min(0.999999, random));
      const pickIndex = Math.floor(clampedRandom * cycle.length);
      return {
        current: cycle[pickIndex],
        upcoming: cycle.filter((_, i) => i !== pickIndex),
        history: [],
      };
    }
    return {
      current: cycle[0],
      upcoming: cycle.slice(1),
      history: [],
    };
  }

  return playback;
}

export function previousPlayback(playback: Playback): Playback {
  if (!playback.current || playback.history.length === 0) {
    return playback;
  }
  const previous = playback.history[playback.history.length - 1];
  return {
    current: previous,
    upcoming: [playback.current, ...playback.upcoming],
    history: playback.history.slice(0, -1),
  };
}

export function removeUpcoming(playback: Playback, index: number): Playback {
  if (index < 0 || index >= playback.upcoming.length) {
    return playback;
  }
  return {
    ...playback,
    upcoming: playback.upcoming.filter((_, i) => i !== index),
  };
}

export function moveUpcoming(playback: Playback, from: number, to: number): Playback {
  if (
    from < 0 ||
    to < 0 ||
    from >= playback.upcoming.length ||
    to >= playback.upcoming.length ||
    from === to
  ) {
    return playback;
  }
  const next = playback.upcoming.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return {
    ...playback,
    upcoming: next,
  };
}
