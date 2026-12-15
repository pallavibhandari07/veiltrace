import React from 'react';
import type { FindingStatus, Severity } from '../types';

const SEVERITY_STYLES: Record<Severity | 'none', string> = {
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  none: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

const STATUS_STYLES: Record<FindingStatus, string> = {
  open: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  investigating: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  mitigated: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  false_positive: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export const SeverityBadge: React.FC<{ severity: Severity | 'none' }> = ({ severity }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide border ${SEVERITY_STYLES[severity]}`}
  >
    {severity}
  </span>
);

export const StatusBadge: React.FC<{ status: FindingStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium capitalize border ${STATUS_STYLES[status]}`}
  >
    {status.replace('_', ' ')}
  </span>
);
