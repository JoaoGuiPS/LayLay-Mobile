import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '../auth/AuthProvider';
import { db, firebaseConfigured } from '../firebase/client';
import {
  EMPTY_LIBRARY,
  LIMITS,
  MusicLibrary,
  Playlist,
  Track,
  normalizeTrack,
} from './library';

function storageKey(uid?: string) {
  return `@laylay_music_library_v1:${uid || 'guest'}`;
}

function sanitizeLibrary(raw: unknown): MusicLibrary {
  if (!raw || typeof raw !== 'object') {
    return EMPTY_LIBRARY;
  }
  const obj = raw as Record<string, unknown>;
  const favorites: Track[] = (Array.isArray(obj.favorites) ? obj.favorites : [])
    .map(item =>
      item && typeof item === 'object'
        ? normalizeTrack(item as Record<string, unknown>)
        : null,
    )
    .filter((t): t is Track => t !== null)
    .slice(0, LIMITS.favorites);

  const playlists: Playlist[] = (Array.isArray(obj.playlists) ? obj.playlists : [])
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
    .map(p => {
      const id = typeof p.id === 'string' ? p.id.trim() : '';
      const name = typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '';
      const tracks = (Array.isArray(p.tracks) ? p.tracks : [])
        .map(t =>
          t && typeof t === 'object' ? normalizeTrack(t as Record<string, unknown>) : null,
        )
        .filter((t): t is Track => t !== null)
        .slice(0, LIMITS.playlistTracks);
      return id && name ? { id, name, tracks } : null;
    })
    .filter((p): p is Playlist => p !== null)
    .slice(0, LIMITS.playlists);

  return { favorites, playlists };
}

export function useMusicLibrary() {
  const { user } = useAuth();
  const uid = user?.uid;
  const cloudEnabled = Boolean(uid && firebaseConfigured && db);
  const key = storageKey(uid);

  const [library, setLibrary] = useState<MusicLibrary>(EMPTY_LIBRARY);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const latestRef = useRef<MusicLibrary>(EMPTY_LIBRARY);
  const activeKeyRef = useRef(key);
  activeKeyRef.current = key;

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError('');

    async function load() {
      let local = EMPTY_LIBRARY;
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          local = sanitizeLibrary(JSON.parse(raw));
        }
      } catch {
        // Ignore corrupt local cache and keep empty fallback.
      }

      if (cancelled) return;
      latestRef.current = local;
      setLibrary(local);

      if (cloudEnabled && uid && db) {
        try {
          const snap = await getDoc(doc(db, 'users', uid, 'app', 'music'));
          if (cancelled) return;
          if (snap.exists()) {
            const remote = sanitizeLibrary(snap.data());
            latestRef.current = remote;
            setLibrary(remote);
            await AsyncStorage.setItem(key, JSON.stringify(remote)).catch(() => {});
          }
        } catch {
          if (!cancelled) {
            setError('Não foi possível sincronizar a biblioteca com o Firebase.');
          }
        }
      }

      if (!cancelled) {
        setReady(true);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [key, uid, cloudEnabled, reloadTick]);

  const persist = useCallback(
    async (next: MusicLibrary, targetKey: string, targetUid?: string) => {
      setSaving(true);
      setError('');
      try {
        await AsyncStorage.setItem(targetKey, JSON.stringify(next));
        if (targetUid && firebaseConfigured && db) {
          await setDoc(doc(db, 'users', targetUid, 'app', 'music'), next);
        }
      } catch {
        if (activeKeyRef.current === targetKey) {
          setError('Não foi possível salvar suas alterações na biblioteca.');
        }
      } finally {
        if (activeKeyRef.current === targetKey) {
          setSaving(false);
        }
      }
    },
    [],
  );

  const change = useCallback(
    (updater: (prev: MusicLibrary) => MusicLibrary) => {
      const next = sanitizeLibrary(updater(latestRef.current));
      latestRef.current = next;
      setLibrary(next);
      void persist(next, activeKeyRef.current, uid);
    },
    [persist, uid],
  );

  const retry = useCallback(() => {
    if (error) {
      void persist(latestRef.current, activeKeyRef.current, uid);
    } else {
      setReloadTick(n => n + 1);
    }
  }, [error, persist, uid]);

  return {
    library,
    ready,
    saving,
    error,
    change,
    retry,
    cloudEnabled,
  };
}
