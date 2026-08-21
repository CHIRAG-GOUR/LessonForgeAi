import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import SupportBot from '@/components/layout/SupportBot';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-white dark:bg-[#0F1117]">
      <Sidebar />
      <main className="flex-1 overflow-hidden focus:outline-none bg-white dark:bg-[#0F1117]">
        <ProtectedRoute>
          {children}
        </ProtectedRoute>
      </main>
      <SupportBot />
    </div>
  );
}
