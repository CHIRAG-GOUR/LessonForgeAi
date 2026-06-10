"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut, User } from 'lucide-react';
import { db } from '@/lib/firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const [preContext, setPreContext] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [classesTaught, setClassesTaught] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (user?.uid) {
      const fetchContext = async () => {
        if (user.uid === 'hardcoded-admin') {
          const data = JSON.parse(localStorage.getItem('mock_admin_settings') || '{}');
          setPreContext(data.preContext || '');
          setTeacherName(data.teacherName || '');
          setClassesTaught(data.classesTaught || '');
          return;
        }
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setPreContext(data.preContext || '');
            setTeacherName(data.teacherName || '');
            setClassesTaught(data.classesTaught || '');
          }
        } catch (e) {
          console.error("Failed to load context", e);
        }
      };
      fetchContext();
    }
  }, [user]);

  const handleSaveContext = async () => {
    if (!user?.uid) return;
    setIsSaving(true);
    
    if (user.uid === 'hardcoded-admin') {
      localStorage.setItem('mock_admin_settings', JSON.stringify({ preContext, teacherName, classesTaught }));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      setIsSaving(false);
      return;
    }

    try {
      await setDoc(doc(db, 'users', user.uid), { 
        preContext,
        teacherName,
        classesTaught 
      }, { merge: true });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error("Failed to save context", e);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto h-full overflow-y-auto custom-scrollbar">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account and preferences.</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <div className="flex items-center gap-4 mb-6">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="avatar" className="w-14 h-14 rounded-full" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <User className="w-7 h-7 text-blue-600" />
            </div>
          )}
          <div>
            <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{user?.displayName || 'Educator'}</p>
            <p className="text-sm text-slate-500">{user?.email || 'Not signed in'}</p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-6">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">Teacher Pre-Context</h2>
          <p className="text-sm text-slate-500 mb-6">Add details about the classes and subjects you teach. This will be automatically included as context for the AI when generating lesson plans.</p>
          
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Teacher Name</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="e.g. Mr. Smith"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Which Classes Do You Teach In?</label>
              <input
                type="text"
                value={classesTaught}
                onChange={(e) => setClassesTaught(e.target.value)}
                placeholder="e.g. 10th Grade Science, 11th Grade Biology"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">General Teaching Pre-Context</label>
              <textarea
                value={preContext}
                onChange={(e) => setPreContext(e.target.value)}
                placeholder="e.g. My teaching style is interactive and focuses on hands-on experiments..."
                className="w-full min-h-[120px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-y"
              />
            </div>
            <Button 
              onClick={handleSaveContext} 
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isSaving ? 'Saving...' : 'Save Context'}
            </Button>
            {saveSuccess && <p className="text-sm text-green-600 font-medium">Context saved successfully!</p>}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Account Actions</h2>
        <Button 
          variant="destructive" 
          onClick={signOut}
          className="w-full sm:w-auto"
        >
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
    </div>
  );
}
