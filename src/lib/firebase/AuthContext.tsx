"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithRedirect, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User 
} from 'firebase/auth';
import { toolsConfig } from '@/config/tools';

interface AuthContextType {
  user: User | null;
  userData: { role: string; allowedTools: string[]; isVerified?: boolean; name?: string; teacherName?: string } | null;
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

const ADMIN_EMAILS = [
  'pa1@skillizee.io',
  'pa2@skillizee.io',
  'aarna@cambridgecourtgroup.com',
  'tech@skillizee.io',
  'pm@skillizee.io'
];

const createMockAdminUser = (email: string): User => ({
  uid: 'hardcoded-admin',
  email: email || 'pa1@skillizee.io',
  displayName: 'LessonForge Admin',
  photoURL: null,
  emailVerified: true,
  isAnonymous: false,
  metadata: { creationTime: new Date().toISOString() },
  providerData: [],
  refreshToken: '',
  tenantId: null,
  delete: async () => {},
  getIdToken: async () => 'mock-admin-token-bypass',
  getIdTokenResult: async () => ({
    token: 'mock-admin-token-bypass',
    authTime: '',
    issuedAtTime: '',
    expirationTime: '',
    signInProvider: null,
    signInSecondFactor: null,
    claims: { admin: true }
  }),
  reload: async () => {},
  toJSON: () => ({})
} as unknown as User);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<{ role: string; allowedTools: string[]; isVerified?: boolean; name?: string; teacherName?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved mock session in localStorage first
    if (typeof window !== 'undefined') {
      const savedMockUser = localStorage.getItem('mock_active_user');
      if (savedMockUser) {
        try {
          const parsed = JSON.parse(savedMockUser);
          // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setUser(createMockAdminUser(parsed.email));
          setUserData({ 
            role: parsed.role === 'superadmin' ? 'admin' : (parsed.role || 'admin'), 
            allowedTools: toolsConfig.map(t => t.id), 
            isVerified: true,
            name: parsed.name,
            teacherName: parsed.teacherName
          });
          setLoading(false);
          return;
        } catch { /* continue */ }
      }
    }

    // Dynamic import to avoid SSR issues with Firebase
    import('@/lib/firebase/config').then(({ auth }) => {
      if (!auth || !auth.onAuthStateChanged) {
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
            let data: any = null;
            try {
              data = await res.json();
            } catch {
              throw new Error(`Server responded with status ${res.status}`);
            }

            if (res.ok && data?.allowed) {
              setUser(firebaseUser);
              setUserData({
                role: data.role === 'superadmin' ? 'admin' : data.role,
                allowedTools: data.allowedTools || [],
                isVerified: data.isVerified !== false,
                name: data.name,
                teacherName: data.teacherName
              });
            } else {
              // Not authorized
              alert(data?.error || 'You do not have access to this platform. Please contact the administrator.');
              await firebaseSignOut(auth);
              setUser(null);
              setUserData(null);
            }
          } catch (error: unknown) {
            console.error('Role verification failed:', error);
            // If admin email, allow fallback access
            if (firebaseUser.email && ADMIN_EMAILS.includes(firebaseUser.email.toLowerCase())) {
              setUser(firebaseUser);
              setUserData({ role: 'admin', allowedTools: toolsConfig.map(t => t.id), isVerified: true });
            } else {
              alert('A server error occurred while verifying your role. Please try again.');
              await firebaseSignOut(auth);
              setUser(null);
              setUserData(null);
            }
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
    await signInWithRedirect(auth, provider);
  };

  const signInWithEmail = async (email: string, pass: string) => {
    const cleanEmail = email.toLowerCase().trim();

    try {
      const { auth } = await import('@/lib/firebase/config');
      if (auth && typeof auth.onAuthStateChanged === 'function') {
        await signInWithEmailAndPassword(auth, cleanEmail, pass);
        return;
      }
    } catch (e: unknown) {
      const firebaseErr = e as { code?: string; message?: string };
      console.warn('Firebase email sign-in error:', firebaseErr.code, firebaseErr.message);
      
      // Map Firebase error codes to user-friendly messages
      switch (firebaseErr.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        case 'auth/user-not-found':
          throw new Error('No account found with this email. Please register first or contact your administrator.');
        case 'auth/user-disabled':
          throw new Error('This account has been disabled. Please contact your administrator.');
        case 'auth/too-many-requests':
          throw new Error('Too many failed login attempts. Please try again later.');
        case 'auth/invalid-email':
          throw new Error('Invalid email address format.');
        default:
          throw new Error(firebaseErr.message || 'Authentication failed. Please try again.');
      }
    }

    throw new Error('Authentication service is not available. Please try again later.');
  };

  const registerWithEmail = async (email: string, pass: string, name: string) => {
    const { auth, db } = await import('@/lib/firebase/config');
    if (!auth || !db) return;
    
    const { createUserWithEmailAndPassword, updateProfile } = await import('firebase/auth');
    const { setUserProfile } = await import('@/data/users');

    const result = await createUserWithEmailAndPassword(auth, email, pass);
    const uid = result.user.uid;
    
    if (result.user && name) {
      try {
        await updateProfile(result.user, { displayName: name });
      } catch (e) {
        console.warn('Could not update Firebase displayName:', e);
      }
    }

    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    await setUserProfile(uid, {
      email,
      name,
      teacherName: name,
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
    if (typeof window !== 'undefined') {
      localStorage.removeItem('mock_active_user');
    }

    try {
      const { auth } = await import('@/lib/firebase/config');
      if (auth && typeof auth.signOut === 'function') {
        await firebaseSignOut(auth);
      }
    } catch { /* ignore */ }
  };

  return (
    <AuthContext.Provider value={{ user, userData, loading, signInWithGoogle, signInWithEmail, registerWithEmail, signOut, trackUsage }}>
      {children}
    </AuthContext.Provider>
  );
}
