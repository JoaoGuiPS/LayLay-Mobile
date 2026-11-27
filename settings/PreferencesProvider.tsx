import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../auth/AuthProvider';
import { DEFAULT_PREFERENCES, Preferences, sanitizePreferences } from './preferences';

type PreferencesContextValue = {
  preferences: Preferences;
  ready: boolean;
  saving: boolean;
  error: string;
  update: (patch: Partial<Preferences>) => void;
  reset: () => void;
  retry: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function storageKey(uid?: string) {
  return `@laylay_preferences_v1:${uid || 'guest'}`;
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const key = storageKey(user?.uid);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const latestRef = useRef<Preferences>(DEFAULT_PREFERENCES);
  const activeKeyRef = useRef(key);
  activeKeyRef.current = key;

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError('');

    AsyncStorage.getItem(key)
      .then(raw => {
        if (cancelled) return;
        const parsed = raw ? sanitizePreferences(JSON.parse(raw)) : { ...DEFAULT_PREFERENCES };
        latestRef.current = parsed;
        setPreferences(parsed);
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        latestRef.current = { ...DEFAULT_PREFERENCES };
        setPreferences({ ...DEFAULT_PREFERENCES });
        setError('Não foi possível ler suas preferências neste aparelho.');
        setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [key, reloadTick]);

  const persist = useCallback(async (next: Preferences, targetKey: string) => {
    setSaving(true);
    setError('');
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(next));
    } catch {
      if (activeKeyRef.current === targetKey) {
        setError('Não foi possível salvar as preferências neste aparelho.');
      }
    } finally {
      if (activeKeyRef.current === targetKey) {
        setSaving(false);
      }
    }
  }, []);

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      const next = sanitizePreferences({ ...latestRef.current, ...patch });
      latestRef.current = next;
      setPreferences(next);
      void persist(next, activeKeyRef.current);
    },
    [persist],
  );

  const reset = useCallback(() => {
    const next = { ...DEFAULT_PREFERENCES };
    latestRef.current = next;
    setPreferences(next);
    void persist(next, activeKeyRef.current);
  }, [persist]);

  const retry = useCallback(() => {
    if (error) {
      void persist(latestRef.current, activeKeyRef.current);
    } else {
      setReloadTick(n => n + 1);
    }
  }, [error, persist]);

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        ready,
        saving,
        error,
        update,
        reset,
        retry,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside PreferencesProvider.');
  }
  return ctx;
}
