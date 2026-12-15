import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import type { Finding, FindingStatus, PaginationMeta } from '../types';
import { SeverityBadge, StatusBadge } from '../components/RiskBadge';
import { formatDateTime, formatEntityName } from '../utils/formatters';

export const FindingsPage: React.FC = () => {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Triage drawer state
  const [selected, setSelected] = useState<Finding | null>(null);
  const [triageStatus, setTriageStatus] = useState<FindingStatus>('open');
  const [analystNotes, setAnalystNotes] = useState('');
  const [savingTriage, setSavingTriage] = useState(false);

  const loadFindings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listFindings({
        page,
        limit: 12,
        severity: severity || undefined,
        status: status || undefined,
        category: category || undefined,
        q: debouncedSearch || undefined,
        sort,
      });
      setFindings(res.findings);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load findings');
    } finally {
      setLoading(false);
    }
  }, [page, severity, status, category, debouncedSearch, sort]);

  useEffect(() => {
    loadFindings();
  }, [loadFindings]);

  const openTriage = (f: Finding) => {
    setSelected(f);
    setTriageStatus(f.status);
    setAnalystNotes(f.analystNotes || '');
  };

  const handleSaveTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingTriage(true);
    try {
      const { finding } = await api.updateFinding(selected._id, {
        status: triageStatus,
        analystNotes,
      });
      setFindings((prev) => prev.map((item) => (item._id === finding._id ? { ...item, ...finding } : item)));
      setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update finding');
    } finally {
      setSavingTriage(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search entity, masked value, or context..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <select
          value={severity}
          onChange={(e) => {
            setSeverity(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="mitigated">Mitigated</option>
          <option value="false_positive">False Positive</option>
        </select>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
        >
          <option value="">All Categories</option>
          <option value="secret">Secret</option>
          <option value="pii">PII</option>
          <option value="financial">Financial</option>
          <option value="prompt_injection">Prompt Injection</option>
          <option value="custom">Custom</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
          className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Findings Table */}
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
        {loading ? (
          <div className="h-48 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
            <span>Loading findings...</span>
          </div>
        ) : findings.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No findings match the current filters.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-medium">Entity</th>
                    <th className="pb-3 font-medium">Severity</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Masked Preview</th>
                    <th className="pb-3 font-medium">Frameworks</th>
                    <th className="pb-3 font-medium">Detected</th>
                    <th className="pb-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {findings.map((f) => (
                    <tr key={f._id} className="hover:bg-slate-800/30">
                      <td className="py-3 pr-3">
                        <span className="font-mono text-slate-200 block">
                          {formatEntityName(f.entityType)}
                        </span>
                        <span className="text-[11px] text-slate-500 capitalize">
                          {f.category.replace('_', ' ')} · L{f.lineNumber}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <SeverityBadge severity={f.severity} />
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={f.status} />
                      </td>
                      <td className="py-3 pr-3 font-mono text-amber-300">{f.maskedValue}</td>
                      <td className="py-3 pr-3 text-slate-400">
                        {f.complianceFrameworks.join(', ') || '—'}
                      </td>
                      <td className="py-3 pr-3 text-slate-400 whitespace-nowrap">
                        {formatDateTime(f.createdAt)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openTriage(f)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium"
                        >
                          Triage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-slate-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded-lg bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-slate-200"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Triage Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0D1322] border border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Triage: {formatEntityName(selected.entityType)}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Fingerprint: {selected.valueFingerprint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800 space-y-1.5 text-xs">
              <p className="text-slate-400">
                Masked Snippet (Line {selected.lineNumber}):
              </p>
              <code className="block font-mono text-amber-300 break-all">
                {selected.contextSnippet || selected.maskedValue}
              </code>
            </div>

            {selected.aiRationale && (
              <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200">
                <span className="font-semibold">AI Rationale: </span>
                {selected.aiRationale}
              </div>
            )}

            <form onSubmit={handleSaveTriage} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Triage Status
                </label>
                <select
                  value={triageStatus}
                  onChange={(e) => setTriageStatus(e.target.value as FindingStatus)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="mitigated">Mitigated</option>
                  <option value="false_positive">False Positive</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Analyst Notes
                </label>
                <textarea
                  rows={3}
                  value={analystNotes}
                  onChange={(e) => setAnalystNotes(e.target.value)}
                  placeholder="Document secret rotation, false-positive reason, or PR fix link..."
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTriage}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
                >
                  {savingTriage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Triage</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
