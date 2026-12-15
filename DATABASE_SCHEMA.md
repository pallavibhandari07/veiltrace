# Database Schema Design: VeilTrace

**Database Engine:** MongoDB Atlas (Mongoose ODM)  
**Design Principles:** Strict tenant/user ownership (`userId`), indexed query paths for pagination/filtering, hashed credentials & API keys, immutable audit events, and zero raw unmasked secret persistence where avoidable (masked preview + hash fingerprint stored for findings).

---

## Collections Overview

1. `users` — Account identity, hashed password, role, organization metadata.
2. `projects` — Monitored applications, repositories, cloud buckets, or LLM endpoints.
3. `policies` — Built-in and user-defined detection & compliance policies.
4. `scanjobs` — Scan execution metadata, AI summary, posture risk score, and redacted payload output.
5. `findings` — Individual detected PII/secret/injection entities linked to a `ScanJob` and `Project`.
6. `lineageevents` — Directed graph records (`source -> policy/action -> destination`) tracking sensitive data flow.
7. `apikeys` — Scoped programmatic API keys stored as SHA-256 hashes with prefix display.
8. `auditlogs` — Security and triage activity trail.

---

## Detailed Schemas & Indexes

### 1. `users`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, unique, lowercase, indexed |
| `passwordHash` | String | Required (`bcryptjs` 10+ rounds, `select: false`) |
| `organization` | String | Default `"Personal Workspace"` |
| `role` | String | Enum `["admin", "analyst"]`, default `"admin"` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

---

### 2. `projects`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `name` | String | Required, trimmed (e.g., `"Customer Support LLM"`) |
| `environment` | String | Enum `["production", "staging", "development"]`, default `"production"` |
| `sourceType` | String | Enum `["llm_gateway", "github_repo", "cloud_storage", "api_logs", "dataset"]` |
| `description` | String | Max 300 chars |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Index:** `{ userId: 1, name: 1 }`

---

### 3. `policies`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `name` | String | Required (e.g., `"India DPDP PII Protection"`) |
| `category` | String | Enum `["secret", "pii", "financial", "healthcare", "prompt_injection", "custom"]` |
| `severity` | String | Enum `["critical", "high", "medium", "low"]` |
| `pattern` | String | Regex string or keyword pattern (validated for safe compilation) |
| `complianceFrameworks` | [String] | e.g., `["DPDP", "GDPR", "SOC2", "HIPAA"]` |
| `action` | String | Enum `["block", "redact", "alert"]`, default `"redact"` |
| `enabled` | Boolean | Default `true` |
| `isBuiltIn` | Boolean | Default `false` |
| `description` | String | Rule rationale |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Index:** `{ userId: 1, enabled: 1, category: 1 }`

---

### 4. `scanjobs`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `projectId` | ObjectId | Ref `Project`, required, indexed |
| `scanType` | String | Enum `["text", "file", "prompt_firewall"]` |
| `sourceLabel` | String | e.g., `"GitHub PR #42"` or `"support_dump.csv"` |
| `destinationLabel` | String | e.g., `"Gemini LLM Gateway"` or `"Internal S3"` |
| `contentHash` | String | SHA-256 of input payload (deduplication & integrity) |
| `payloadSizeBytes` | Number | Input byte count |
| `riskScore` | Number | 0–100 computed score |
| `findingCount` | Number | Count of findings |
| `aiStatus` | String | Enum `["verified", "degraded_deterministic", "skipped"]` |
| `aiSummary` | String | Gemini contextual security brief |
| `aiModel` | String | Model identifier used (e.g. `"gemini-2.5-flash"`) |
| `isLikelyTestData` | Boolean | AI assessment flag |
| `complianceImpact` | [String] | Aggregated frameworks triggered |
| `remediationSteps` | [String] | AI-generated remediation checklist |
| `redactedPreview` | String | Sanitized payload output (safe to store/display) |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Indexes:** `{ userId: 1, createdAt: -1 }`, `{ userId: 1, projectId: 1, createdAt: -1 }`

---

### 5. `findings`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `projectId` | ObjectId | Ref `Project`, required, indexed |
| `scanJobId` | ObjectId | Ref `ScanJob`, required, indexed |
| `policyId` | ObjectId | Ref `Policy`, optional |
| `entityType` | String | e.g., `"AWS_ACCESS_KEY"`, `"AADHAAR"`, `"EMAIL"`, `"PROMPT_INJECTION"` |
| `category` | String | Enum `["secret", "pii", "financial", "healthcare", "prompt_injection", "custom"]` |
| `severity` | String | Enum `["critical", "high", "medium", "low"]`, indexed |
| `status` | String | Enum `["open", "investigating", "mitigated", "false_positive"]`, default `"open"`, indexed |
| `maskedValue` | String | Masked preview (e.g., `AKIA************MPLE`) — raw secret never stored |
| `valueFingerprint` | String | Short SHA-256 hash prefix for correlation |
| `lineNumber` | Number | Line offset in scanned payload |
| `contextSnippet` | String | Redacted surrounding context line |
| `confidence` | Number | 0.0–1.0 detection confidence |
| `complianceFrameworks` | [String] | Triggered frameworks |
| `aiRationale` | String | Contextual risk explanation |
| `analystNotes` | String | Triage notes added by user |
| `resolvedAt` | Date | Set when moved to `mitigated` or `false_positive` |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Indexes:**
- `{ userId: 1, status: 1, severity: 1, createdAt: -1 }`
- `{ userId: 1, projectId: 1, category: 1 }`

---

### 6. `lineageevents`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `projectId` | ObjectId | Ref `Project`, required |
| `scanJobId` | ObjectId | Ref `ScanJob`, required |
| `sourceNode` | String | Origin label (e.g., `"Uploaded CSV: payroll.csv"`) |
| `detectorStage` | String | e.g., `"VeilTrace Hybrid Guard"` |
| `destinationNode` | String | Target sink (e.g., `"Gemini Prompt Firewall"`) |
| `actionTaken` | String | Enum `["allowed", "redacted", "blocked", "flagged"]` |
| `highestSeverity` | String | Enum `["critical", "high", "medium", "low", "none"]` |
| `entityTypes` | [String] | Distinct entity categories detected in flow |
| `createdAt` | Date | `timestamps: true` |

**Index:** `{ userId: 1, createdAt: -1 }`

---

### 7. `apikeys`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `projectId` | ObjectId | Ref `Project`, required |
| `name` | String | Required (e.g., `"CI/CD Guardrail Key"`) |
| `keyPrefix` | String | First 12 chars (e.g., `"vt_live_9a2f"`) |
| `keyHash` | String | Required, unique SHA-256 hash of raw key |
| `lastUsedAt` | Date | Updated on API key authentication |
| `revokedAt` | Date | Null if active |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Index:** `{ keyHash: 1 }` (unique), `{ userId: 1, createdAt: -1 }`

---

### 8. `auditlogs`
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `action` | String | e.g., `"SCAN_EXECUTED"`, `"FINDING_TRIAGED"`, `"PROMPT_BLOCKED"`, `"API_KEY_CREATED"` |
| `resourceType` | String | `"scan"`, `"finding"`, `"policy"`, `"project"`, `"api_key"`, `"guard"` |
| `resourceId` | String | Stringified ObjectId |
| `details` | String | Human-readable summary |
| `createdAt` | Date | `timestamps: true` |

**Index:** `{ userId: 1, createdAt: -1 }`
