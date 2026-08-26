"use client";

import { useState, useEffect } from 'react';
import { MAX_LOGO_BYTES } from '@/lib/export/branding';
import { useAuth } from '@/lib/firebase/AuthContext';
import { Button } from '@/components/ui/button';
import { 
  LogOut, User, Sparkles, CheckCircle2, ShieldCheck, 
  Settings as SettingsIcon, GraduationCap, BookOpen, Layers,
  Save, AlertCircle
} from 'lucide-react';
import { getUserProfile, setUserProfile } from '@/data/users';

export default function SettingsPage() {
  const { user, userData, signOut } = useAuth();
  const [preContext, setPreContext] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [classesTaught, setClassesTaught] = useState('');
  // Printed on every exported document. The crest is kept as a data URI so an export needs no
  // network fetch — the same reason diagrams are inlined.
  const [schoolName, setSchoolName] = useState('');
  // The school's board. Sets the default for every tool; a teacher can still switch
  // per generation from the dropdown on the form.
  const [board, setBoard] = useState('CBSE');
  const [schoolLogo, setSchoolLogo] = useState('');
  const [logoError, setLogoError] = useState('');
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
          setSchoolName(data.schoolName || '');
          setSchoolLogo(data.schoolLogo || '');
          setBoard(data.board || 'CBSE');
          return;
        }
        try {
          const data = await getUserProfile(user.uid);
          if (data) {
            setPreContext(data.preContext || '');
            setTeacherName(data.teacherName || data.name || '');
            setClassesTaught(data.classesTaught || '');
            setSchoolName((data.schoolName as string) || '');
            setSchoolLogo((data.schoolLogo as string) || '');
            setBoard((data.board as string) || 'CBSE');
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
      localStorage.setItem('mock_admin_settings', JSON.stringify({ preContext, teacherName, classesTaught, schoolName, schoolLogo, board }));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      setIsSaving(false);
      return;
    }

    try {
      await setUserProfile(user.uid, {
        preContext,
        teacherName,
        name: teacherName,
        classesTaught,
        schoolName,
        schoolLogo,
        board
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error("Failed to save context", e);
    } finally {
      setIsSaving(false);
    }
  };

  const displayName = teacherName || userData?.teacherName || userData?.name || user?.displayName || 'Educator';
  const roleName = userData?.role || 'Teacher';

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar space-y-6">
      
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-teal-600" />
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profile & Pedagogical Settings
          </h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Customize your educator profile and pedagogical defaults for AI lesson generation.
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="avatar" className="w-14 h-14 rounded-2xl border border-slate-200 dark:border-slate-700 object-cover" />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center font-bold text-xl shadow-xs">
                {displayName[0]?.toUpperCase() || 'E'}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-bold text-slate-900 dark:text-white">{displayName}</p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 uppercase">
                  {roleName}
                </span>
                {userData?.isVerified !== false && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{user?.email || 'Not signed in'}</p>
            </div>
          </div>
        </div>

        {/* AI Pre-Context Form */}
        <div className="border-t border-slate-100 dark:border-slate-800/80 pt-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              AI Pedagogical Pre-Context
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            These preferences are automatically fed into the AI when crafting your lesson plans, assessments, and worksheets.
          </p>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Educator / Teacher Name
                </label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="e.g. Dr. Sarah Jenkins"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Classes & Subjects Taught
                </label>
                <input
                  type="text"
                  value={classesTaught}
                  onChange={(e) => setClassesTaught(e.target.value)}
                  placeholder="e.g. 8th Grade Science, 9th Grade Physics"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Curriculum Board
                </label>
                <select
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                >
                  <option value="CBSE">CBSE / NCERT</option>
                  <option value="IB">IB (MYP / DP)</option>
                </select>
                <p className="mt-1 text-[10px] text-slate-400">
                  Anchors generated material to this curriculum. Switchable per generation.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  School Name
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Cambridge Court High School"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                />
                <p className="mt-1 text-[10px] text-slate-400">Printed on every PDF and Word export.</p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  School Crest / Logo
                </label>
                <div className="flex items-center gap-3">
                  {schoolLogo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={schoolLogo} alt="School crest preview" className="h-11 w-11 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1" />
                  )}
                  <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-center text-[11px] font-bold text-slate-500 hover:border-teal-400 hover:text-teal-700 transition-colors">
                    {schoolLogo ? 'Replace image' : 'Upload an image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setLogoError('');
                        const reader = new FileReader();
                        reader.onload = () => {
                          const result = String(reader.result || '');
                          // Every export embeds this, so an oversized crest would bloat every
                          // file a teacher sends out.
                          if (result.length > MAX_LOGO_BYTES) {
                            setLogoError('That image is too large — please use one under 300 KB.');
                            return;
                          }
                          setSchoolLogo(result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {schoolLogo && (
                    <button
                      type="button"
                      onClick={() => setSchoolLogo('')}
                      className="text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {logoError && <p className="mt-1 text-[10px] font-bold text-rose-500">{logoError}</p>}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Teaching Style & Curriculum Preferences
              </label>
              <textarea
                value={preContext}
                onChange={(e) => setPreContext(e.target.value)}
                rows={4}
                placeholder="e.g. Inquiry-driven approach with frequent hands-on laboratory activities, formative exit tickets, and differentiated scaffolds for varied learning levels..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs resize-y"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button 
                onClick={handleSaveContext} 
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Preferences'}</span>
              </button>

              {saveSuccess && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 animate-in fade-in">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Preferences saved!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Session & Security</h2>
          <p className="text-xs text-slate-400 mt-0.5">End your current session across this device.</p>
        </div>
        <button 
          onClick={signOut}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 text-red-600 dark:text-red-300 transition-colors shadow-2xs shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );
}
