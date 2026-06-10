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
  registerWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  registerWithEmail: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const HARDCODED_ADMIN = {
  uid: 'hardcoded-admin',
  email: 'pa1@skillizee.io',
  displayName: 'Skillizee Admin',
  photoURL: null,
  metadata: { creationTime: new Date().toISOString() }
} as unknown as User;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mockEmail = localStorage.getItem('mock_admin_auth');
      if (mockEmail) {
        setUser({ ...HARDCODED_ADMIN, email: mockEmail } as unknown as User);
        setLoading(false);
        return;
      }
    }

    // Only attempt auth if Firebase is properly initialized (has API key)
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      setLoading(false);
      return;
    }

    // Dynamic import to avoid SSR issues with Firebase
    import('@/lib/firebase/config').then(({ auth }) => {
      if (!auth) {
        setLoading(false);
        return;
      }
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          const email = firebaseUser.email || '';
          const isGoogleAllowedDomain = email.endsWith('@skillizee.io') || email.includes('cambridge');
          
          if (!isGoogleAllowedDomain) {
            const { db } = await import('@/lib/firebase/config');
            const { doc, getDoc } = await import('firebase/firestore');
            const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
            if (!userSnap.exists() || !userSnap.data()?.isVerified) {
              await firebaseSignOut(auth);
              setUser(null);
              setLoading(false);
              return;
            }
          }
          setUser(firebaseUser);
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const signInWithGoogle = async () => {
    const { auth } = await import('@/lib/firebase/config');
    if (!auth) return;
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
    const hardcodedAdmins = ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
    
    if (hardcodedAdmins.includes(email) && pass === '123456') {
      localStorage.setItem('mock_admin_auth', email);
      setUser({ ...HARDCODED_ADMIN, email } as unknown as User);
      return;
    }
    
    const { auth, db } = await import('@/lib/firebase/config');
    if (!auth || !db) return;
    
    const result = await signInWithEmailAndPassword(auth, email, pass);
    
    const { doc, getDoc } = await import('firebase/firestore');
    const userRef = doc(db, 'users', result.user.uid);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists() || !userSnap.data()?.isVerified) {
      await firebaseSignOut(auth);
      throw new Error('Please verify your email before logging in. Check your inbox.');
    }
  };

  const registerWithEmail = async (email: string, pass: string, name: string) => {
    const hardcodedAdmins = ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
    
    // If they attempt to "Create Account" using a hardcoded admin credential, bypass Firebase and mock login
    if (hardcodedAdmins.includes(email) && pass === '123456') {
      localStorage.setItem('mock_admin_auth', email);
      setUser({ ...HARDCODED_ADMIN, email, displayName: name } as unknown as User);
      return;
    }

    const isAllowedDomain = email.endsWith('@skillizee.io') || email.includes('cambridge');
    if (!isAllowedDomain && !hardcodedAdmins.includes(email)) {
      throw new Error('Registration denied. Only @skillizee.io and Cambridge Court accounts are allowed.');
    }

    const { auth, db } = await import('@/lib/firebase/config');
    if (!auth || !db) return;
    
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const { setDoc, doc } = await import('firebase/firestore');
    
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    const uid = result.user.uid;
    
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    await setDoc(doc(db, 'users', uid), {
      email,
      name,
      isVerified: false,
      verificationToken: token,
      createdAt: new Date().toISOString()
    });
    
    await firebaseSignOut(auth);
    
    await fetch('/api/auth/send-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, token, uid })
    });
  };

  const signOut = async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('mock_admin_auth');
    }
    setUser(null);

    const { auth } = await import('@/lib/firebase/config');
    if (!auth) return;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signInWithEmail, registerWithEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
