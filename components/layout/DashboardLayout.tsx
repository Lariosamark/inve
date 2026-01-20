'use client';

import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-grid-pattern opacity-30 dark:opacity-10 pointer-events-none"></div>
      
      {/* Very subtle gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-br from-blue-50/30 via-transparent to-indigo-50/30 dark:from-blue-950/10 dark:via-transparent dark:to-indigo-950/10 pointer-events-none"></div>
      
      <Sidebar />
      
      <div className="flex-1 flex flex-col relative">
        <Header />
        
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto relative">
          {/* Content container */}
          <div className="relative z-10 max-w-[1600px] mx-auto">
            {children}
          </div>
        </main>
      </div>

      <style jsx>{`
        .bg-grid-pattern {
          background-image: 
            linear-gradient(to right, #e5e7eb 1px, transparent 1px),
            linear-gradient(to bottom, #e5e7eb 1px, transparent 1px);
          background-size: 20px 20px;
        }
        
        @media (prefers-color-scheme: dark) {
          .bg-grid-pattern {
            background-image: 
              linear-gradient(to right, #1e293b 1px, transparent 1px),
              linear-gradient(to bottom, #1e293b 1px, transparent 1px);
          }
        }
      `}</style>
    </div>
  );
}