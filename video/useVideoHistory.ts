import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '../auth/AuthProvider';
import { db, firebaseConfigured } from '../firebase/client';
import { normalizeTrack } from '../music/library';
import { VideoEntry } from './model';

const MAX_ENTRIES = 40;

function storageKey(uid?: string) {
  return `@laylay_video_history_v1:${uid || 'guest'}`;
}

function sanitizeEntries(raw: unknown): VideoEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(item => {
      const track = normalizeTrack(item);
      if (!track) return null;
      const position = typeof item.position === 'number' && Number.isFinite(item.position) ? Math.max(0, item.position) : 0;
      const duration = typeof item.duration === 'number' && Number.isFinite(item.duration) ? Math.max(0, item.duration) : 0;
      const updatedAt = typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : 0;
      return {
        ...track,
        position,
        duration,
        completed: Boolean(item.completed),
        updatedAt,
      };
    })
    .filter((entry): entry is VideoEntry => entry !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_ENTRIES);
}

export function useVideoHistory() {
  const { user } = useAuth();
  const uid = user?.uid;
  const cloud = Boolean(uid && firebaseConfigured && db);
  const key = storageKey(uid);

  const [entries, setEntries] = useState<VideoEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const latestRef = useRef<VideoEntry[]>([]);
  const activeKeyRef = useRef(key);
  activeKeyRef.current = key;

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError('');

    async function load() {
      let local: VideoEntry[] = [];
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          local = sanitizeEntries(JSON.parse(raw));
        }
      } catch {
        // Ignore invalid cache.
      }

      if (cancelled) return;
      latestRef.current = local;
      setEntries(local);

      if (cloud && uid && db) {
        try {
          const snap = await getDoc(doc(db, 'users', uid, 'app', 'videoHistory'));
          if (cancelled) return;
          if (snap.exists()) {
            const remote = sanitizeEntries(snap.data().entries);
            latestRef.current = remote;
            setEntries(remote);
            await AsyncStorage.setItem(key, JSON.stringify(remote)).catch(() => {});
          }
        } catch {
          if (!cancelled) {
            setError('Não foi possível sincronizar o histórico de vídeos.');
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
  }, [key, uid, cloud]);

  const persist = useCallback(
    async (next: VideoEntry[], targetKey: string, targetUid?: string) => {
      try {
        await AsyncStorage.setItem(targetKey, JSON.stringify(next));
        if (targetUid && firebaseConfigured && db) {
          await setDoc(doc(db, 'users', targetUid, 'app', 'videoHistory'), { entries: next });
        }
      } catch {
        if (activeKeyRef.current === targetKey) {
          setError('Não foi possível salvar o histórico de vídeos.');
        }
      }
    },
    [],
  );

  const save = useCallback(
    (entry: VideoEntry) => {
      const next = [entry, ...latestRef.current.filter(item => item.id !== entry.id)]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, MAX_ENTRIES);
      latestRef.current = next;
      setEntries(next);
      void persist(next, activeKeyRef.current, uid);
    },
    [persist, uid],
  );

  const remove = useCallback(
    (id: string) => {
      const next = latestRef.current.filter(item => item.id !== id);
      latestRef.current = next;
      setEntries(next);
      void persist(next, activeKeyRef.current, uid);
    },
    [persist, uid],
  );

  return {
    entries,
    ready,
    error,
    cloud,
    save,
    remove,
  };
}
