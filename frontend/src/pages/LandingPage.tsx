import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  GitBranch,
  Lock,
  Shield,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: 'Hybrid Secret & PII Scanner',
    desc: 'Combines Luhn & Verhoeff checksums, Shannon entropy, and regex rules with Gemini contextual reasoning to distinguish real leaks from test fixtures.',
  },
  {
    icon: ShieldAlert,
    title: 'AI Prompt Firewall Gateway',
    desc: 'Intercepts LLM prompts via UI or x-api-key REST API, masks PII into reversible tokens, and blocks jailbreak/prompt-injection attempts.',
  },
  {
    icon: GitBranch,
    title: 'Interactive Data Lineage',
    desc: 'Traces how sensitive entities move from repositories, logs, and CSVs through policy guardrails into AI assistants and cloud sinks.',
  },
  {
    icon: Lock,
    title: 'Compliance & Incident Triage',
    desc: 'Maps exposures across India DPDP, GDPR, PCI-DSS, HIPAA, and SOC 2 with analyst notes, custom regex policies, and immutable audit logs.',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/70 bg-[#060913]/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">VeilTrace</span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors"
              >
                <span>Open Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors"
                >
                  <span>Launch Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI-Native Data Security Posture & Prompt Governance</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
              Stop secret &amp; PII leaks before they hit{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                production logs or LLMs
              </span>
              .
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              VeilTrace pairs deterministic checksum, entropy, and pattern scanning with Gemini
              contextual risk analysis. Inspect files, sanitize AI prompts in real time, trace data
              lineage, and triage incidents from one SecOps console.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/app' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors shadow-lg shadow-cyan-500/20"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Free Workspace'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium text-sm transition-colors"
              >
                <Terminal className="w-4 h-4 text-cyan-400" />
                <span>Sign In to Console</span>
              </Link>
            </div>
          </motion.div>

          {/* Pipeline Architecture Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mt-14 rounded-2xl bg-[#0D1322] border border-slate-800/90 p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-800">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                Hybrid Detection Pipeline
              </span>
              <span className="text-xs text-slate-400">
                Zero raw secrets persisted • Masked previews &amp; SHA-256 fingerprints
              </span>
            </div>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                {
                  step: '01 · Ingest',
                  title: 'Payload, File or Prompt',
                  detail: 'Text, .env, .json, .csv, .log or REST x-api-key prompt traffic',
                },
                {
                  step: '02 · Deterministic',
                  title: 'Entropy & Checksums',
                  detail: 'Luhn cards, Verhoeff Aadhaar, AWS/GitHub/JWT keys & custom regex',
                },
                {
                  step: '03 · Gemini AI',
                  title: 'Contextual Risk Brief',
                  detail: 'Separates mock test data from real leaks & maps DPDP / GDPR impact',
                },
                {
                  step: '04 · Govern',
                  title: 'Lineage & Remediation',
                  detail: 'Tokenized redaction, blocked jailbreaks & triaged findings in MongoDB',
                },
              ].map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-xl bg-[#070B14] border border-slate-800/80 p-4"
                >
                  <span className="text-[11px] font-mono text-cyan-400">{stage.step}</span>
                  <h3 className="mt-1.5 font-semibold text-sm text-white">{stage.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{stage.detail}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="py-16 border-t border-slate-800/60 bg-[#080C18]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Built for modern engineering &amp; AI security teams
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Every module runs against live MongoDB Atlas persistence and structured Gemini AI
              evaluation with graceful deterministic fallback.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl bg-[#0D1322] border border-slate-800/80 p-6 flex gap-4"
                >
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{cap.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{cap.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-xl bg-[#0D1322] border border-slate-800 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              {['India DPDP Act', 'GDPR', 'PCI-DSS', 'HIPAA', 'SOC 2', 'OWASP LLM-01'].map(
                (fw) => (
                  <span key={fw} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {fw}
                  </span>
                )
              )}
            </div>
            <Link
              to={user ? '/app' : '/auth?mode=register'}
              className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 shrink-0"
            >
              <span>Start Scanning</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
