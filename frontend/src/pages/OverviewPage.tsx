import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  FileSearch,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api';
import type { OverviewAnalytics } from '../types';
import { StatCard } from '../components/StatCard';
import { formatDateTime, formatEntityName } from '../utils/formatters';

export const OverviewPage: React.FC = () => {
  const [data, setData] = useState<OverviewAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getOverview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load posture data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
        <span>Aggregating live posture metrics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2 text-sm">
        <AlertCircle className="w-4 h-4" />
        <span>{error || 'Unable to load dashboard'}</span>
      </div>
    );
  }

  const { summary, severityCounts, topEntities, complianceExposure, trend, recentScans } = data;
  const totalOpenSev =
    severityCounts.critical + severityCounts.high + severityCounts.medium + severityCounts.low;
  const maxTrend = Math.max(1, ...trend.map((t) => Math.max(t.scans, t.findings)));

  const postureTone =
    summary.postureScore >= 80
      ? 'text-emerald-400'
      : summary.postureScore >= 55
      ? 'text-amber-400'
      : 'text-rose-400';

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Security Posture"
          value={`${summary.postureScore}/100`}
          sublabel={`${summary.activePolicies} active policies across ${summary.totalProjects} project(s)`}
          accent={summary.postureScore >= 80 ? 'emerald' : summary.postureScore >= 55 ? 'amber' : 'rose'}
          icon={<ShieldCheck className="w-5 h-5" />}
        />
        <StatCard
          label="Total Scans Run"
          value={summary.totalScans}
          sublabel={`Avg scan risk: ${summary.avgRiskScore}/100`}
          accent="cyan"
          icon={<Activity className="w-5 h-5" />}
        />
        <StatCard
          label="Active Open Findings"
          value={summary.openFindings}
          sublabel={`${severityCounts.critical} critical · ${severityCounts.high} high`}
          accent={summary.openFindings > 0 ? 'rose' : 'emerald'}
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <StatCard
          label="Blocked LLM Prompts"
          value={summary.blockedPrompts}
          sublabel="Prompt Firewall interceptions"
          accent="amber"
          icon={<ShieldAlert className="w-5 h-5" />}
        />
      </div>

      {/* Empty State Banner if no scans yet */}
      {summary.totalScans === 0 && (
        <div className="rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-600/10 border border-cyan-500/30 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Your security workspace is provisioned and ready
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Run your first payload/file scan or test the AI Prompt Firewall to populate live
              posture telemetry, compliance exposure, and data lineage graphs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/app/scanner"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs"
            >
              <FileSearch className="w-4 h-4" />
              <span>Run Data Scan</span>
            </Link>
            <Link
              to="/app/firewall"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs"
            >
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              <span>Test Prompt Firewall</span>
            </Link>
          </div>
        </div>
      )}

      {/* Middle Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 14-day Trend */}
        <div className="lg:col-span-2 rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">14-Day Scan &amp; Exposure Activity</h2>
              <p className="text-xs text-slate-400">Live MongoDB time-series aggregation</p>
            </div>
            <span className={`text-sm font-bold ${postureTone}`}>Posture {summary.postureScore}%</span>
          </div>

          {trend.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-lg">
              No scans recorded in the last 14 days yet.
            </div>
          ) : (
            <div className="h-44 flex items-end gap-2 pt-4">
              {trend.map((day) => {
                const scanH = Math.max(8, Math.round((day.scans / maxTrend) * 120));
                const findH = Math.max(4, Math.round((day.findings / maxTrend) * 120));
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                    <div className="w-full flex items-end justify-center gap-1 h-32">
                      <div
                        title={`${day.scans} scan(s)`}
                        style={{ height: `${scanH}px` }}
                        className="w-3 bg-cyan-500/80 rounded-t"
                      />
                      <div
                        title={`${day.findings} finding(s)`}
                        style={{ height: `${findH}px` }}
                        className="w-3 bg-rose-500/80 rounded-t"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 truncate max-w-full">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-3 flex items-center gap-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/80" /> Scans
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/80" /> Findings
            </span>
          </div>
        </div>

        {/* Active Severity Breakdown */}
        <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
          <h2 className="text-sm font-semibold text-white">Active Findings by Severity</h2>
          <p className="text-xs text-slate-400 mb-4">Open &amp; investigating queue</p>
          <div className="space-y-3">
            {(
              [
                ['critical', 'bg-rose-500', severityCounts.critical],
                ['high', 'bg-orange-500', severityCounts.high],
                ['medium', 'bg-amber-400', severityCounts.medium],
                ['low', 'bg-cyan-400', severityCounts.low],
              ] as const
            ).map(([sev, barColor, count]) => {
              const pct = totalOpenSev > 0 ? Math.round((count / totalOpenSev) * 100) : 0;
              return (
                <div key={sev}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="capitalize text-slate-300 font-medium">{sev}</span>
                    <span className="text-slate-400 tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Top Entities + Compliance + Recent Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
          <h2 className="text-sm font-semibold text-white mb-3">Top Detected Entity Types</h2>
          {topEntities.length === 0 ? (
            <p className="text-xs text-slate-500">No entity detections recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topEntities.map((item) => (
                <div
                  key={item.entityType}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800/70 text-xs"
                >
                  <span className="font-mono text-slate-200">
                    {formatEntityName(item.entityType)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-semibold tabular-nums">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-sm font-semibold text-white mt-6 mb-3">Compliance Exposure</h3>
          {complianceExposure.length === 0 ? (
            <p className="text-xs text-slate-500">No open compliance violations.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {complianceExposure.map((c) => (
                <span
                  key={c.framework}
                  className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium"
                >
                  {c.framework}: {c.count}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Recent Inspection Jobs</h2>
            <Link
              to="/app/findings"
              className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>Triage Findings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentScans.length === 0 ? (
            <p className="text-xs text-slate-500">Run a scan to see inspection history here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2.5 font-medium">Source → Destination</th>
                    <th className="pb-2.5 font-medium">Type</th>
                    <th className="pb-2.5 font-medium">Findings</th>
                    <th className="pb-2.5 font-medium">Risk</th>
                    <th className="pb-2.5 font-medium">AI Status</th>
                    <th className="pb-2.5 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentScans.map((scan) => (
                    <tr key={scan._id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 pr-3 text-slate-200">
                        <span className="font-medium">{scan.sourceLabel}</span>
                        <span className="text-slate-500"> → {scan.destinationLabel}</span>
                      </td>
                      <td className="py-2.5 pr-3 uppercase font-mono text-[11px] text-slate-400">
                        {scan.scanType.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-slate-200">{scan.findingCount}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-semibold text-cyan-300">
                        {scan.riskScore}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                            scan.aiStatus === 'verified'
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {scan.aiStatus}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-400 whitespace-nowrap">
                        {formatDateTime(scan.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
