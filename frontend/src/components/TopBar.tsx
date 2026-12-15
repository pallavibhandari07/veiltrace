import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Plus, Sparkles } from 'lucide-react';
import { api } from '../services/api';

interface TopBarProps {
  title: string;
  onMenuClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ title, onMenuClick }) => {
  const [status, setStatus] = useState<{ db: string; aiConfigured: boolean; aiModel: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) {
          setStatus({ db: res.database, aiConfigured: res.aiConfigured, aiModel: res.aiModel });
        }
      })
      .catch(() => {
        if (active) setStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="h-16 px-4 sm:px-6 border-b border-slate-800/80 bg-[#0A0F1D]/80 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-slate-100 truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {status && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
            <span
              className={`w-2 h-2 rounded-full ${
                status.db === 'connected' ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            <span>Atlas: {status.db}</span>
            <span className="text-slate-600">|</span>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{status.aiConfigured ? status.aiModel : 'Deterministic Mode'}</span>
          </div>
        )}
        <Link
          to="/app/scanner"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs sm:text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Scan</span>
        </Link>
      </div>
    </header>
  );
};
