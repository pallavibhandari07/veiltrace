import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { Policy, PolicyCategory, Severity } from '../types';
import { SeverityBadge } from '../components/RiskBadge';

export const PoliciesPage: React.FC = () => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PolicyCategory>('custom');
  const [severity, setSeverity] = useState<Severity>('high');
  const [pattern, setPattern] = useState('');
  const [frameworks, setFrameworks] = useState('SOC2, DPDP');
  const [action, setAction] = useState<Policy['action']>('redact');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const res = await api.listPolicies();
      setPolicies(res.policies);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load policies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handleToggle = async (policy: Policy) => {
    try {
      const { policy: updated } = await api.updatePolicy(policy._id, {
        enabled: !policy.enabled,
      });
      setPolicies((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update policy');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const { policy } = await api.createPolicy({
        name: name.trim(),
        category,
        severity,
        pattern: pattern.trim(),
        complianceFrameworks: frameworks
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        action,
        description: description.trim(),
      });
      setPolicies((prev) => [policy, ...prev]);
      setName('');
      setPattern('');
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create policy');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deletePolicy(id);
      setPolicies((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete policy');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Custom Policy Creator */}
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white mb-1">Create Custom Regex Policy</h2>
        <p className="text-xs text-slate-400 mb-4">
          Custom policies run automatically inside both the Data Scanner and Prompt Firewall.
        </p>

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Policy Name (e.g. Internal Patient ID)"
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          />
          <input
            type="text"
            required
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Regex Pattern (e.g. PAT-[0-9]{6})"
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 font-mono text-xs text-white"
          />
          <input
            type="text"
            value={frameworks}
            onChange={(e) => setFrameworks(e.target.value)}
            placeholder="Frameworks (SOC2, DPDP, HIPAA)"
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PolicyCategory)}
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          >
            <option value="custom">Category: Custom</option>
            <option value="secret">Category: Secret</option>
            <option value="pii">Category: PII</option>
            <option value="financial">Category: Financial</option>
            <option value="healthcare">Category: Healthcare</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          >
            <option value="critical">Severity: Critical</option>
            <option value="high">Severity: High</option>
            <option value="medium">Severity: Medium</option>
            <option value="low">Severity: Low</option>
          </select>

          <select
            value={action}
            onChange={(e) => setAction(e.target.value as Policy['action'])}
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          >
            <option value="redact">Action: Redact</option>
            <option value="block">Action: Block Prompt</option>
            <option value="alert">Action: Alert Only</option>
          </select>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description / compliance rationale"
            className="md:col-span-2 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          />

          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Add Policy</span>
          </button>
        </form>
      </div>

      {/* Policies List */}
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
        <h3 className="text-sm font-semibold text-white mb-4">
          Active &amp; Baseline Policies ({policies.length})
        </h3>
        {loading ? (
          <div className="h-32 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
            <span>Loading policies...</span>
          </div>
        ) : (
          <div className="space-y-3">
            {policies.map((p) => (
              <div
                key={p._id}
                className="p-4 rounded-xl bg-[#070B14] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">{p.name}</span>
                    <SeverityBadge severity={p.severity} />
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono text-slate-300 uppercase">
                      {p.action}
                    </span>
                    {p.isBuiltIn && (
                      <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 text-[10px] font-semibold uppercase">
                        Baseline
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{p.description}</p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    Pattern: {p.pattern}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      p.enabled
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {p.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  {!p.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                      title="Delete custom policy"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
