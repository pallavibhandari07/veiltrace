import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, KeyRound, Loader2, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { ApiKeyItem, Project } from '../types';
import { formatDateTime } from '../utils/formatters';

export const ApiKeysPage: React.FC = () => {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [newPlainKey, setNewPlainKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.listApiKeys(), api.listProjects()])
      .then(([kRes, pRes]) => {
        setKeys(kRes.apiKeys);
        setProjects(pRes.projects);
        if (pRes.projects.length > 0) setProjectId(pRes.projects[0]._id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load API keys'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    setError('');
    setCreating(true);
    try {
      const res = await api.createApiKey({ projectId, name: name.trim() });
      setKeys((prev) => [res.apiKey, ...prev]);
      setNewPlainKey(res.plainTextKey);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await api.revokeApiKey(id);
      setKeys((prev) =>
        prev.map((k) => (k._id === id ? { ...k, revokedAt: new Date().toISOString() } : k))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke key');
    }
  };

  const handleCopy = () => {
    if (!newPlainKey) return;
    navigator.clipboard.writeText(newPlainKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Generate Guardrail API Key</h2>
          <p className="text-xs text-slate-400">
            Keys are SHA-256 hashed in MongoDB. Use <code className="text-cyan-300">x-api-key</code>{' '}
            to call the Prompt Firewall programmatically from Node, Python, or CI pipelines.
          </p>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key Label (e.g. Support Bot Proxy)"
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          />
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Generate API Key</span>
          </button>
        </form>

        {newPlainKey && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">
                Copy your API key now — it will not be displayed again
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs text-emerald-200 hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Key'}</span>
              </button>
            </div>
            <code className="block p-2.5 rounded bg-[#070B14] font-mono text-xs text-emerald-300 break-all">
              {newPlainKey}
            </code>
          </div>
        )}

        <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Example REST Integration
          </p>
          <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto">{`curl -X POST ${apiBase}/guard/inspect \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${newPlainKey || 'vt_live_your_key_here'}" \\
  -d '{"prompt":"Summarize order for user@example.com","runSafeModel":true}'`}</pre>
        </div>
      </div>

      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Issued API Keys ({keys.length})</h3>
        {loading ? (
          <div className="h-28 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
            <span>Loading keys...</span>
          </div>
        ) : keys.length === 0 ? (
          <p className="text-xs text-slate-500">No API keys created yet.</p>
        ) : (
          <div className="space-y-2.5">
            {keys.map((k) => (
              <div
                key={k._id}
                className="p-3.5 rounded-lg bg-[#070B14] border border-slate-800 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{k.name}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {k.keyPrefix}... · Last used: {formatDateTime(k.lastUsedAt)}
                    </p>
                  </div>
                </div>

                {k.revokedAt ? (
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-300 text-[11px] font-medium">
                    Revoked
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRevoke(k._id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Revoke</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
