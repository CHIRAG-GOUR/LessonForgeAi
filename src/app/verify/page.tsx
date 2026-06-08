"use client";

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { db } from '@/lib/firebase/config';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import Link from 'next/link';

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your account...');

  useEffect(() => {
    const verifyAccount = async () => {
      const uid = searchParams.get('uid');
      const token = searchParams.get('token');

      if (!uid || !token) {
        setStatus('error');
        setMessage('Invalid verification link. Missing parameters.');
        return;
      }

      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          setStatus('error');
          setMessage('Account not found.');
          return;
        }

        const userData = userSnap.data();

        if (userData.isVerified) {
          setStatus('success');
          setMessage('Your account is already verified! You can now log in.');
          return;
        }

        if (userData.verificationToken !== token) {
          setStatus('error');
          setMessage('Invalid or expired verification token.');
          return;
        }

        // Update verification status
        await updateDoc(userRef, {
          isVerified: true,
          verificationToken: null // Clear token
        });

        setStatus('success');
        setMessage('Your account has been successfully verified! Welcome aboard.');
      } catch (err: any) {
        console.error('Verification error:', err);
        setStatus('error');
        setMessage('An error occurred during verification. Please try again.');
      }
    };

    verifyAccount();
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-100 text-center">
        {status === 'loading' && (
          <div className="animate-pulse space-y-4">
            <div className="h-12 w-12 bg-indigo-100 rounded-full mx-auto"></div>
            <h2 className="text-xl font-semibold text-slate-800">Verifying...</h2>
            <p className="text-slate-500">{message}</p>
          </div>
        )}
        
        {status === 'success' && (
          <div className="space-y-6">
            <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full mx-auto flex items-center justify-center">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Account Verified!</h2>
            <p className="text-slate-600">{message}</p>
            <Link href="/login" className="inline-block w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">
              Go to Login
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-6">
            <div className="h-16 w-16 bg-red-100 text-red-600 rounded-full mx-auto flex items-center justify-center">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Verification Failed</h2>
            <p className="text-red-600">{message}</p>
            <Link href="/login" className="inline-block w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors">
              Return to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
