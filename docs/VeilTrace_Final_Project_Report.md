# VeilTrace — Final Project Report

**Project Title:** VeilTrace — AI-Native Data Security Posture, Lineage & Prompt Governance Platform  
**Author:** Pallavi Bhandari  
**GitHub Repository:** https://github.com/pallavibhandari07/veiltrace  
**Live Frontend:** https://veiltrace-hazel.vercel.app/  
**Live Backend API:** https://veiltrace-api.onrender.com  
**Date:** December 15, 2026  

---

## 1. Abstract

The rapid adoption of Large Language Models (LLMs), cloud microservices, and third-party SaaS integrations has created a major security blind spot: engineers and business users frequently expose API keys, database connection strings, payment card numbers, and regulated Personally Identifiable Information (PII) inside logs, source exports, and AI prompts. **VeilTrace** is an original full-stack AI-native Data Security Posture Management (DSPM) and Prompt Governance platform inspired by recently funded enterprise data security startup **Matters.AI** (Pre-Series A, November 23, 2026). VeilTrace unifies a deterministic detection engine (regular expressions, Shannon entropy scoring, Luhn and Verhoeff checksums, and ReDoS-safe custom regex policies) with **Google Gemini (`gemini-3.5-flash-lite`)** contextual risk analysis, an interactive **AI Prompt Firewall**, **Data Lineage tracking**, compliance mapping, and analyst incident triage backed by **MongoDB Atlas**.

---

## 2. Introduction

Modern software teams move sensitive data across Git repositories, staging logs, analytics CSVs, and generative AI copilots. Ensuring that credentials and customer identifiers do not leak across these boundaries requires more than static string matching. VeilTrace provides security teams and developers with both an interactive web console (deployed on Vercel) and a programmatic REST API (deployed on Render) to inspect payloads before exposure, mask or block sensitive entities in real time, trace data movement from source to destination, and maintain auditable remediation records.

---

## 3. Problem Statement

1. **Credential & PII Sprawl:** Secrets (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, database URIs, JWTs, private keys) and regulated PII (Aadhaar, PAN, SSN, emails, cards) regularly leak into application logs, `.env` dumps, and LLM chats.
2. **LLM-Specific Threats:** Prompts sent to generative AI models introduce prompt-injection and system-prompt-extraction risks alongside outbound data leakage.
3. **Fragmented Visibility:** Existing point tools do not combine deterministic secret/PII masking, AI-assisted contextual risk scoring, data lineage visualization, and workspace incident triage in a single workflow.

---

## 4. Existing System and Its Limitations

- **Traditional Regex DLP Tools:** Rely exclusively on static patterns, producing high false positives on test placeholders while missing contextual severity and compliance scope.
- **CI-Only Secret Scanners (e.g., Gitleaks):** Excellent for Git repositories, but lack runtime Prompt Firewall protection, PII checksums (Verhoeff/Luhn), and analyst triage queues.
- **Stateless PII Libraries (e.g., Presidio / LLM Guard):** Provide building blocks without persistent multi-tenant project tracking, interactive lineage graphs, or integrated remediation workflows.

---

## 5. Proposed System

VeilTrace introduces a **two-stage Hybrid AI Security Pipeline** backed by persistent MongoDB telemetry:
1. **Stage 1 (Deterministic Detection & Tokenized Redaction):** Scans text, uploaded files, and LLM prompts using prioritized recognizers, Shannon entropy, checksum validators, and active workspace custom policies, replacing matches with `[REDACTED_<ENTITY>_<N>]` tokens.
2. **Stage 2 (Gemini Contextual Risk Analysis):** Receives *only* masked findings and truncated redacted excerpts wrapped inside `<redacted_payload_excerpt>` delimiters, returning Zod-validated risk scores, compliance impacts, and engineering remediation checklists—with automatic fallback to `degraded_deterministic` mode if the LLM is unavailable.

---

## 6. Objectives

1. Design and build an original full-stack SaaS application using React, TypeScript, Node.js, Express, MongoDB Atlas, and Gemini API.
2. Implement reliable deterministic detection covering secrets, database URIs, global/Indian PII, financial identifiers, and prompt-injection/extraction patterns.
3. Provide a real-time Prompt Firewall (`POST /api/v1/guard/inspect`) usable via both web UI and `x-api-key` REST integration.
4. Persist multi-tenant posture analytics, interactive Data Lineage flows, custom regex policies, findings triage, and audit logs.
5. Verify security, persistence, and responsive UX through automated unit/integration tests and live production browser testing.

---

## 7. Functional Requirements

- User registration, login, JWT persistence, and automatic workspace provisioning (1 starter project + 6 baseline policies).
- Project CRUD (`production`, `staging`, `development`) with strict `userId` ownership isolation.
- Text/code scanning and multipart file upload scanning (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`, `.yaml`, `.yml`, `.js`, `.ts`, `.py`, ≤ 2 MB).
- AI Prompt Firewall with `allowed`, `redacted`, and `blocked` decisions plus optional sanitized Gemini execution.
- Custom regex policy creation, toggling, deletion, and ReDoS validation.
- Paginated, searchable, filterable Findings Triage queue (`open`, `investigating`, `mitigated`, `false_positive`) with analyst notes.
- Interactive 3-stage Data Lineage visualizer and workspace Audit Log viewer.
- Scoped API key generation (shown once, SHA-256 hashed) and revocation.

---

## 8. Non-Functional Requirements

- **Security:** `bcryptjs` password hashing (12 rounds), Helmet headers, strict CORS allowlists, rate limiting, zero raw secret storage in `Finding` records, zero `.env` commits.
- **Reliability:** Graceful `degraded_deterministic` fallback when Gemini returns `429`/`503` or lacks an API key, plus secondary model fallback (`gemini-flash-lite-latest`).
- **Usability & Responsiveness:** Responsive dark-mode SecOps UI supporting desktop (`1440x900`) and mobile (`390x844`) viewports without horizontal overflow.
- **Maintainability:** Modular ESM controllers, services, validators, and typed React API client.

---

## 9. System Architecture

*(Full diagrams and layer breakdowns are detailed in [VeilTrace_Architecture.md](./VeilTrace_Architecture.md).)*

- **Presentation Tier:** React 19 + Vite + TypeScript SPA on Vercel.
- **Application Tier:** Express.js REST API on Render (`/api/health` and `/api/v1/*`).
- **AI Integration Tier:** `@google/genai` SDK wrapped in strict Zod output validation and XML payload isolation.
- **Data Tier:** MongoDB Atlas (`veiltrace` database) accessed via Mongoose ODM.

---

## 10. Technology Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, React Router DOM v7.
- **Backend:** Node.js 24 (ESM), Express.js 4, Mongoose 8, Zod 3, Multer 2.x, Helmet 8, CORS, `express-rate-limit`, `morgan`, `bcryptjs`, `jsonwebtoken`.
- **Database:** MongoDB Atlas.
- **AI:** Google Gemini API (`gemini-3.5-flash-lite`).

---

## 11. Module Descriptions

1. **Auth & Workspace Module (`authController.js`, `seedService.js`):** Handles account registration, bcrypt verification, JWT issuance, profile updates, and initial project/policy seeding.
2. **Posture Overview Module (`analyticsController.js`, `OverviewPage.tsx`):** Aggregates scan counts, active findings by severity/status, 14-day activity trends, top entities, and compliance exposure from MongoDB.
3. **Sensitive Data Scanner Module (`scanController.js`, `ScannerPage.tsx`):** Accepts pasted text or uploaded files in memory, runs the hybrid pipeline, and presents AI briefs, redacted previews, and findings tables.
4. **AI Prompt Firewall Module (`guardController.js`, `PromptFirewallPage.tsx`):** Enforces block/redact policies on prompts via JWT or `x-api-key` and forwards only sanitized text when safe execution is requested.
5. **Data Lineage Module (`analyticsController.js`, `LineagePage.tsx`):** Aggregates `LineageEvent` records into interactive Origin → Control Plane → Destination graphs.
6. **Policies, Findings & API Keys Modules (`policyController.js`, `findingController.js`, `apiKeyController.js`):** Manage custom rules, incident triage lifecycle, and scoped programmatic keys.

---

## 12. Hybrid Detection Algorithm

1. Load `enabled: true` policies for the authenticated workspace (`userId`).
2. Run built-in rules (if built-in categories remain enabled) plus compiled custom regex rules (`compileCustomRules`).
3. Validate checksums and context (`isValidLuhn`, `isValidVerhoeff`, `shannonEntropy >= 3.4`, `isLikelyPlaceholderValue`, and URI-authority exclusion on `EMAIL_ADDRESS`).
4. Resolve overlapping spans (`resolveOverlaps`) sorted by rule `priority` descending, then span length descending.
5. Replace accepted spans with indexed tokens (`[REDACTED_<ENTITY>_<N>]`) via `redactTextWithMatches`.
6. Compute baseline `riskScore` (capped at 100) and `shouldBlock`.
7. Invoke `analyzeScanWithGemini` on masked digests and `<redacted_payload_excerpt>` text; validate JSON with `zod`.

---

## 13. Prompt Firewall Methodology

Requests to `POST /api/v1/guard/inspect` undergo deterministic + policy evaluation before any downstream model invocation. Prompts containing `critical` secrets, `PROMPT_INJECTION`, `SYSTEM_PROMPT_EXTRACTION`, or `block`-action policy matches receive `decision: "blocked"` (`blocked: true`) and never reach Gemini. Prompts containing redactable PII receive `decision: "redacted"` and forward only `redactedText`.

---

## 14. Data Lineage Methodology

Every scan and Prompt Firewall transaction inserts a `LineageEvent` linking `sourceNode`, `detectorStage` (`VeilTrace Hybrid Guard`), and `destinationNode`, along with `actionTaken`, `highestSeverity`, and `entityTypes`. `GET /api/v1/analytics/lineage` builds deduplicated graph nodes and directed edges directly from persisted MongoDB documents.

---

## 15. Custom Policy Engine

Users define custom policies with `name`, `category`, `severity`, `pattern`, `complianceFrameworks`, `action` (`block`, `redact`, `alert`), and `description`. `isSafeRegexPattern` blocks invalid syntax, empty-string-matching regexes, and nested quantifiers (`ReDoS` prevention). Custom policies are loaded dynamically on every scan and Prompt Firewall evaluation.

---

## 16. Compliance Mapping

- **DPDP Act (India):** Aadhaar, PAN, Email, Phone, Credit Card
- **GDPR:** Email, Phone, IPv4, Credit Card, SSN, JWT
- **PCI-DSS:** Credit Card (Luhn), Stripe Keys
- **HIPAA:** US SSN, Email
- **SOC 2 / ISO 27001:** Cloud/API Secrets, AWS Access & Secret Keys, Private Keys, Database Connection Strings, Custom Policies
- **OWASP-LLM01:** `PROMPT_INJECTION`, `SYSTEM_PROMPT_EXTRACTION`

---

## 17. Database Design

Eight collections in MongoDB Atlas (`veiltrace` DB), all scoped by indexed `userId`:
`users`, `projects`, `policies`, `scanjobs`, `findings`, `lineageevents`, `apikeys`, and `auditlogs`. Full field tables and compound indexes are documented in [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md).

---

## 18. API Architecture

Base prefix `/api/v1` (plus `/api/health`):
- Auth: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/profile`
- Projects: `GET/POST /projects`, `PATCH/DELETE /projects/:id`
- Scans: `POST/GET /scans`, `GET /scans/:id`
- Firewall: `POST /guard/inspect` (`JWT` or `x-api-key`)
- Findings: `GET /findings`, `PATCH /findings/:id`
- Policies: `GET/POST /policies`, `PATCH/DELETE /policies/:id`
- Analytics & Audits: `GET /analytics/overview`, `GET /analytics/lineage`, `GET /audit-logs`
- API Keys: `GET/POST /api-keys`, `DELETE /api-keys/:id`

---

## 19. Security Implementation

- `bcryptjs` password hashing (12 rounds) and stateless JWT signing.
- SHA-256 hashing of API keys (`vt_live_...`) and content hashes (`ScanJob.contentHash`).
- Masked previews (`maskSensitiveValue`, `maskDatabaseUri`) in `Finding` documents so raw secrets are never persisted.
- XML delimiter isolation (`<redacted_payload_excerpt>`) against indirect prompt injection during AI analysis.
- Ownership checks (`{ _id, userId }`) across all user resources, plus Helmet, strict CORS, Multer 2 MB memory limit, and rate limiting.

---

## 20. Testing Methodology

Testing combined:
1. **Deterministic Unit Tests (`scanner.test.js`):** Checksums, entropy, masking, ReDoS guard, custom policies, and regression tests for Issues A, B, and C.
2. **AI Service Tests (`aiService.test.js`):** Zero-finding skip, live Gemini structured JSON verification, and missing-key deterministic fallback.
3. **Full-Stack Integration Tests (`api.integration.test.js`):** Supertest against Express + live MongoDB Atlas (`auth`, `projects`, `scans`, file upload validation, `findings` triage, `policies`, `api-keys`, `guard/inspect`, `analytics`, HTTP `400`/`401`/`404`/`409`, and cross-user workspace isolation).
4. **Build & Live Production Browser QA:** TypeScript/Vite build plus live Chrome verification on `https://veiltrace-hazel.vercel.app/`.

---

## 21. Actual Testing Results

- **Backend Test Suite (`NODE_ENV=test npm test`):** **17 / 17 passed, 0 failed** (`21.98s`).
- **Frontend Production Build (`npm run build`):** **PASS** (`tsc -b && vite build`, `1.91s`).
- **Live Render API (`https://veiltrace-api.onrender.com/api/health`):** **200 OK**, CORS `https://veiltrace-hazel.vercel.app`, Atlas `connected`, `aiConfigured: true`.
- **Live Vercel Browser QA (`https://veiltrace-hazel.vercel.app/`):** **8 / 8 checks passed** (`0` HTTP errors, `0` JS console errors) across registration, JWT persistence after refresh, custom policy persistence + scanner match, Prompt Firewall redaction + Gemini safe output, Data Lineage, logout/login, and `390x844` mobile layout.
*(Full test matrix in [VeilTrace_Testing_Report.md](./VeilTrace_Testing_Report.md).)*

---

## 22. Screenshots

Genuine screenshots captured from the running application are stored in `docs/`:
- [Live Production Dashboard](./live-production-dashboard.png)
- [Landing Page](./landing.png)
- [Posture Overview](./dashboard.png) and [Mobile View](./mobile-dashboard.png)
- [Sensitive Data Scanner](./scanner.png)
- [AI Prompt Firewall](./firewall.png)
- [Data Lineage](./lineage.png)
- [Findings Triage](./findings.png)

---

## 23. Limitations

- Deterministic prompt-injection detection covers explicit instruction-override, jailbreak, and system-prompt extraction patterns; obfuscated or multi-language adversarial prompts outside these patterns are not deterministically guaranteed.
- File scanning supports plain-text formats (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`, `.yaml`, `.yml`, `.js`, `.ts`, `.py`) up to 2 MB; binary documents (PDF/DOCX/images) are excluded in MVP.
- Multi-tenancy is isolated per individual `userId` workspace rather than multi-member team RBAC.
- Render free-tier web services experience cold-start latency (~30–50s) after periods of inactivity.

---

## 24. Future Scope

- Team/organization multi-user RBAC and invite workflows.
- Outbound webhook alerting (Slack, Teams, PagerDuty) on critical findings.
- Native GitHub PR webhook scanning and cloud bucket connectors.
- Document parsing for PDF/DOCX and embedding-based incident similarity search.

---

## 25. Conclusion

VeilTrace demonstrates a complete, security-conscious, production-deployed AI data governance platform. By uniting deterministic checksum, entropy, and pattern recognizers with Gemini contextual reasoning, Prompt Firewall protection, Data Lineage tracking, and verified multi-tenant persistence, VeilTrace fulfills every technical and academic engineering goal of the project.

---

## 26. References

1. Matters.AI Official Website & Funding Coverage (Nov 2026) — https://www.matters.ai/
2. Microsoft Presidio (`MIT`) — https://github.com/microsoft/presidio
3. Gitleaks (`MIT`) — https://github.com/gitleaks/gitleaks
4. ProtectAI LLM Guard (`MIT`) — https://github.com/protectai/llm-guard
5. Google Gemini API Documentation (`@google/genai`) — https://ai.google.dev/
6. OWASP Top 10 for LLM Applications (LLM01 Prompt Injection) — https://owasp.org/
