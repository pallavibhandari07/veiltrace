export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type FindingStatus = 'open' | 'investigating' | 'mitigated' | 'false_positive';
export type PolicyCategory =
  | 'secret'
  | 'pii'
  | 'financial'
  | 'healthcare'
  | 'prompt_injection'
  | 'custom';

export interface User {
  id: string;
  name: string;
  email: string;
  organization: string;
  role: 'admin' | 'analyst';
  createdAt: string;
}

export interface Project {
  _id: string;
  name: string;
  environment: 'production' | 'staging' | 'development';
  sourceType: 'llm_gateway' | 'github_repo' | 'cloud_storage' | 'api_logs' | 'dataset';
  description: string;
  createdAt: string;
  stats?: {
    totalScans: number;
    avgRiskScore: number;
    openFindings: number;
  };
}

export interface Policy {
  _id: string;
  name: string;
  category: PolicyCategory;
  severity: Severity;
  pattern: string;
  complianceFrameworks: string[];
  action: 'block' | 'redact' | 'alert';
  enabled: boolean;
  isBuiltIn: boolean;
  description: string;
  createdAt: string;
}

export interface Finding {
  _id: string;
  projectId: string | { _id: string; name: string; environment: string };
  scanJobId: string;
  entityType: string;
  category: PolicyCategory;
  severity: Severity;
  status: FindingStatus;
  maskedValue: string;
  valueFingerprint: string;
  lineNumber: number;
  contextSnippet: string;
  confidence: number;
  complianceFrameworks: string[];
  aiRationale: string;
  analystNotes: string;
  resolvedAt: string | null;
  createdAt: string;
}

export interface ScanJob {
  _id: string;
  projectId: string | { _id: string; name: string; environment: string };
  scanType: 'text' | 'file' | 'prompt_firewall';
  sourceLabel: string;
  destinationLabel: string;
  contentHash: string;
  payloadSizeBytes: number;
  riskScore: number;
  findingCount: number;
  aiStatus: 'verified' | 'degraded_deterministic' | 'skipped';
  aiSummary: string;
  aiModel: string;
  aiWarning: string;
  isLikelyTestData: boolean;
  complianceImpact: string[];
  remediationSteps: string[];
  redactedPreview: string;
  firewallDecision: 'allowed' | 'redacted' | 'blocked' | 'n/a';
  createdAt: string;
}

export interface LineageNode {
  id: string;
  label: string;
  stage: 'source' | 'detector' | 'destination';
  eventCount: number;
  highestSeverity: Severity | 'none';
}

export interface LineageEdge {
  id: string;
  source: string;
  target: string;
  actionTaken: 'allowed' | 'redacted' | 'blocked' | 'flagged' | 'inspected';
  severity: Severity | 'none';
  count: number;
}

export interface LineageEvent {
  _id: string;
  projectId?: { _id: string; name: string; environment: string };
  scanJobId: string;
  sourceNode: string;
  detectorStage: string;
  destinationNode: string;
  actionTaken: 'allowed' | 'redacted' | 'blocked' | 'flagged';
  highestSeverity: Severity | 'none';
  entityTypes: string[];
  createdAt: string;
}

export interface OverviewAnalytics {
  summary: {
    postureScore: number;
    totalScans: number;
    totalProjects: number;
    activePolicies: number;
    openFindings: number;
    avgRiskScore: number;
    blockedPrompts: number;
  };
  severityCounts: Record<Severity, number>;
  statusCounts: Record<FindingStatus, number>;
  topEntities: Array<{ entityType: string; count: number }>;
  complianceExposure: Array<{ framework: string; count: number }>;
  trend: Array<{ date: string; scans: number; findings: number; avgRisk: number }>;
  recentScans: ScanJob[];
}

export interface ApiKeyItem {
  _id: string;
  name: string;
  keyPrefix: string;
  projectId: { _id: string; name: string; environment: string } | string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  _id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
