import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { TopBar } from '../components/TopBar';

const PAGE_TITLES: Record<string, string> = {
  '/app': 'Security Posture Overview',
  '/app/scanner': 'Sensitive Data Scanner',
  '/app/firewall': 'AI Prompt Firewall Gateway',
  '/app/lineage': 'Interactive Data Lineage',
  '/app/findings': 'Findings & Incident Triage',
  '/app/policies': 'Detection Policies & Rules',
  '/app/api-keys': 'API Keys & Integration',
  '/app/settings': 'Workspace Settings & Audit Trail',
};

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] || 'VeilTrace Console';

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
