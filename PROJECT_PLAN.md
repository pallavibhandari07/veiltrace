# Project Plan: VeilTrace

**Product Name:** **VeilTrace**  
**Tagline:** *AI-Native Data Security Posture, Lineage & Prompt Governance Platform.*  
**Inspired By:** Matters.AI (₹115 Cr / ~$12M Pre-Series A on Nov 23, 2026)  
**Target Deadline:** December 18, 2026  

---

## 1. Product Overview

**VeilTrace** is a full-stack AI-powered Data Security & Prompt Governance SaaS platform. It helps engineering, security, and compliance teams discover sensitive data exposure (API keys, private keys, PII, financial/health records), inspect and sanitize prompts before they reach LLMs, trace data movement through a visual **Data Lineage Graph**, and triage remediation workflows with **Gemini-powered contextual risk reasoning**.

---

## 2. Problem Statement & Proposed Solution

### Problem Statement
As organizations adopt LLMs, RAG pipelines, and rapid cloud deployments, sensitive customer PII (Aadhaar, PAN, SSN, credit cards, emails) and production credentials (AWS/Stripe/GitHub/JWT secrets) leak into logs, source repositories, exported datasets, and third-party AI prompts. Legacy regex-only DLP scanners suffer from high false positives (flagging mock test data identically to live production leaks), lack semantic intent reasoning, and provide no visibility into where sensitive payloads originated or traveled.

### Proposed Solution
VeilTrace replaces blind rule-matching with a **two-stage hybrid intelligence pipeline**:
1. **Deterministic Scanner Engine:** High-speed regex, Shannon entropy scoring, and checksum validators (Luhn for cards, Verhoeff for Aadhaar) flag candidate secrets, PII, and prompt-injection patterns with exact line/column offsets.
2. **Gemini AI Contextual Security Engineer:** Analyzes flagged snippets in context to separate test/dummy data from real production leaks, compute an accurate severity/exposure score, map violated compliance frameworks (India DPDP Act, GDPR, HIPAA, SOC 2), generate safe redacted payloads, and recommend concrete engineering fixes.

Every scan and AI Prompt Firewall interception is stored in **MongoDB Atlas** with **Data Lineage edges** (`Origin Source -> Scanner / Policy -> Risk Classification -> Destination Sink`), enabling real-time posture analytics, incident triage, and programmatic API protection.

---

## 3. Target Users
1. **Security Engineers & SecOps Analysts:** Triage flagged exposures, track posture trends, audit data lineage, and configure compliance policies.
2. **Backend & AI Platform Developers:** Integrate VeilTrace's **Prompt Firewall API** (`/api/v1/guard/inspect`) via scoped API keys to sanitize prompts/files before calling external LLMs.
3. **Compliance & Privacy Leads:** Review DPDP / GDPR / HIPAA exposure breakdowns and export audit trails.

---

## 4. Core User Journeys

1. **Onboarding & Workspace Setup:** User signs up / logs in (JWT + bcrypt) → default Project & baseline compliance Policies (Secrets, Indian & Global PII, Prompt Injection) are automatically provisioned.
2. **Deep Payload & File Scan:** User navigates to **Live Scanner**, selects a Project & Source/Destination tag (e.g., `GitHub PR -> Staging Logs` or `Customer CSV -> AI Assistant`), pastes text/code or uploads `.txt/.json/.csv/.env/.md` → backend runs deterministic + Gemini contextual analysis → persists `ScanJob`, `Findings`, and `LineageEvents` → displays annotated findings, AI Risk Brief, compliance tags, and one-click Redacted Output.
3. **AI Prompt Firewall Sandbox & Safe Execution:** User tests an untrusted prompt containing PII/secrets or prompt-injection attempts in **Prompt Firewall** → VeilTrace masks PII with reversible tokens (`[REDACTED_EMAIL_1]`), blocks/flags injection risk, logs lineage (`User Prompt -> VeilTrace Firewall -> Gemini Safe Execution`), and optionally executes the *sanitized* prompt against Gemini so the user sees zero-leak AI output.
4. **Incident Triage & Remediation:** User opens **Findings Queue**, filters by severity/status/category/search query, inspects full AI remediation advice & snippet context, transitions status (`Open` → `Investigating` → `Mitigated` / `False Positive`), and records remediation notes in the immutable **Audit Log**.
5. **Custom Policy Engine & API Keys:** User creates custom regex/keyword/severity Policies and generates hashed REST API Keys (`vt_live_...`) to invoke `POST /api/v1/guard/inspect` from external scripts or CI pipelines.

---

## 5. Scope Separation: MVP vs. Optional Advanced Features

### Essential MVP Features (Must Ship Complete & Tested by Dec 18, 2026)
1. **Authentication & User Profile:** Register, Login, JWT session persistence, password hashing (`bcryptjs`), profile/account view, role support (`admin` / `analyst`).
2. **Projects / Monitored Assets CRUD:** Create, view, edit, and delete monitored data sources/apps (e.g., GitHub Repo, LLM Gateway, S3 Bucket, Support Portal).
3. **Hybrid Security Scanner (Text + File Upload):**
   - Deterministic detector: AWS/GCP/GitHub/Stripe/JWT/Private Key secrets + Shannon entropy + Email/Phone/IP/Credit Card (Luhn)/PAN/Aadhaar (Verhoeff)/SSN + Prompt Injection patterns.
   - Gemini AI contextual analyzer: structured JSON output classifying true risk vs test/mock data, blast radius, compliance framework mapping, and remediation steps.
   - Multipart file upload support (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`).
4. **AI Prompt Firewall & Safe LLM Gateway:**
   - Real-time prompt inspection + PII/secret tokenization + optional safe Gemini forwarding on sanitized prompt.
   - Public API-key endpoint (`x-api-key`) for programmatic integration.
5. **Data Lineage & Posture Dashboard:**
   - Real MongoDB aggregation charts (risk trends, severity breakdown, top leaked entity types, compliance exposure).
   - Interactive Data Lineage graph built directly from persisted `LineageEvent` edges.
6. **Findings Triage Queue:** Pagination, search, multi-filter (severity, status, category, project), sorting, status lifecycle updates, and analyst notes.
7. **Policy & Rule Engine CRUD:** Enable/disable built-in rules and create/edit/delete custom regex/keyword security rules.
8. **API Key Management & Audit Logs:** Generate (shown once, SHA-256 hashed in DB), revoke API keys, and browse real security audit history.
9. **Testing, GitHub Push & Live Public Deployment:** Automated backend + AI unit/integration tests, Vercel frontend, Render backend, MongoDB Atlas, custom domain configuration.

### Optional Advanced Features (Only If MVP Is 100% Tested Early)
- Export findings/compliance report as downloadable JSON/CSV bundle.
- Webhook notification dispatch on Critical findings (Slack/Discord-compatible JSON webhook test).
- Multi-member workspace invitation flow.

---

## 6. Meaningful AI Functionality Summary
- **Structured AI Service Layer (`aiSecurityService.js`):** Calls Gemini API (`@google/genai` or REST v1beta) with strict JSON schema instructions.
- **Input/Output Validation:** Sanitizes untrusted scan snippets (truncating safely, wrapping in XML delimiters to prevent prompt injection inside the analyzer itself!) and validates Gemini JSON output via `zod`.
- **Graceful Fallback & Rate-Limit Handling:** Handles missing keys, 429 rate limits, or upstream timeouts cleanly with deterministic baseline scoring + clear UI/API status (`aiStatus: "verified" | "degraded_deterministic"`) — never faking AI responses.
- **RAG / Policy Grounding:** Injects active project `Policy` rules into the Gemini analysis context so AI explanations cite exact workspace policy IDs/names triggered.

---

## 7. Execution Timeline (Dec 15 – Dec 18, 2026)

| Date | Milestone |
|---|---|
| **Dec 15 (Day 1)** | Complete Phase 1–4 docs (`PROJECT_RESEARCH.md`, `OPEN_SOURCE_RESEARCH.md`, `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`), finalize stack, confirm external credentials (`.env`). |
| **Dec 16 (Day 2)** | Build Node.js/Express backend, MongoDB Mongoose models, hybrid deterministic + Gemini AI security service, API routes, seed baseline policies, and write backend/AI tests. |
| **Dec 17 (Day 3)** | Build React + Vite + Tailwind SaaS frontend (Landing page, Auth, Posture Dashboard, Live Scanner, Prompt Firewall, Data Lineage Visualizer, Findings Triage, Policies, API Keys/Audit Logs), run full-stack integration & responsive UI tests. |
| **Dec 18 (Deadline)** | Push clean commits to `pallavibhandari07` GitHub repo, deploy backend (Render) + frontend (Vercel) + MongoDB Atlas, verify live production + custom domain guide, capture real screenshots, complete `README.md` & `FINAL_SUBMISSION_CHECKLIST.md`. |
