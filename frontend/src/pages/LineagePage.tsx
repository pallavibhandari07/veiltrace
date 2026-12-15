import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, GitBranch, Loader2, Shield } from 'lucide-react';
import { api } from '../services/api';
import type { LineageEdge, LineageEvent, LineageNode, Project } from '../types';
import { SeverityBadge } from '../components/RiskBadge';
import { formatDateTime } from '../utils/formatters';

const ACTION_BADGE: Record<string, string> = {
  allowed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  redacted: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  flagged: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  blocked: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const LineagePage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [data, setData] = useState<{
    nodes: LineageNode[];
    edges: LineageEdge[];
    events: LineageEvent[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listProjects()
      .then((res) => setProjects(res.projects))
      .catch(() => {});
  }, []);

  const loadLineage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getLineage(projectId || undefined);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lineage graph');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadLineage();
  }, [loadLineage]);

  const sources = data?.nodes.filter((n) => n.stage === 'source') || [];
  const detectors = data?.nodes.filter((n) => n.stage === 'detector') || [];
  const destinations = data?.nodes.filter((n) => n.stage === 'destination') || [];

  const filteredEvents = (data?.events || []).filter((ev) => {
    if (!selectedNodeId) return true;
    return (
      `src:${ev.sourceNode}` === selectedNodeId ||
      `det:${ev.detectorStage}` === selectedNodeId ||
      `dst:${ev.destinationNode}` === selectedNodeId
    );
  });

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white">Interactive Data Lineage Graph</h2>
          <p className="text-xs text-slate-400">
            Click any origin source or destination node to filter sensitive data flow events.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedNodeId && (
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="text-xs text-cyan-400 hover:text-cyan-300"
            >
              Clear node filter
            </button>
          )}
          <select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setSelectedNodeId(null);
            }}
            className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-56 flex items-center justify-center text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
          <span>Building lineage topology...</span>
        </div>
      ) : !data || data.events.length === 0 ? (
        <div className="rounded-xl bg-[#0D1322] border border-dashed border-slate-700 p-10 text-center">
          <GitBranch className="w-8 h-8 text-slate-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-300">No lineage edges recorded yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Run a text/file scan or Prompt Firewall check to trace Source → Guardrail → Destination
            flows.
          </p>
        </div>
      ) : (
        <>
          {/* 3-Stage Topology Flow */}
          <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Stage 1: Sources */}
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  1. Origin Sources ({sources.length})
                </p>
                <div className="space-y-2.5">
                  {sources.map((node) => {
                    const active = selectedNodeId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(active ? null : node.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400'
                            : 'bg-[#070B14] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-white truncate">
                            {node.label}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {node.eventCount}x
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <SeverityBadge severity={node.highestSeverity} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stage 2: Guardrail Control Plane */}
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  2. Policy &amp; AI Control Plane
                </p>
                <div className="space-y-2.5">
                  {detectors.map((node) => (
                    <div
                      key={node.id}
                      className="p-4 rounded-xl bg-gradient-to-br from-cyan-500/10 to-blue-600/10 border border-cyan-500/30 text-center"
                    >
                      <Shield className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-white">{node.label}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {node.eventCount} total payload inspections
                      </p>
                      <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-cyan-300">
                        <span>Entropy</span>
                        <span>·</span>
                        <span>Checksums</span>
                        <span>·</span>
                        <span>Gemini AI</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stage 3: Destinations */}
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  3. Destination Sinks ({destinations.length})
                </p>
                <div className="space-y-2.5">
                  {destinations.map((node) => {
                    const active = selectedNodeId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(active ? null : node.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400'
                            : 'bg-[#070B14] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-white truncate">
                            {node.label}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {node.eventCount}x
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <SeverityBadge severity={node.highestSeverity} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Lineage Flow Ledger */}
          <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
            <h3 className="text-sm font-semibold text-white mb-4">
              Lineage Flow Events ({filteredEvents.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2.5 font-medium">Data Flow Path</th>
                    <th className="pb-2.5 font-medium">Action</th>
                    <th className="pb-2.5 font-medium">Highest Severity</th>
                    <th className="pb-2.5 font-medium">Entities Detected</th>
                    <th className="pb-2.5 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredEvents.map((ev) => (
                    <tr key={ev._id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 pr-3 text-slate-200">
                        <span className="font-medium">{ev.sourceNode}</span>
                        <ArrowRight className="w-3 h-3 inline mx-1.5 text-slate-500" />
                        <span className="text-cyan-400">{ev.detectorStage}</span>
                        <ArrowRight className="w-3 h-3 inline mx-1.5 text-slate-500" />
                        <span className="font-medium">{ev.destinationNode}</span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase border ${
                            ACTION_BADGE[ev.actionTaken] || ACTION_BADGE.flagged
                          }`}
                        >
                          {ev.actionTaken}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <SeverityBadge severity={ev.highestSeverity} />
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                        {ev.entityTypes.length > 0 ? ev.entityTypes.join(', ') : 'Clean'}
                      </td>
                      <td className="py-2.5 text-slate-400 whitespace-nowrap">
                        {formatDateTime(ev.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
