import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FolderPlus, Loader2, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { AuditLogItem, Project } from '../types';
import { formatDateTime } from '../utils/formatters';

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const [projects, setProjects] = useState<Project[]>([]);
  const [projName, setProjName] = useState('');
  const [projEnv, setProjEnv] = useState<Project['environment']>('production');
  const [projSource, setProjSource] = useState<Project['sourceType']>('llm_gateway');
  const [creatingProj, setCreatingProj] = useState(false);

  const [audits, setAudits] = useState<AuditLogItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.listProjects(), api.getAuditLogs(1)])
      .then(([pRes, aRes]) => {
        setProjects(pRes.projects);
        setAudits(aRes.logs);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load settings'));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setError('');
    try {
      await api.updateProfile({ name: name.trim(), organization: organization.trim() });
      await refreshUser();
      setProfileMsg('Profile saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingProj(true);
    setError('');
    try {
      const { project } = await api.createProject({
        name: projName.trim(),
        environment: projEnv,
        sourceType: projSource,
      });
      setProjects((prev) => [project, ...prev]);
      setProjName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setCreatingProj(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setError('');
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
          <h2 className="text-base font-semibold text-white mb-4">Account &amp; Workspace Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Organization</label>
              <input
                type="text"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Email: {user?.email} ({user?.role})
              </span>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
              >
                {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
            {profileMsg && (
              <p className="text-xs text-emerald-400 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {profileMsg}
              </p>
            )}
          </form>
        </div>

        {/* Projects Management */}
        <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">Monitored Projects</h2>
          <form onSubmit={handleCreateProject} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Project Name"
              className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
            />
            <select
              value={projEnv}
              onChange={(e) => setProjEnv(e.target.value as Project['environment'])}
              className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </select>
            <select
              value={projSource}
              onChange={(e) => setProjSource(e.target.value as Project['sourceType'])}
              className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
            >
              <option value="llm_gateway">LLM Gateway</option>
              <option value="github_repo">GitHub Repo</option>
              <option value="cloud_storage">Cloud Storage</option>
              <option value="api_logs">API Logs</option>
              <option value="dataset">Dataset</option>
            </select>
            <button
              type="submit"
              disabled={creatingProj}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Add Project</span>
            </button>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {projects.map((p) => (
              <div
                key={p._id}
                className="p-3 rounded-lg bg-[#070B14] border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-medium text-white">{p.name}</span>
                  <span className="ml-2 text-slate-400">
                    ({p.environment} · {p.stats?.totalScans ?? 0} scans)
                  </span>
                </div>
                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(p._id)}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-400"
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log Trail */}
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Recent Workspace Audit Trail</h3>
        {audits.length === 0 ? (
          <p className="text-xs text-slate-500">No audit events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Action</th>
                  <th className="pb-2.5 font-medium">Resource</th>
                  <th className="pb-2.5 font-medium">Details</th>
                  <th className="pb-2.5 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {audits.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5 pr-3 font-mono text-cyan-300">{log.action}</td>
                    <td className="py-2.5 pr-3 uppercase text-[11px] text-slate-400">
                      {log.resourceType}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200">{log.details}</td>
                    <td className="py-2.5 text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
