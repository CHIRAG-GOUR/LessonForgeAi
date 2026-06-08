"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
  Auth 
} from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only attempt auth if Firebase is properly initialized (has API key)
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      setLoading(false);
      return;
    }

    // Dynamic import to avoid SSR issues with Firebase
    import('@/lib/firebase/config').then(({ auth }) => {
      if (!auth || typeof auth.onAuthStateChanged !== 'function') {
        setLoading(false);
        return;
      }
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setUser(user);
        setLoading(false);
      });
      return () => unsubscribe();
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const signInWithGoogle = async () => {
    const { auth } = await import('@/lib/firebase/config');
    if (!auth || typeof auth.signInWithPopup === 'undefined') return;
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    
    // Domain restriction check
    const email = result.user?.email || '';
    const isAllowedDomain = email.endsWith('@skillizee.io') || email.includes('cambridge');
    
    if (!isAllowedDomain) {
      await firebaseSignOut(auth);
      throw new Error('Access denied. Only @skillizee.io and Cambridge Court accounts are allowed.');
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    const { auth } = await import('@/lib/firebase/config');
    if (!auth || typeof auth.signInWithEmailAndPassword === 'undefined') return;
    
    if (email !== 'pa1@skillizee.io') {
      throw new Error('Access denied. Unauthorized email address.');
    }
    
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signOut = async () => {
    const { auth } = await import('@/lib/firebase/config');
    if (!auth || typeof auth.signOut === 'undefined') return;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
