import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  FileUp,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import type { Finding, Project, ScanJob } from '../types';
import { SeverityBadge } from '../components/RiskBadge';
import { formatBytes, formatEntityName } from '../utils/formatters';

const buildSampleLeakPayload = () => {
  const demoAws = ['AKIA', 'IOSFODNN7REALKEY'].join('');
  const demoAwsSecret = ['wJalrXUtnFEMI', 'K7MDENG', 'bPxRfiCYEXAMPLEKEY'].join('/');
  const demoStripe = ['sk', 'live', '9876543210abcdefABCDEF1234'].join('_');
  return [
    '# Incident export from staging-billing-worker',
    `AWS_ACCESS_KEY_ID=${demoAws}`,
    `AWS_SECRET_ACCESS_KEY=${demoAwsSecret}`,
    `STRIPE_SECRET_KEY=${demoStripe}`,
    'CUSTOMER_EMAIL=rohan.mehta@fintech-client.in',
    'CUSTOMER_PAN=ABCDE1234F',
    'SUPPORT_PHONE=+91-9876543210',
  ].join('\n');
};

export const ScannerPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [sourceLabel, setSourceLabel] = useState('GitHub PR #104 Diff');
  const [destinationLabel, setDestinationLabel] = useState('Staging Log Store');
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [enableAi, setEnableAi] = useState(true);

  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{ scanJob: ScanJob; findings: Finding[] } | null>(null);

  useEffect(() => {
    api
      .listProjects()
      .then((res) => {
        setProjects(res.projects);
        if (res.projects.length > 0) {
          setProjectId(res.projects[0]._id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load projects'));
  }, []);

  const handleRunScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) {
      setError('Select a target project first');
      return;
    }
    setError('');
    setScanning(true);

    try {
      if (mode === 'text') {
        const res = await api.runTextScan({
          projectId,
          sourceLabel: sourceLabel.trim() || 'Manual Payload Paste',
          destinationLabel: destinationLabel.trim() || 'VeilTrace Audit',
          content,
          enableAiAnalysis: enableAi,
        });
        setResult({ scanJob: res.scanJob, findings: res.findings });
      } else {
        if (!selectedFile) {
          throw new Error('Please choose a text, JSON, CSV, ENV, or log file (max 2 MB)');
        }
        const formData = new FormData();
        formData.append('projectId', projectId);
        formData.append('sourceLabel', sourceLabel.trim() || `File: ${selectedFile.name}`);
        formData.append('destinationLabel', destinationLabel.trim() || 'VeilTrace File Quarantine');
        formData.append('enableAiAnalysis', String(enableAi));
        formData.append('file', selectedFile);
        const res = await api.runFileScan(formData);
        setResult({ scanJob: res.scanJob, findings: res.findings });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan execution failed');
    } finally {
      setScanning(false);
    }
  };

  const handleCopyRedacted = () => {
    if (!result?.scanJob.redactedPreview) return;
    navigator.clipboard.writeText(result.scanJob.redactedPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              Deep Sensitive Data &amp; Secret Scanner
            </h2>
            <p className="text-xs text-slate-400">
              Runs regex, Shannon entropy, and Luhn/Verhoeff checksum validation + Gemini
              contextual risk analysis.
            </p>
          </div>
          <div className="flex p-1 rounded-lg bg-[#070B14] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 ${
                mode === 'text' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Text / Code</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 ${
                mode === 'file' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>File Upload</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRunScan} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.environment})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Lineage Source Label
              </label>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g. GitHub PR #42"
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Lineage Destination Label
              </label>
              <input
                type="text"
                value={destinationLabel}
                onChange={(e) => setDestinationLabel(e.target.value)}
                placeholder="e.g. Cloud S3 Export"
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {mode === 'text' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Payload, Log Snippet, Config, or CSV Text
                </label>
                <button
                  type="button"
                  onClick={() => setContent(buildSampleLeakPayload())}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  Load Realistic Leak Sample
                </button>
              </div>
              <textarea
                rows={7}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste logs, .env variables, JSON payloads, or customer exports here..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 font-mono text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-700 bg-[#070B14] p-6 text-center">
              <FileUp className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
              <p className="text-sm text-slate-200 font-medium">
                {selectedFile
                  ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                  : 'Select a file to inspect (.txt, .json, .csv, .env, .md, .log, .yaml, .js, .ts, .py)'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Max size 2 MB · Raw file contents are inspected in memory and never stored unmasked
              </p>
              <input
                type="file"
                accept=".txt,.json,.csv,.env,.md,.log,.yaml,.yml,.js,.ts,.py"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                  if (f) setSourceLabel(`File: ${f.name}`);
                }}
                className="mt-4 text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300 hover:file:bg-slate-700"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={enableAi}
                onChange={(e) => setEnableAi(e.target.checked)}
                className="rounded border-slate-700 bg-[#070B14] text-cyan-500 focus:ring-cyan-500"
              />
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Run Gemini Contextual Risk &amp; Compliance Reasoning</span>
            </label>

            <button
              type="submit"
              disabled={scanning}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              {scanning && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{scanning ? 'Analyzing Payload...' : 'Run Hybrid Scan'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Results View */}
      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-sm font-semibold text-white">AI Security Engineer Brief</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 text-xs text-slate-300">
                    AI: {result.scanJob.aiStatus}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold">
                    Risk Score: {result.scanJob.riskScore}/100
                  </span>
                </div>
              </div>

              {result.scanJob.aiWarning && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                  {result.scanJob.aiWarning}
                </p>
              )}

              <p className="text-sm text-slate-200 leading-relaxed">{result.scanJob.aiSummary}</p>

              {result.scanJob.complianceImpact.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {result.scanJob.complianceImpact.map((fw) => (
                    <span
                      key={fw}
                      className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium"
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Recommended Engineering Remediation
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                  {result.scanJob.remediationSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">Tokenized Redacted Output</h3>
                <button
                  type="button"
                  onClick={handleCopyRedacted}
                  className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="flex-1 p-3 rounded-lg bg-[#070B14] border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-auto max-h-64 whitespace-pre-wrap">
                {result.scanJob.redactedPreview}
              </pre>
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-5">
            <h3 className="text-sm font-semibold text-white mb-4">
              Detected Entities ({result.findings.length})
            </h3>
            {result.findings.length === 0 ? (
              <p className="text-xs text-emerald-400">
                No sensitive credentials, PII, or policy violations found in this payload.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="pb-2.5 font-medium">Entity Type</th>
                      <th className="pb-2.5 font-medium">Severity</th>
                      <th className="pb-2.5 font-medium">Masked Preview</th>
                      <th className="pb-2.5 font-medium">Line</th>
                      <th className="pb-2.5 font-medium">Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {result.findings.map((f) => (
                      <tr key={f._id}>
                        <td className="py-2.5 pr-3 font-mono text-slate-200">
                          {formatEntityName(f.entityType)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <SeverityBadge severity={f.severity} />
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-amber-300">{f.maskedValue}</td>
                        <td className="py-2.5 pr-3 text-slate-400 tabular-nums">L{f.lineNumber}</td>
                        <td className="py-2.5 font-mono text-[11px] text-slate-400 max-w-md truncate">
                          {f.contextSnippet}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
