"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithRedirect, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
  Auth 
} from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  userData: { role: string, allowedTools: string[] } | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  trackUsage: (toolId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  registerWithEmail: async () => {},
  signOut: async () => {},
  trackUsage: async () => {},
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
  const [userData, setUserData] = useState<{ role: string, allowedTools: string[] } | null>(null);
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
      if (!auth) {
        setLoading(false);
        return;
      }
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          try {
            const token = await firebaseUser.getIdToken();
            const res = await fetch('/api/auth/verify-role', {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok && data.allowed) {
              setUser(firebaseUser);
              setUserData({ role: data.role, allowedTools: data.allowedTools || [] });
            } else {
              // Not authorized
              alert(data.error || 'You do not have access to this platform. Please contact the administrator.');
              await firebaseSignOut(auth);
              setUser(null);
              setUserData(null);
            }
          } catch (error: any) {
            console.error('Role verification failed:', error);
            alert('A server error occurred while verifying your role. Please try again or contact support.');
            await firebaseSignOut(auth);
            setUser(null);
            setUserData(null);
          }
        } else {
          setUser(null);
          setUserData(null);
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
    // Using signInWithRedirect instead of signInWithPopup to fix COOP issues
    await signInWithRedirect(auth, provider);
  };

  const signInWithEmail = async (email: string, pass: string) => {
    const { auth, db } = await import('@/lib/firebase/config');
    if (!auth || !db) return;
    
    const result = await signInWithEmailAndPassword(auth, email, pass);
  };

  const registerWithEmail = async (email: string, pass: string, name: string) => {
    const { auth, db } = await import('@/lib/firebase/config');
    if (!auth || !db) return;
    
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

  const trackUsage = async (toolId: string) => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      await fetch('/api/usage', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ toolId }),
      });
    } catch (e) {
      console.error('Failed to track usage:', e);
    }
  };

  const signOut = async () => {
    setUser(null);
    setUserData(null);

    const { auth } = await import('@/lib/firebase/config');
    if (!auth) return;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, userData, loading, signInWithGoogle, signInWithEmail, registerWithEmail, signOut, trackUsage }}>
      {children}
    </AuthContext.Provider>
  );
}
