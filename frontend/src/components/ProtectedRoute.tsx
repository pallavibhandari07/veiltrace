import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060913] flex flex-col items-center justify-center gap-3 text-slate-300">
        <div className="relative">
          <Shield className="w-10 h-10 text-cyan-400" />
          <Loader2 className="w-4 h-4 text-cyan-300 animate-spin absolute -bottom-1 -right-1" />
        </div>
        <p className="text-sm text-slate-400">Verifying workspace session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};
