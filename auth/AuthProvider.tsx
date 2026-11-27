import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, firebaseConfigured } from '../firebase/client';

type AuthContextValue = {
  configured: boolean;
  loading: boolean;
  guest: boolean;
  user: User | null;
  name: string;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  rename: (name: string) => Promise<void>;
  enterGuest: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function authError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'E-mail inválido.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta com esse e-mail.';
    case 'auth/weak-password':
      return 'A senha precisa ter pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde um momento e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede.';
    case 'auth/requires-recent-login':
      return 'Por segurança, entre novamente na conta para concluir esta ação.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Não foi possível concluir a autenticação.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(firebaseConfigured);
  const [guest, setGuest] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, nextUser => {
      setUser(nextUser);
      setName(nextUser?.displayName?.trim() || '');
      if (nextUser) {
        setGuest(false);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function register(nextName: string, email: string, password: string) {
    if (!firebaseConfigured || !auth) {
      throw new Error('Firebase ainda não configurado.');
    }
    const cleanName = nextName.trim().slice(0, 40);
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName });
    }
    setUser(credential.user);
    setName(cleanName);
    setGuest(false);
  }

  async function login(email: string, password: string) {
    if (!firebaseConfigured || !auth) {
      throw new Error('Firebase ainda não configurado.');
    }
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    setUser(credential.user);
    setName(credential.user.displayName?.trim() || '');
    setGuest(false);
  }

  async function resetPassword(email: string) {
    if (!firebaseConfigured || !auth) {
      throw new Error('Firebase ainda não configurado.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }

  async function logout() {
    if (guest) {
      setGuest(false);
    }
    if (firebaseConfigured && auth && auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setName('');
  }

  async function rename(nextName: string) {
    const clean = nextName.trim().slice(0, 40);
    if (!clean) {
      throw new Error('Informe um nome válido.');
    }
    if (!firebaseConfigured || !auth || !auth.currentUser) {
      throw new Error('Nenhuma conta conectada.');
    }
    await updateProfile(auth.currentUser, { displayName: clean });
    setName(clean);
  }

  function enterGuest() {
    setGuest(true);
  }

  return (
    <AuthContext.Provider
      value={{
        configured: firebaseConfigured,
        loading,
        guest,
        user,
        name,
        register,
        login,
        resetPassword,
        logout,
        rename,
        enterGuest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
