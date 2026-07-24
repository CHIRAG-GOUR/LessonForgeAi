"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, UserPlus, Trash2, Mail, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { useRouter } from 'next/navigation';
import { toolsConfig } from '@/config/tools';

interface AdminUser {
  email: string;
  role: 'superadmin' | 'admin' | 'coordinator' | 'teacher';
  allowedTools?: string[];
  approvedUntil?: number | null;
  inviteSent?: boolean;
  teacherId?: string;
  name?: string;
  preContext?: string;
  defaultGrade?: string;
}

export default function AdminSettings() {
  const { user, loading } = useAuth();
  const router = useRouter();
  
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [usageStats, setUsageStats] = useState<Record<string, any>>({});
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin'|'coordinator'|'teacher'>('teacher');
  const [newTeacherId, setNewTeacherId] = useState('');
  const [newName, setNewName] = useState('');
  const [newPreContext, setNewPreContext] = useState('');
  const [newDefaultGrade, setNewDefaultGrade] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const fetchAdmins = async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/admins', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setAdmins(data.admins || []);
          setUsageStats(data.usageStats || {});
          setIsSuperAdmin(true);
        } else {
          setError(data.error || 'Failed to fetch admins');
          setAdmins([]);
          setUsageStats({});
          setIsSuperAdmin(false);
        }
      } catch (e) {
        console.error(e);
        setError('Failed to fetch admins');
        setAdmins([]);
        setIsSuperAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdmins();
  }, [user, loading, router]);

  if (loading || isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="text-center p-8 bg-white border border-slate-200 shadow-xl rounded-3xl max-w-md">
          <ShieldCheck className="h-16 w-16 text-rose-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Access Denied</h2>
          <p className="text-slate-500">Only Super Admins can view and manage role-based access.</p>
        </div>
      </div>
    );
  }

  const showMessage = (msg: string, isError = false) => {
    if (isError) {
      setError(msg);
      setTimeout(() => setError(''), 5000);
    } else {
      setSuccess(msg);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !user) return;
    
    setIsLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          email: newEmail.trim(), 
          role: newRole, 
          password: newPassword, 
          teacherId: newTeacherId.trim(), 
          name: newName.trim(),
          preContext: newPreContext.trim(),
          defaultGrade: newDefaultGrade.trim()
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add user');
      
      setAdmins(data.admins);
      setNewEmail('');
      setNewPassword('');
      setNewTeacherId('');
      setNewName('');
      setNewPreContext('');
      setNewDefaultGrade('');
      showMessage('User added successfully.');
    } catch (err: any) {
      showMessage(err.message, true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAdmin = async (email: string) => {
    if (!confirm(`Are you sure you want to remove ${email}?`)) return;
    if (!user) return;
    
    setIsLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'DELETE',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove user');
      
      setAdmins(data.admins);
      showMessage('User removed successfully.');
    } catch (err: any) {
      showMessage(err.message, true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateAccessDate = async (email: string, dateStr: string) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email, approvedUntil: dateStr || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update access date');
      
      setAdmins(data.admins);
      showMessage('Access date updated.');
    } catch (err: any) {
      showMessage(err.message, true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateContext = async (email: string, field: 'preContext'|'defaultGrade', value: string) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email, [field]: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update context');
      
      setAdmins(data.admins);
      showMessage('Teacher context updated.');
    } catch (err: any) {
      showMessage(err.message, true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleTool = async (email: string, toolId: string, currentTools: string[] = []) => {
    if (!user) return;
    setIsLoading(true);
    
    const newTools = currentTools.includes(toolId) 
      ? currentTools.filter(id => id !== toolId)
      : [...currentTools, toolId];

    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email, allowedTools: newTools }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update tools');
      
      setAdmins(data.admins);
      showMessage('Tool access updated.');
    } catch (err: any) {
      showMessage(err.message, true);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-10">
          <ShieldCheck className="h-10 w-10 text-indigo-600" />
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Access Management</h1>
            <p className="text-slate-500 font-medium mt-1">Manage teachers, administrators, and invitations.</p>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="font-medium">{error}</p>
            </motion.div>
          )}
          {success && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 flex-shrink-0" />
              <p className="font-medium">{success}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-8">
          
          {/* Admins Panel */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 relative overflow-hidden group">
            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 relative z-10">
              <UserPlus className="w-5 h-5 text-indigo-600" /> Authorized Users
            </h2>
            
            <div className="space-y-4 relative z-10">
              {admins.map((admin) => (
                <div key={admin.email} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-indigo-100 transition-colors gap-4">
                  <div>
                    <p className="font-bold text-slate-800 flex items-center gap-2">
                      {admin.name ? `${admin.name} (${admin.email})` : admin.email}
                      {admin.teacherId && <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded ml-2">ID: {admin.teacherId}</span>}
                    </p>
                    <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md mt-1 inline-block ${admin.role === 'superadmin' ? 'bg-rose-100 text-rose-700' : admin.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : admin.role === 'coordinator' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                      {admin.role}
                    </span>
                  </div>
                  {admin.role !== 'superadmin' && (
                    <div className="flex flex-col flex-1 w-full sm:w-auto">
                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 w-full justify-end mb-4">
                        <div className="flex flex-col gap-1 items-end">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Access Until</label>
                          <input 
                            type="date"
                            className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none"
                            value={admin.approvedUntil ? new Date(admin.approvedUntil).toISOString().split('T')[0] : ''}
                            onChange={(e) => handleUpdateAccessDate(admin.email, e.target.value)}
                            disabled={isLoading}
                          />
                        </div>
                        <button onClick={() => handleDeleteAdmin(admin.email)} disabled={isLoading} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all self-end sm:self-auto">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                      
                      <div className="w-full bg-white p-3 rounded-xl border border-slate-200 mt-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Teacher Pre-Context & Grade</p>
                        <input
                          type="text"
                          placeholder="Default Grade (e.g. 10th Grade)"
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded p-2 mb-2 outline-none focus:ring-1 focus:ring-indigo-500"
                          defaultValue={admin.defaultGrade || ''}
                          onBlur={(e) => {
                            if (e.target.value !== admin.defaultGrade) {
                              handleUpdateContext(admin.email, 'defaultGrade', e.target.value);
                            }
                          }}
                          disabled={isLoading}
                        />
                        <textarea
                          placeholder="Teacher Context (e.g. strict, uses analogies)..."
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded p-2 outline-none focus:ring-1 focus:ring-indigo-500"
                          rows={2}
                          defaultValue={admin.preContext || ''}
                          onBlur={(e) => {
                            if (e.target.value !== admin.preContext) {
                              handleUpdateContext(admin.email, 'preContext', e.target.value);
                            }
                          }}
                          disabled={isLoading}
                        />
                      </div>

                      <div className="w-full bg-white p-3 rounded-xl border border-slate-200 mt-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Allowed Tools</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {toolsConfig.map(tool => (
                            <label key={tool.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-md transition-colors">
                              <input 
                                type="checkbox"
                                checked={admin.allowedTools?.includes(tool.id) || false}
                                onChange={() => handleToggleTool(admin.email, tool.id, admin.allowedTools)}
                                disabled={isLoading}
                                className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                              />
                              <span className="text-xs text-slate-700 truncate font-medium">{tool.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      
                      {usageStats[admin.email.toLowerCase()] && (
                        <div className="w-full bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 mt-2">
                          <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Usage Statistics</p>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs text-indigo-800 font-medium">Total API Calls:</span>
                            <span className="text-xs font-bold text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">{usageStats[admin.email.toLowerCase()].totalApiCalls || 0}</span>
                          </div>
                          {usageStats[admin.email.toLowerCase()].toolUsage && Object.keys(usageStats[admin.email.toLowerCase()].toolUsage).length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Top Used Tools:</span>
                              {Object.entries(usageStats[admin.email.toLowerCase()].toolUsage)
                                .sort(([,a], [,b]) => (b as number) - (a as number))
                                .slice(0, 3)
                                .map(([toolId, count]) => (
                                  <div key={toolId} className="flex justify-between text-xs items-center bg-white/50 px-2 py-1 rounded-md">
                                    <span className="text-slate-600 truncate mr-2 font-medium">{toolsConfig.find(t => t.id === toolId)?.name || toolId}</span>
                                    <span className="font-bold text-slate-700 bg-slate-200/50 px-1.5 py-0.5 rounded text-[10px]">{count as number}</span>
                                  </div>
                                ))
                              }
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAdmin} className="mt-6 flex flex-col sm:flex-row gap-3 relative z-10 flex-wrap">
              <input
                type="text"
                placeholder="Full Name"
                className="flex-1 min-w-[150px] bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                disabled={isLoading}
              />
              <input
                type="text"
                placeholder="Teacher ID"
                className="flex-1 min-w-[120px] bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newTeacherId}
                onChange={(e) => setNewTeacherId(e.target.value)}
                disabled={isLoading}
              />
              <input
                type="email"
                placeholder="teacher@school.com"
                className="flex-1 min-w-[150px] bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                disabled={isLoading}
                required
              />
              <input
                type="text"
                placeholder="Set Password (min 6 chars)"
                className="flex-1 min-w-[150px] bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isLoading}
                required
                minLength={6}
              />
              <input
                type="text"
                placeholder="Default Grade (e.g. 10th)"
                className="flex-1 min-w-[120px] bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newDefaultGrade}
                onChange={(e) => setNewDefaultGrade(e.target.value)}
                disabled={isLoading}
              />
              <textarea
                placeholder="Pre-Context (e.g. Focus on STEM...)"
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium"
                value={newPreContext}
                onChange={(e) => setNewPreContext(e.target.value)}
                disabled={isLoading}
                rows={2}
              />
              <select 
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'admin'|'coordinator'|'teacher')}
                className="bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
              >
                <option value="teacher">Teacher</option>
                <option value="coordinator">Coordinator</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-lg shadow-indigo-200">
                Add User
              </button>
            </form>
          </div>


          
        </div>
      </div>
    </div>
  );
}
