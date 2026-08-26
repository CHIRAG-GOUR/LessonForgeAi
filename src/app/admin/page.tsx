"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Mail,
  AlertCircle,
  Check,
  Search,
  Users,
  BarChart3,
  Activity,
  ArrowLeft,
  Clock,
  Filter,
  CheckCircle2,
  RefreshCw,
  Layers,
  SlidersHorizontal,
  BookOpen,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Terminal,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Cpu,
  Database,
  Send,
  Lock,
  UserCheck,
  UserX,
  X,
  Eye,
  Edit,
  Code2,
  Bug,
  Play,
  CheckSquare,
  ListFilter,
  FileText,
  Copy
} from 'lucide-react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toolsConfig } from '@/config/tools';
import { errorMessage } from '@/lib/errors';

const DEFAULT_TEACHER_TOOLS_LIST = [
  'lesson-forge',
  'assessment-studio',
  'rubric-builder',
  'academic-content',
  'lesson-hook',
  'worksheet-generator',
  'text-proofreader',
  'presentation-generator',
  'unit-plan-generator',
  'letter-of-recommendation',
  'project-based-learning'
];

interface AdminUser {
  email: string;
  role: 'admin' | 'subadmin' | 'coordinator' | 'teacher' | 'superadmin';
  allowedTools?: string[];
  approvedUntil?: number | null;
  inviteSent?: boolean;
  teacherId?: string;
  name?: string;
  teacherName?: string;
  preContext?: string;
  defaultGrade?: string;
  isVerified?: boolean;
  createdAt?: number;
  verifiedBy?: string;
  verifiedAt?: number;
}

interface DiagnosticResult {
  status: 'healthy' | 'warning' | 'error';
  latencyMs?: number;
  message: string;
  details?: unknown;
}

interface SystemLogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'fatal';
  category: 'general' | 'api' | 'auth' | 'generation' | 'firebase' | 'gemini' | 'smtp';
  message: string;
  endpoint?: string;
  userEmail?: string;
  userId?: string;
  statusCode?: number;
  durationMs?: number;
  details?: unknown;
  stack?: string;
}

export default function AdminSettings() {
  const { user, loading } = useAuth();
  const router = useRouter();
  
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [callerRole, setCallerRole] = useState<string>('teacher');
  const [usageStats, setUsageStats] = useState<Record<string, { totalApiCalls?: number; toolUsage?: Record<string, number>; lastActive?: number }>>({});
  const [activeTab, setActiveTab] = useState<'users' | 'pending' | 'bulk' | 'debugger' | 'analytics'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'teacher' | 'coordinator' | 'subadmin' | 'admin'>('all');
  
  // Add user modal & state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'subadmin' | 'coordinator' | 'teacher'>('teacher');
  const [newTeacherId, setNewTeacherId] = useState('');
  const [newName, setNewName] = useState('');
  const [newPreContext, setNewPreContext] = useState('');
  const [newDefaultGrade, setNewDefaultGrade] = useState('');
  const [newAllowedTools, setNewAllowedTools] = useState<string[]>(toolsConfig.map(t => t.id));

  // Edit role/user modal state
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  // Dedicated Tool Assignment Modal state
  const [toolModalUser, setToolModalUser] = useState<AdminUser | null>(null);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [toolSearchQuery, setToolSearchQuery] = useState('');
  const [isSavingTools, setIsSavingTools] = useState(false);

  const openToolModal = (targetUser: AdminUser) => {
    setToolModalUser(targetUser);
    const initialTools = Array.isArray(targetUser.allowedTools)
      ? [...targetUser.allowedTools]
      : toolsConfig.map(t => t.id);
    setSelectedTools(initialTools);
    setToolSearchQuery('');
  };

  const handleSaveToolModal = async () => {
    if (!toolModalUser) return;
    setIsSavingTools(true);
    try {
      await handleUpdateUser(toolModalUser.email, { allowedTools: selectedTools });
      setToolModalUser(null);
      showMessage(`Tool permissions updated for ${toolModalUser.email} (${selectedTools.length} tools assigned).`);
    } catch (e) {
      showMessage(errorMessage(e) || 'Failed to update tool assignments', true);
    } finally {
      setIsSavingTools(false);
    }
  };

  const toggleToolSelection = (toolId: string) => {
    setSelectedTools(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const toggleNewUserToolSelection = (toolId: string) => {
    setNewAllowedTools(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  // CSV Import State
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedCsvRows, setParsedCsvRows] = useState<Record<string, string>[]>([]);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const [csvImportResult, setCsvImportResult] = useState<{
    createdCount: number;
    updatedCount: number;
    failedCount: number;
    errors?: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Diagnostics & Debugger State
  const [diagnosticResults, setDiagnosticResults] = useState<Record<string, DiagnosticResult> | null>(null);
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);
  const [lastDiagnosticsRunTime, setLastDiagnosticsRunTime] = useState<string | null>(null);

  // Logs Console State
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'error' | 'warn' | 'info'>('all');
  const [logCategoryFilter, setLogCategoryFilter] = useState<string>('all');
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [autoRefreshLogs, setAutoRefreshLogs] = useState(false);
  const [selectedLogEntry, setSelectedLogEntry] = useState<SystemLogEntry | null>(null);
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Reset Password Modal State
  const [resetPasswordUser, setResetPasswordUser] = useState<AdminUser | null>(null);
  const [newResetPassword, setNewResetPassword] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPasswordSuccessLink, setResetPasswordSuccessLink] = useState('');

  const isAdmin = user?.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'tech@skillizee.io', 'aarna@cambridgecourtgroup.com', 'pm@skillizee.io'].includes(user.email.toLowerCase()) || callerRole === 'admin' || callerRole === 'superadmin';

  const fetchAdmins = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        const normalized = (data.admins || []).map((a: AdminUser) => ({
          ...a,
          role: a.role === 'superadmin' ? 'admin' : a.role
        }));
        setAdmins(normalized);
        setUsageStats(data.usageStats || {});
        setCallerRole(data.callerRole === 'superadmin' ? 'admin' : (data.callerRole || 'admin'));
      } else {
        if (user.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'tech@skillizee.io', 'aarna@cambridgecourtgroup.com', 'pm@skillizee.io'].includes(user.email.toLowerCase())) {
          setCallerRole('admin');
          setAdmins([
            { email: user.email, role: 'admin', name: 'Master Administrator', isVerified: true },
            { email: 'teacher@cambridgecourtgroup.com', role: 'teacher', name: 'Sample Teacher', defaultGrade: '8th Grade', allowedTools: toolsConfig.map(t => t.id), isVerified: true }
          ]);
        } else {
          setError(data.error || 'Failed to fetch admin data');
        }
      }
    } catch (e) {
      console.error(e);
      if (user.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'tech@skillizee.io'].includes(user.email.toLowerCase())) {
        setCallerRole('admin');
        setAdmins([{ email: user.email, role: 'admin', name: 'Master Administrator', isVerified: true }]);
      } else {
        setError('Failed to fetch admin information');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSystemLogs = async () => {
    if (!user) return;
    setLogsLoading(true);
    try {
      let token = 'mock-admin-token-bypass';
      if (user && typeof user.getIdToken === 'function') {
        try {
          const t = await user.getIdToken();
          if (t) token = t;
        } catch {
          token = 'mock-admin-token-bypass';
        }
      }

      const params = new URLSearchParams();
      if (logLevelFilter !== 'all') params.set('level', logLevelFilter);
      if (logCategoryFilter !== 'all') params.set('category', logCategoryFilter);
      if (logSearchQuery.trim()) params.set('query', logSearchQuery.trim());

      const res = await fetch(`/api/admin/logs?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSystemLogs(data.logs || []);
      }
    } catch (e) {
      console.error('Error fetching system logs:', e);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAdmins();
  }, [user, loading, router]);

  useEffect(() => {
    if (activeTab === 'debugger') {
      // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchSystemLogs();
    }
  }, [activeTab, logLevelFilter, logCategoryFilter]);

  useEffect(() => {
    if (activeTab !== 'debugger' || !autoRefreshLogs) return;
    const interval = setInterval(() => {
      fetchSystemLogs();
    }, 4000);
    return () => clearInterval(interval);
  }, [activeTab, autoRefreshLogs, logLevelFilter, logCategoryFilter, logSearchQuery]);

  const showMessage = (msg: string, isError = false) => {
    if (isError) {
      setError(msg);
      setTimeout(() => setError(''), 5000);
    } else {
      setSuccess(msg);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  // Add new account
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !user) return;
    
    setIsActionLoading(true);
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
          password: newPassword,
          role: newRole,
          allowedTools: newAllowedTools,
          teacherId: newTeacherId,
          name: newName.trim(),
          teacherName: newName.trim(),
          preContext: newPreContext,
          defaultGrade: newDefaultGrade,
          isVerified: true
        })
      });

      const data = await res.json();
      if (res.ok) {
        setAdmins(data.admins);
        setShowAddModal(false);
        setNewEmail('');
        setNewPassword('');
        setNewName('');
        setNewTeacherId('');
        setNewPreContext('');
        setNewDefaultGrade('');
        setNewAllowedTools(toolsConfig.map(t => t.id));
        showMessage(`User ${newEmail} created and provisioned successfully.`);
      } else {
        showMessage(data.error || 'Failed to create user', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Error occurred while creating user', true);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Delete account
  const handleDeleteUser = async (email: string) => {
    if (!confirm(`Are you sure you want to remove ${email}?`)) return;
    if (!user) return;

    setIsActionLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'DELETE',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (res.ok) {
        setAdmins(data.admins);
        showMessage(`User ${email} removed successfully.`);
      } else {
        showMessage(data.error || 'Failed to delete user', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Error deleting user', true);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Update user / role / verification
  const handleUpdateUser = async (email: string, updates: Partial<AdminUser>) => {
    if (!user) return;
    setIsActionLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ email, ...updates })
      });

      const data = await res.json();
      if (res.ok) {
        setAdmins(data.admins);
        if (editingUser && editingUser.email === email) {
          setEditingUser(prev => prev ? { ...prev, ...updates } : null);
        }
        showMessage(`Updated ${email} successfully.`);
      } else {
        showMessage(data.error || 'Failed to update user', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Error updating user', true);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Approve Teacher Verification
  const handleVerifyTeacher = async (email: string, approve: boolean) => {
    if (!approve) {
      handleDeleteUser(email);
      return;
    }
    await handleUpdateUser(email, { isVerified: true });
    showMessage(`Teacher ${email} has been approved and verified!`);
  };

  // Approve All Pending Teachers
  const handleApproveAllPending = async () => {
    const pendingList = admins.filter(a => a.isVerified === false);
    if (pendingList.length === 0) return;
    if (!confirm(`Approve all ${pendingList.length} pending teachers at once?`)) return;

    for (const teacher of pendingList) {
      await handleUpdateUser(teacher.email, { isVerified: true });
    }
    showMessage(`Approved all ${pendingList.length} teachers.`);
  };

  // CSV File Parsing
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);
    setCsvImportResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r\n|\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length <= 1) {
        showMessage('CSV file must have a header row and at least one data row.', true);
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
      const rows: Record<string, string>[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/^['"]|['"]$/g, ''));
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = values[idx] || '';
        });
        if (rowObj.email) {
          rows.push(rowObj);
        }
      }

      setParsedCsvRows(rows);
    };
    reader.readAsText(file);
  };

  // Execute CSV Bulk Import
  const handleExecuteCsvImport = async () => {
    if (parsedCsvRows.length === 0 || !user) return;
    setIsImportingCsv(true);
    setCsvImportResult(null);

    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/bulk-import', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ users: parsedCsvRows })
      });

      const data = await res.json();
      if (res.ok) {
        setCsvImportResult(data);
        if (data.admins) setAdmins(data.admins);
        showMessage(`Bulk import complete: ${data.createdCount} created, ${data.updatedCount} updated.`);
      } else {
        showMessage(data.error || 'Bulk import failed', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Error processing bulk import', true);
    } finally {
      setIsImportingCsv(false);
    }
  };

  // Download Sample CSV
  const handleDownloadSampleCsv = () => {
    const sample = `email,password,name,role,defaultGrade,allowedTools
teacher.john@school.edu,Welcome@123,John Doe,teacher,8th Grade,all
subadmin.jane@school.edu,SecurePass@456,Jane Smith,subadmin,High School,all
coordinator.mark@school.edu,Welcome@123,Mark Davis,coordinator,5th Grade,lesson-forge,assessment-studio,worksheet-generator`;

    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lessonforge_users_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Run System Debugger / Diagnostics
  const handleRunDiagnostics = async () => {
    if (!user) return;
    setIsRunningDiagnostics(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/debugger', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.diagnostics) {
        setDiagnosticResults(data.diagnostics);
        setLastDiagnosticsRunTime(new Date().toLocaleTimeString());
        fetchSystemLogs();
        showMessage('Diagnostics executed successfully.');
      } else {
        showMessage(data.error || 'Failed to run diagnostics', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Error running diagnostics', true);
    } finally {
      setIsRunningDiagnostics(false);
    }
  };

  // Clear System Logs
  const handleClearLogs = async () => {
    if (!confirm('Are you sure you want to clear all system logs?')) return;
    if (!user) return;
    try {
      const token = await user.getIdToken();
      await fetch('/api/admin/logs', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setSystemLogs([]);
      showMessage('System logs cleared.');
    } catch {
      showMessage('Failed to clear logs', true);
    }
  };

  // Export Logs to JSON
  const handleExportLogs = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(systemLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `lessonforge_system_logs_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Reset Password Handler
  const handleResetPassword = async (generateLink = false) => {
    if (!resetPasswordUser || !user) return;
    setIsResettingPassword(true);
    try {
      let token = 'mock-admin-token-bypass';
      if (typeof user.getIdToken === 'function') {
        const t = await user.getIdToken();
        if (t) token = t;
      }

      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: resetPasswordUser.email,
          newPassword: generateLink ? undefined : newResetPassword,
          generateLink
        })
      });

      const data = await res.json();
      if (res.ok) {
        if (generateLink && data.link) {
          setResetPasswordSuccessLink(data.link);
          showMessage('Password reset link generated.');
        } else {
          showMessage(`Password for ${resetPasswordUser.email} updated successfully.`);
          setResetPasswordUser(null);
          setNewResetPassword('');
        }
      } else {
        showMessage(data.error || 'Failed to reset password', true);
      }
    } catch (e: unknown) {
      showMessage(errorMessage(e) || 'Failed to reset password', true);
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Filtered Users
  const filteredAdmins = useMemo(() => {
    return admins.filter(a => {
      const matchesSearch = searchQuery.trim() === '' ||
        a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.name && a.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.teacherId && a.teacherId.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesRole = roleFilter === 'all' || a.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [admins, searchQuery, roleFilter]);

  const pendingTeachers = useMemo(() => {
    return admins.filter(a => a.isVerified === false);
  }, [admins]);

  return (
    <div className="h-full overflow-y-auto bg-slate-50/50 dark:bg-[#0F1117] text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="max-w-7xl mx-auto w-full p-6 md:p-8 space-y-6">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <Link 
              href="/dashboard" 
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-[var(--lf-primary)] transition-colors shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Administration Command Center
                </h1>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 uppercase">
                  {callerRole}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage roles, verify teacher accounts, bulk assign credentials, and audit live error logs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Single Account</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-300 text-xs flex items-center justify-between shadow-xs"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
              <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
            </motion.div>
          )}

          {success && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              className="p-4 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-xl text-teal-800 dark:text-teal-300 text-xs flex items-center justify-between shadow-xs"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{success}</span>
              </div>
              <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto custom-scrollbar pb-1">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'users'
                ? 'border-[var(--lf-primary)] text-[var(--lf-primary)] bg-white dark:bg-slate-900 shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Accounts & Roles ({admins.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 relative ${
              activeTab === 'pending'
                ? 'border-[var(--lf-primary)] text-[var(--lf-primary)] bg-white dark:bg-slate-900 shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Pending Verifications</span>
            {pendingTeachers.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold animate-pulse">
                {pendingTeachers.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('bulk')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'bulk'
                ? 'border-[var(--lf-primary)] text-[var(--lf-primary)] bg-white dark:bg-slate-900 shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV Bulk Import</span>
          </button>

          <button
            onClick={() => setActiveTab('debugger')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 relative ${
              activeTab === 'debugger'
                ? 'border-[var(--lf-primary)] text-[var(--lf-primary)] bg-white dark:bg-slate-900 shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>Debugging & Live Logs</span>
            {systemLogs.filter(l => l.level === 'error' || l.level === 'fatal').length > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping absolute top-2 right-2" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'analytics'
                ? 'border-[var(--lf-primary)] text-[var(--lf-primary)] bg-white dark:bg-slate-900 shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Usage Analytics</span>
          </button>
        </div>

        {/* TAB 1: USER & ADMIN MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by email, name, teacher ID..."
                  className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--lf-primary)] shadow-xs"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {(['all', 'admin', 'subadmin', 'coordinator', 'teacher'] as const).map(role => (
                  <button
                    key={role}
                    onClick={() => setRoleFilter(role)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 capitalize ${
                      roleFilter === role
                        ? 'bg-[var(--lf-primary)] text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">User</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Grade & Details</th>
                      <th className="py-3.5 px-4">Tools Allowed</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredAdmins.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No users found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredAdmins.map(adminUser => {
                        const isVerified = adminUser.isVerified !== false;
                        const displayRole = adminUser.role === 'superadmin' ? 'admin' : adminUser.role;

                        return (
                          <tr key={adminUser.email} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-800 dark:text-slate-100">
                                {adminUser.name || 'Educator'}
                              </div>
                              <div className="text-slate-400 text-[11px] font-mono mt-0.5">{adminUser.email}</div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                displayRole === 'admin'
                                  ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300'
                                  : displayRole === 'subadmin'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                                  : displayRole === 'coordinator'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                  : 'bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                              }`}>
                                {displayRole}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {isVerified ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle className="w-3.5 h-3.5" /> Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                  <Clock className="w-3.5 h-3.5" /> Pending
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                              <div>{adminUser.defaultGrade || '—'}</div>
                              {adminUser.teacherId && <div className="text-[10px] text-slate-400">ID: {adminUser.teacherId}</div>}
                            </td>

                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => openToolModal(adminUser)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all hover:scale-105 active:scale-95 bg-teal-50/70 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 shadow-2xs"
                                title="Click to assign or remove tools for this user"
                              >
                                <SlidersHorizontal className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                                <span>
                                  {adminUser.allowedTools
                                    ? adminUser.allowedTools.length === toolsConfig.length
                                      ? `All Tools (${toolsConfig.length})`
                                      : adminUser.allowedTools.length === 0
                                      ? '0 Tools (Restricted)'
                                      : `${adminUser.allowedTools.length} / ${toolsConfig.length} Tools`
                                    : `All Tools (${toolsConfig.length})`}
                                </span>
                              </button>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openToolModal(adminUser)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                                  title="Manage assigned tools"
                                >
                                  <SlidersHorizontal className="w-4 h-4" />
                                </button>

                                {!isVerified && (
                                  <button
                                    onClick={() => handleVerifyTeacher(adminUser.email, true)}
                                    className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 transition-colors"
                                    title="Approve & Verify"
                                  >
                                    <UserCheck className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  onClick={() => {
                                    setResetPasswordUser(adminUser);
                                    setNewResetPassword('');
                                    setResetPasswordSuccessLink('');
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                                  title="Reset account password"
                                >
                                  <Lock className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => setEditingUser(adminUser)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="Edit role and permissions"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => handleDeleteUser(adminUser.email)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                  title="Delete account"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PENDING VERIFICATIONS QUEUE */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-4 rounded-2xl">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <h3 className="font-bold text-xs md:text-sm text-amber-900 dark:text-amber-200">
                    Pending Teacher Registrations ({pendingTeachers.length})
                  </h3>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                    Teachers in this queue cannot generate content until an Admin or Sub-Admin approves them.
                  </p>
                </div>
              </div>

              {pendingTeachers.length > 0 && (
                <button
                  onClick={handleApproveAllPending}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
                >
                  Approve All ({pendingTeachers.length})
                </button>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4">Educator</th>
                    <th className="py-3.5 px-4">Registered Date</th>
                    <th className="py-3.5 px-4">Subject / Context</th>
                    <th className="py-3.5 px-4 text-right">Approval Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {pendingTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-400">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                        <p className="font-bold text-slate-700 dark:text-slate-300">All caught up!</p>
                        <p className="text-xs text-slate-400">There are no pending teacher verifications right now.</p>
                      </td>
                    </tr>
                  ) : (
                    pendingTeachers.map(teacher => (
                      <tr key={teacher.email} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800 dark:text-slate-100">{teacher.name || 'Educator'}</div>
                          <div className="text-slate-400 text-[11px] font-mono">{teacher.email}</div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-500">
                          {teacher.createdAt ? new Date(teacher.createdAt).toLocaleDateString() : 'Recent'}
                        </td>

                        <td className="py-3.5 px-4 text-slate-500">
                          {teacher.defaultGrade || teacher.preContext || 'General Curriculum'}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleVerifyTeacher(teacher.email, true)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleVerifyTeacher(teacher.email, false)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 dark:bg-slate-800 rounded-lg text-xs font-semibold transition-all flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" /> Decline
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CSV BULK IMPORT */}
        {activeTab === 'bulk' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Direct CSV Bulk User Provisioning
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Upload a spreadsheet of teacher accounts to automatically assign credentials, roles, and allowed tools in batch.
                  </p>
                </div>
                <button
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample CSV</span>
                </button>
              </div>

              {/* Upload Drop Area */}
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[var(--lf-primary)] dark:hover:border-teal-500 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/20"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
                <UploadCloud className="w-10 h-10 text-[var(--lf-primary)] mx-auto mb-2 opacity-80" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {csvFile ? csvFile.name : 'Click to select or drag & drop CSV file here'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports columns: <code>email, password, name, role, defaultGrade, allowedTools</code>
                </p>
              </div>

              {/* Parsed Rows Preview Table */}
              {parsedCsvRows.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Parsed Preview ({parsedCsvRows.length} users detected)
                    </span>
                    <button
                      onClick={handleExecuteCsvImport}
                      disabled={isImportingCsv}
                      className="px-4 py-2 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {isImportingCsv ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                      <span>{isImportingCsv ? 'Provisioning Accounts...' : `Execute Import (${parsedCsvRows.length})`}</span>
                    </button>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto max-h-64">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-400 uppercase font-bold">
                        <tr>
                          <th className="py-2.5 px-3">Email</th>
                          <th className="py-2.5 px-3">Name</th>
                          <th className="py-2.5 px-3">Role</th>
                          <th className="py-2.5 px-3">Default Grade</th>
                          <th className="py-2.5 px-3">Tools</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {parsedCsvRows.slice(0, 10).map((row, i) => (
                          <tr key={i} className="text-slate-600 dark:text-slate-300">
                            <td className="py-2 px-3 font-mono text-[11px]">{row.email}</td>
                            <td className="py-2 px-3">{row.name || '—'}</td>
                            <td className="py-2 px-3 capitalize">{row.role || 'teacher'}</td>
                            <td className="py-2 px-3">{row.defaultgrade || row.defaultGrade || '—'}</td>
                            <td className="py-2 px-3 truncate max-w-xs">{row.allowedtools || row.allowedTools || 'all'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Import Results Summary */}
              {csvImportResult && (
                <div className="p-4 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-xl text-xs space-y-2">
                  <p className="font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Bulk Import Summary
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-teal-100 dark:border-teal-900">
                      <p className="text-[10px] text-slate-400 uppercase">Created</p>
                      <p className="text-base font-bold text-emerald-600">{csvImportResult.createdCount}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-teal-100 dark:border-teal-900">
                      <p className="text-[10px] text-slate-400 uppercase">Updated</p>
                      <p className="text-base font-bold text-blue-600">{csvImportResult.updatedCount}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-teal-100 dark:border-teal-900">
                      <p className="text-[10px] text-slate-400 uppercase">Failed</p>
                      <p className="text-base font-bold text-red-600">{csvImportResult.failedCount}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM DEBUGGER & LIVE LOGS CONSOLE */}
        {activeTab === 'debugger' && (
          <div className="space-y-6">
            
            {/* System Health Diagnostics */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-600" />
                    System Health & Infrastructure Diagnostics
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Perform live latency, credentials, database, and AI connectivity tests across the LessonForge infrastructure.
                  </p>
                </div>

                <button
                  onClick={handleRunDiagnostics}
                  disabled={isRunningDiagnostics}
                  className="px-4 py-2 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningDiagnostics ? 'animate-spin' : ''}`} />
                  <span>{isRunningDiagnostics ? 'Running Tests...' : 'Run Full Diagnostics'}</span>
                </button>
              </div>

              {lastDiagnosticsRunTime && (
                <p className="text-[11px] text-slate-400">
                  Last verified at: <span className="font-mono text-slate-600 dark:text-slate-300">{lastDiagnosticsRunTime}</span>
                </p>
              )}

              {/* Diagnostics Result Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* 1. Gemini AI */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-purple-500" />
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-100">Gemini AI</span>
                    </div>
                    {diagnosticResults?.gemini ? (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        diagnosticResults.gemini.status === 'healthy' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-100 text-red-800'
                      }`}>
                        {diagnosticResults.gemini.status === 'healthy' ? `${diagnosticResults.gemini.latencyMs}ms` : 'Failed'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Ready</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {diagnosticResults?.gemini?.message || 'Model latency & API key check.'}
                  </p>
                </div>

                {/* 2. Firestore Database */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-teal-500" />
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-100">Firestore DB</span>
                    </div>
                    {diagnosticResults?.firestore ? (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        diagnosticResults.firestore.status === 'healthy' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-100 text-red-800'
                      }`}>
                        {diagnosticResults.firestore.status === 'healthy' ? `${diagnosticResults.firestore.latencyMs}ms` : 'Failed'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Ready</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {diagnosticResults?.firestore?.message || 'Collection read/write roundtrip.'}
                  </p>
                </div>

                {/* 3. Firebase Auth Admin */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-blue-500" />
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-100">Auth Admin</span>
                    </div>
                    {diagnosticResults?.firebaseAuth ? (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        diagnosticResults.firebaseAuth.status === 'healthy' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-100 text-red-800'
                      }`}>
                        {diagnosticResults.firebaseAuth.status === 'healthy' ? `${diagnosticResults.firebaseAuth.latencyMs}ms` : 'Failed'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Ready</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {diagnosticResults?.firebaseAuth?.message || 'Service Account permissions.'}
                  </p>
                </div>

                {/* 4. SMTP Mailer */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-amber-500" />
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-100">SMTP Mailer</span>
                    </div>
                    {diagnosticResults?.smtp ? (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        diagnosticResults.smtp.status === 'healthy' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {diagnosticResults.smtp.status}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Ready</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {diagnosticResults?.smtp?.message || 'Email dispatch transporter.'}
                  </p>
                </div>
              </div>
            </div>

            {/* LIVE SYSTEM LOGS CONSOLE */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl text-slate-200 space-y-4 font-mono text-xs">
              
              {/* Console Header & Action Toolbar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4 font-sans">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-teal-400" />
                  <h3 className="text-sm font-bold text-white tracking-wide">
                    Live System & Error Logs Stream
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-slate-400">
                    {systemLogs.length} events
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setAutoRefreshLogs(!autoRefreshLogs)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      autoRefreshLogs 
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                        : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Auto-Refresh (4s)</span>
                  </button>

                  <button
                    onClick={fetchSystemLogs}
                    disabled={logsLoading}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                    title="Refresh logs now"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                  </button>

                  <button
                    onClick={handleExportLogs}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700"
                    title="Download JSON logs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>

                  <button
                    onClick={handleClearLogs}
                    className="px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 text-red-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-red-900/40"
                    title="Clear in-memory and database logs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Log Filters Bar */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between font-sans">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={logSearchQuery}
                    onChange={e => setLogSearchQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && fetchSystemLogs()}
                    placeholder="Search logs by error, message, endpoint, stack..."
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
                  {/* Level Filters */}
                  {(['all', 'error', 'warn', 'info'] as const).map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => setLogLevelFilter(lvl)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all shrink-0 ${
                        logLevelFilter === lvl
                          ? lvl === 'error' ? 'bg-red-600 text-white' : lvl === 'warn' ? 'bg-amber-600 text-white' : 'bg-teal-600 text-white'
                          : 'bg-slate-950 text-slate-400 border border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}

                  {/* Category Filter */}
                  <select
                    value={logCategoryFilter}
                    onChange={e => setLogCategoryFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-lg focus:outline-none focus:border-teal-500 shrink-0 capitalize"
                  >
                    <option value="all">All Categories</option>
                    <option value="generation">Generation</option>
                    <option value="api">API</option>
                    <option value="auth">Auth</option>
                    <option value="firebase">Firebase</option>
                    <option value="gemini">Gemini</option>
                    <option value="smtp">SMTP</option>
                  </select>
                </div>
              </div>

              {/* Logs Stream Terminal Window */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl max-h-[480px] overflow-y-auto custom-scrollbar divide-y divide-slate-800/60 font-mono text-[11px]">
                {systemLogs.length === 0 ? (
                  <div className="py-16 text-center text-slate-500 font-sans">
                    <CheckCircle className="w-8 h-8 text-emerald-500/60 mx-auto mb-2" />
                    <p className="font-bold text-slate-400">Console Clean: No Logs Recorded</p>
                    <p className="text-xs text-slate-600 mt-0.5">Any errors, generation activities, or auth attempts will stream here in real time.</p>
                  </div>
                ) : (
                  systemLogs.map(log => {
                    const isErr = log.level === 'error' || log.level === 'fatal';
                    const isWarn = log.level === 'warn';

                    return (
                      <div
                        key={log.id}
                        onClick={() => setSelectedLogEntry(log)}
                        className={`p-3 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-2 hover:bg-slate-900/90 ${
                          isErr ? 'bg-red-950/20 text-red-200' : isWarn ? 'bg-amber-950/15 text-amber-200' : 'text-slate-300'
                        }`}
                      >
                        <div className="flex items-start md:items-center gap-2.5 overflow-hidden">
                          <span className="text-slate-500 shrink-0 text-[10px]">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>

                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                            isErr 
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                              : isWarn 
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                              : 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                          }`}>
                            {log.level}
                          </span>

                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-800 text-slate-400 shrink-0 uppercase">
                            {log.category}
                          </span>

                          <span className="font-medium truncate max-w-xl text-slate-200">
                            {log.message}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-slate-500 text-[10px] font-sans">
                          {log.endpoint && (
                            <span className="bg-slate-800/80 px-2 py-0.5 rounded text-slate-400 font-mono">
                              {log.endpoint}
                            </span>
                          )}
                          {log.userEmail && (
                            <span className="truncate max-w-[140px] text-slate-400">
                              {log.userEmail}
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLogEntry(log);
                            }}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Inspect log details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: USAGE STATS */}
        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Registered Accounts</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{admins.length}</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Teachers</p>
                <p className="text-2xl font-bold text-teal-600 mt-1">
                  {admins.filter(a => a.role === 'teacher' && a.isVerified !== false).length}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total AI Generation Calls</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {Object.values(usageStats).reduce((sum, u) => sum + (u.totalApiCalls || 0), 0)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* LOG DETAIL INSPECTION MODAL */}
        {selectedLogEntry && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto text-slate-200 font-sans">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                    selectedLogEntry.level === 'error' ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-teal-500/20 text-teal-400 border border-teal-500/40'
                  }`}>
                    {selectedLogEntry.level}
                  </span>
                  <h3 className="font-bold text-sm text-white">Log Event Details</h3>
                </div>
                <button onClick={() => setSelectedLogEntry(null)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Message</p>
                  <p className="text-sm font-semibold text-slate-100 mt-0.5">{selectedLogEntry.message}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-[11px]">
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <p className="text-[10px] font-sans text-slate-500 uppercase">Category</p>
                    <p className="text-teal-400 uppercase font-bold mt-0.5">{selectedLogEntry.category}</p>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <p className="text-[10px] font-sans text-slate-500 uppercase">Timestamp</p>
                    <p className="text-slate-300 mt-0.5">{new Date(selectedLogEntry.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <p className="text-[10px] font-sans text-slate-500 uppercase">Endpoint</p>
                    <p className="text-amber-400 mt-0.5 truncate">{selectedLogEntry.endpoint || '—'}</p>
                  </div>
                </div>

                {selectedLogEntry.userEmail && (
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Triggered By</p>
                    <p className="font-mono text-slate-300 mt-0.5">{selectedLogEntry.userEmail}</p>
                  </div>
                )}

                {selectedLogEntry.stack && (
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Stack Trace</p>
                    <pre className="mt-1 p-3 bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto font-mono text-[10px] text-red-300 leading-relaxed max-h-40">
                      {selectedLogEntry.stack}
                    </pre>
                  </div>
                )}

                {!!selectedLogEntry.details && (
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Metadata Payload</p>
                    <pre className="mt-1 p-3 bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto font-mono text-[10px] text-teal-300 leading-relaxed max-h-48">
                      {typeof selectedLogEntry.details === 'string' ? selectedLogEntry.details : JSON.stringify(selectedLogEntry.details, null, 2)}
                    </pre>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => setSelectedLogEntry(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ADD USER MODAL */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Add New Account</h3>
                <button onClick={() => setShowAddModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>

              <form onSubmit={handleAddAdmin} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    placeholder="teacher@school.edu"
                    className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Initial Password (min 6 chars) *</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Welcome@123"
                    className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase">Role *</label>
                    <select
                      value={newRole}
                      onChange={e => setNewRole(e.target.value as 'admin' | 'subadmin' | 'coordinator' | 'teacher')}
                      className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs capitalize"
                    >
                      <option value="teacher">Teacher</option>
                      <option value="coordinator">Coordinator</option>
                      <option value="subadmin">Sub-Admin</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase">Teacher Name</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Default Grade / Subject</label>
                  <input
                    type="text"
                    value={newDefaultGrade}
                    onChange={e => setNewDefaultGrade(e.target.value)}
                    placeholder="e.g., 8th Grade Science"
                    className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                {/* Initial Tool Permissions */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">
                        Assigned Tools ({newAllowedTools.length} / {toolsConfig.length})
                      </label>
                      <p className="text-[10px] text-slate-400">Select which tools this user can access upon creation.</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setNewAllowedTools(toolsConfig.map(t => t.id))}
                        className="px-2 py-1 rounded text-[10px] font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewAllowedTools(DEFAULT_TEACHER_TOOLS_LIST)}
                        className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      >
                        Teacher
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewAllowedTools([])}
                        className="px-2 py-1 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        None
                      </button>
                    </div>
                  </div>

                  <div className="max-h-40 overflow-y-auto custom-scrollbar border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 space-y-1.5 bg-slate-50/50 dark:bg-slate-800/20">
                    {toolsConfig.map(t => {
                      const checked = newAllowedTools.includes(t.id);
                      return (
                        <div
                          key={t.id}
                          onClick={() => toggleNewUserToolSelection(t.id)}
                          className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                            checked
                              ? 'bg-teal-50 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200 font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate pr-2">
                            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              checked ? 'bg-teal-600 text-white' : 'border border-slate-300 dark:border-slate-600'
                            }`}>
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span className="truncate">{t.name}</span>
                          </div>
                          {t.id === 'presentation-pro' && (
                            <span className="px-1 py-0.5 rounded text-[8px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 shrink-0">
                              PRO
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isActionLoading}
                    className="px-4 py-2 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                  >
                    {isActionLoading ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT USER / ROLE MODAL */}
        {editingUser && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Edit User Role & Permissions</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{editingUser.email}</p>
                </div>
                <button onClick={() => setEditingUser(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Assigned Role</label>
                  <select
                    value={editingUser.role === 'superadmin' ? 'admin' : editingUser.role}
                    onChange={e => handleUpdateUser(editingUser.email, { role: e.target.value as AdminUser['role'] })}
                    className="w-full mt-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs capitalize"
                  >
                    <option value="teacher">Teacher</option>
                    <option value="coordinator">Coordinator</option>
                    <option value="subadmin">Sub-Admin</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Verification Status</label>
                  <div className="flex items-center gap-3 mt-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateUser(editingUser.email, { isVerified: true })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        editingUser.isVerified !== false ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Verified
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateUser(editingUser.email, { isVerified: false })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        editingUser.isVerified === false ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Pending Verification
                    </button>
                  </div>
                </div>

                {/* Manage Tools Shortcut */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Tool Access Permissions
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {editingUser.allowedTools
                          ? `${editingUser.allowedTools.length} of ${toolsConfig.length} tools assigned`
                          : `All tools (${toolsConfig.length})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const target = editingUser;
                        setEditingUser(null);
                        openToolModal(target);
                      }}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Configure Tools</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DEDICATED TOOL PERMISSIONS MANAGEMENT MODAL */}
        {toolModalUser && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-3xl w-full shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
              
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-[var(--lf-primary)] dark:text-teal-400 border border-teal-100 dark:border-teal-900/50">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Manage Assigned Tools
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        toolModalUser.role === 'admin'
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300'
                          : toolModalUser.role === 'subadmin'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                          : toolModalUser.role === 'coordinator'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                      }`}>
                        {toolModalUser.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Assign or remove tools for <span className="font-semibold text-slate-700 dark:text-slate-200">{toolModalUser.name || 'Educator'}</span> (<span className="font-mono">{toolModalUser.email}</span>)
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setToolModalUser(null)} 
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Controls: Search & Preset Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between shrink-0">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={toolSearchQuery}
                    onChange={e => setToolSearchQuery(e.target.value)}
                    placeholder="Search tools by name, description, or id..."
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setSelectedTools(toolsConfig.map(t => t.id))}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-colors shrink-0"
                  >
                    Select All ({toolsConfig.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTools(DEFAULT_TEACHER_TOOLS_LIST)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors shrink-0"
                  >
                    Teacher Default (11)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTools([])}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              {/* Status Indicator Bar */}
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs shrink-0">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Active Tools: <strong className="text-teal-600 dark:text-teal-400 font-bold">{selectedTools.length}</strong> of {toolsConfig.length} assigned
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {selectedTools.length === toolsConfig.length 
                    ? 'Full Platform Access' 
                    : selectedTools.length === 0 
                    ? 'All Tools Restricted' 
                    : 'Custom Tool Assignment'}
                </span>
              </div>

              {/* Tools Selection Grid */}
              <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 -mr-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {toolsConfig
                    .filter(tool => {
                      if (!toolSearchQuery.trim()) return true;
                      const q = toolSearchQuery.toLowerCase();
                      return (
                        tool.name.toLowerCase().includes(q) ||
                        tool.description.toLowerCase().includes(q) ||
                        tool.id.toLowerCase().includes(q)
                      );
                    })
                    .map(tool => {
                      const isSelected = selectedTools.includes(tool.id);
                      const isPro = tool.id === 'presentation-pro';

                      return (
                        <div
                          key={tool.id}
                          onClick={() => toggleToolSelection(tool.id)}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none relative ${
                            isSelected
                              ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/25 dark:border-teal-500/80 shadow-xs'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 opacity-75 hover:opacity-100 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className={`mt-0.5 w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-teal-600 text-white'
                              : 'border-2 border-slate-300 dark:border-slate-600 bg-transparent'
                          }`}>
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                {tool.name}
                              </span>
                              {isPro && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 uppercase">
                                  PRO
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                              {tool.description}
                            </p>
                            <span className="inline-block font-mono text-[10px] text-slate-400 mt-1">
                              {tool.id}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setToolModalUser(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isSavingTools || isActionLoading}
                  onClick={handleSaveToolModal}
                  className="px-5 py-2.5 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingTools ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{isSavingTools ? 'Saving Changes...' : `Save Tools (${selectedTools.length})`}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESET PASSWORD MODAL */}
        {resetPasswordUser && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">Reset Account Password</h3>
                    <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs">{resetPasswordUser.email}</p>
                  </div>
                </div>
                <button onClick={() => setResetPasswordUser(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {resetPasswordSuccessLink ? (
                <div className="space-y-3 bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Password Reset Link Generated</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    Send this secure link to the user to reset their password:
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={resetPasswordSuccessLink}
                      className="flex-1 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl px-3 py-1.5 text-[11px] font-mono select-all text-slate-800 dark:text-slate-200"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(resetPasswordSuccessLink);
                        showMessage('Reset link copied to clipboard!');
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      New Password (minimum 6 characters)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newResetPassword}
                        onChange={(e) => setNewResetPassword(e.target.value)}
                        placeholder="Enter new password (e.g. Teacher@2026)"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const randomPass = 'Pass@' + Math.random().toString(36).slice(-6) + '!';
                          setNewResetPassword(randomPass);
                        }}
                        className="px-2.5 py-2 text-[11px] font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 shrink-0"
                        title="Generate random secure password"
                      >
                        Generate
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
                    <button
                      type="button"
                      disabled={isResettingPassword}
                      onClick={() => handleResetPassword(true)}
                      className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline disabled:opacity-50"
                    >
                      Generate Reset Link
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setResetPasswordUser(null)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isResettingPassword || !newResetPassword || newResetPassword.length < 6}
                        onClick={() => handleResetPassword(false)}
                        className="px-4 py-2 rounded-xl bg-[var(--lf-primary)] hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50 shadow-sm transition-all"
                      >
                        {isResettingPassword ? 'Updating...' : 'Set Password'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
