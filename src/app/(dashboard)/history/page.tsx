"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { getUserGenerations, GenerationDoc } from '@/lib/firebase/firestore';
import Link from 'next/link';
import { Clock, FileText, BookOpen, Table, ArrowRight } from 'lucide-react';

export default function HistoryPage() {
  const { user } = useAuth();
  const [generations, setGenerations] = useState<GenerationDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    getUserGenerations(user.uid).then((docs) => {
      setGenerations(docs);
      setLoading(false);
    });
  }, [user]);

  const getToolIcon = (toolId: string) => {
    switch (toolId) {
      case 'lesson-forge': return <BookOpen className="w-5 h-5 text-blue-500" />;
      case 'assessment-studio': return <FileText className="w-5 h-5 text-emerald-500" />;
      case 'rubric-builder': return <Table className="w-5 h-5 text-amber-500" />;
      default: return <FileText className="w-5 h-5 text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">Please sign in to view your history.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Generation History</h1>
        <p className="text-slate-500 mt-1">Review and reopen your past generations.</p>
      </div>

      {generations.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
          <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 text-lg">No generations yet.</p>
          <p className="text-slate-400 text-sm mt-1">Use a tool to see your history here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {generations.map((gen) => (
            <Link
              key={gen.id}
              href={`/tools/${gen.toolId}?historyId=${gen.id}`}
              className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center">
                  {getToolIcon(gen.toolId)}
                </div>
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{gen.toolName || gen.toolId}</p>
                  <p className="text-xs text-slate-400">
                    {gen.createdAt?.toDate ? gen.createdAt.toDate().toLocaleString() : 'Just now'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
