import type {
  ApiKeyItem,
  AuditLogItem,
  Finding,
  FindingStatus,
  LineageEdge,
  LineageEvent,
  LineageNode,
  OverviewAnalytics,
  PaginationMeta,
  Policy,
  Project,
  ScanJob,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const HEALTH_URL = API_BASE.replace(/\/api\/v1\/?$/, '/api/health');

const TOKEN_STORAGE_KEY = 'veiltrace_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    const detailText = Array.isArray(payload?.error?.details)
      ? payload.error.details.map((d: { message?: string }) => d.message || d).join('; ')
      : '';
    const msg = payload?.error?.message || `Request failed (${res.status})`;
    throw new Error(detailText ? `${msg}: ${detailText}` : msg);
  }

  return payload.data as T;
}

export const api = {
  health: async () => {
    const res = await fetch(HEALTH_URL);
    const json = await res.json();
    return json.data as {
      service: string;
      status: string;
      database: string;
      aiConfigured: boolean;
      aiModel: string;
      timestamp: string;
    };
  },

  // Auth
  register: (body: { name: string; email: string; password: string; organization?: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getMe: () => request<{ user: User }>('/auth/me'),
  updateProfile: (body: { name?: string; organization?: string }) =>
    request<{ user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Projects
  listProjects: () => request<{ projects: Project[] }>('/projects'),
  createProject: (body: {
    name: string;
    environment: Project['environment'];
    sourceType: Project['sourceType'];
    description?: string;
  }) =>
    request<{ project: Project }>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteProject: (id: string) =>
    request<{ deletedId: string }>(`/projects/${id}`, { method: 'DELETE' }),

  // Scans
  runTextScan: (body: {
    projectId: string;
    sourceLabel: string;
    destinationLabel: string;
    content: string;
    enableAiAnalysis: boolean;
  }) =>
    request<{
      scanJob: ScanJob;
      findings: Finding[];
      lineageEvent: LineageEvent;
    }>('/scans', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  runFileScan: (formData: FormData) =>
    request<{
      scanJob: ScanJob;
      findings: Finding[];
      lineageEvent: LineageEvent;
    }>('/scans', {
      method: 'POST',
      body: formData,
    }),
  listScans: (params?: { page?: number; limit?: number; projectId?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.projectId) qs.set('projectId', params.projectId);
    if (params?.q) qs.set('q', params.q);
    return request<{ scans: ScanJob[]; pagination: PaginationMeta }>(`/scans?${qs.toString()}`);
  },
  getScanById: (id: string) =>
    request<{ scanJob: ScanJob; findings: Finding[] }>(`/scans/${id}`),

  // Prompt Firewall
  inspectPrompt: (body: {
    projectId?: string;
    prompt: string;
    sourceLabel?: string;
    destinationLabel?: string;
    runSafeModel?: boolean;
  }) =>
    request<{
      decision: 'allowed' | 'redacted' | 'blocked';
      blocked: boolean;
      sanitizedPrompt: string;
      tokenMap: Array<{ token: string; entityType: string; maskedValue: string }>;
      scanJob: ScanJob;
      findings: Finding[];
      safeModelResponse: {
        executed: boolean;
        model: string;
        output: string;
        warning: string;
      } | null;
    }>('/guard/inspect', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Findings
  listFindings: (params?: {
    page?: number;
    limit?: number;
    severity?: string;
    status?: string;
    category?: string;
    projectId?: string;
    q?: string;
    sort?: 'newest' | 'oldest';
  }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.severity) qs.set('severity', params.severity);
    if (params?.status) qs.set('status', params.status);
    if (params?.category) qs.set('category', params.category);
    if (params?.projectId) qs.set('projectId', params.projectId);
    if (params?.q) qs.set('q', params.q);
    if (params?.sort) qs.set('sort', params.sort);
    return request<{ findings: Finding[]; pagination: PaginationMeta }>(
      `/findings?${qs.toString()}`
    );
  },
  updateFinding: (id: string, body: { status?: FindingStatus; analystNotes?: string }) =>
    request<{ finding: Finding }>(`/findings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Policies
  listPolicies: () => request<{ policies: Policy[] }>('/policies'),
  createPolicy: (body: {
    name: string;
    category: Policy['category'];
    severity: Policy['severity'];
    pattern: string;
    complianceFrameworks: string[];
    action: Policy['action'];
    description?: string;
  }) =>
    request<{ policy: Policy }>('/policies', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updatePolicy: (id: string, body: Partial<Policy>) =>
    request<{ policy: Policy }>(`/policies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deletePolicy: (id: string) =>
    request<{ deletedId: string }>(`/policies/${id}`, { method: 'DELETE' }),

  // Analytics & Lineage & Audits
  getOverview: () => request<OverviewAnalytics>('/analytics/overview'),
  getLineage: (projectId?: string) =>
    request<{ nodes: LineageNode[]; edges: LineageEdge[]; events: LineageEvent[] }>(
      `/analytics/lineage${projectId ? `?projectId=${projectId}` : ''}`
    ),
  getAuditLogs: (page = 1) =>
    request<{ logs: AuditLogItem[]; pagination: PaginationMeta }>(`/audit-logs?page=${page}`),

  // API Keys
  listApiKeys: () => request<{ apiKeys: ApiKeyItem[] }>('/api-keys'),
  createApiKey: (body: { projectId: string; name: string }) =>
    request<{ apiKey: ApiKeyItem; plainTextKey: string }>('/api-keys', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  revokeApiKey: (id: string) =>
    request<{ revokedId: string }>(`/api-keys/${id}`, { method: 'DELETE' }),
};
