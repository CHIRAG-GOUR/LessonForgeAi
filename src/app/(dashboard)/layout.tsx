import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import SupportBot from '@/components/layout/SupportBot';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1877F2]/30 via-slate-900 to-[#0B1120] p-4 md:p-6 lg:p-8 relative moving-outer-bg">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes moving-bg {
          0% { background-position: 0% 0%; }
          50% { background-position: 100% 100%; }
          100% { background-position: 0% 0%; }
        }
        .moving-outer-bg {
          background-size: 200% 200%;
          animation: moving-bg 20s ease infinite;
        }
        @keyframes distorted-glow {
          0% {
            background-position: 0% 50%;
            border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%;
            transform: rotate(0deg) scale(1);
          }
          50% {
            background-position: 100% 50%;
            border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%;
            transform: rotate(180deg) scale(1.02);
          }
          100% {
            background-position: 0% 50%;
            border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%;
            transform: rotate(360deg) scale(1);
          }
        }
        .animated-distorted-glow {
          position: absolute;
          inset: -15px;
          z-index: 0;
          background: linear-gradient(45deg, #1877F2, #4267B2, #898F9C, #1877F2);
          background-size: 300% 300%;
          filter: blur(40px);
          animation: distorted-glow 15s ease-in-out infinite;
          opacity: 0.6;
          pointer-events: none;
        }
        .dark .animated-distorted-glow {
          opacity: 0.4;
        }
      `}} />
      
      <div className="relative w-full h-full max-w-[1600px] mx-auto flex">
        <div className="animated-distorted-glow"></div>
        
        <div className="flex h-full w-full bg-slate-50 dark:bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-white/20 relative z-10">
          <Sidebar />
          <main className="flex-1 overflow-hidden focus:outline-none bg-[#F8F9FC] dark:bg-[#0B1120]">
            <ProtectedRoute>
              {children}
            </ProtectedRoute>
          </main>
          <SupportBot />
        </div>
      </div>
    </div>
  );
}
