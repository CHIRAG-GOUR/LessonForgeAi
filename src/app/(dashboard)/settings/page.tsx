"use client";

import { useAuth } from '@/lib/firebase/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut, User, Shield, Zap } from 'lucide-react';

export default function SettingsPage() {
  const { user, signOut } = useAuth();

  return (
    <div className="p-8 max-w-3xl mx-auto">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
            <Zap className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Plan</p>
              <p className="text-xs text-slate-500">Free Tier</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
            <Shield className="w-5 h-5 text-green-500" />
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Model</p>
              <p className="text-xs text-slate-500">Gemini 2.5 Flash</p>
            </div>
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
