import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/layout/ProtectedRoute';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black p-4 md:p-6 lg:p-8">
      <div className="flex h-full w-full mx-auto max-w-[1600px] bg-slate-50 dark:bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-white/10 relative">
        <Sidebar />
        <main className="flex-1 overflow-y-auto focus:outline-none bg-[#F8F9FC] dark:bg-[#0B1120]">
          <ProtectedRoute>
            {children}
          </ProtectedRoute>
        </main>
      </div>
    </div>
  );
}
