# VeilTrace — AI-Native Data Security Posture, Lineage & Prompt Governance Platform

**Live Frontend:** https://veiltrace-hazel.vercel.app/  
**Live Backend API:** https://veiltrace-api.onrender.com  
**GitHub Repository:** https://github.com/pallavibhandari07/veiltrace  
**Inspired By:** [Matters.AI](https://www.matters.ai/) (₹115 Cr / ~$12M Pre-Series A on November 23, 2026)

---

## 1. Introduction

**VeilTrace** is a full-stack, AI-powered Data Security Posture Management (DSPM), Data Loss Prevention (DLP), and LLM Prompt Governance SaaS platform. It helps engineering, SecOps, and compliance teams discover exposed secrets and Personally Identifiable Information (PII), sanitize prompts before they reach external Large Language Models, trace sensitive data lineage from origin sources to destination sinks, and manage remediation workflows from a unified security console.

---

## 2. Problem Statement

Engineering and operations teams increasingly paste application logs, configuration files, customer records, and internal datasets into generative AI assistants, automated pipelines, and cloud repositories. Traditional regex-only DLP tools suffer from three critical limitations:
1. **High False Positives & Blindness to Context:** Static regular expressions cannot distinguish harmless template placeholders from genuine production credentials or evaluate blast radius.
2. **No LLM Prompt Governance:** Legacy scanners do not inspect prompts for jailbreaks, system-prompt extraction, or sensitive PII before forwarding payloads to LLM APIs.
3. **Lack of Data Lineage & Triage:** Point scanners emit stateless alerts without tracking origin-to-destination movement, compliance impact, or analyst remediation status.

---

## 3. Project Objectives

1. Implement a **Hybrid Detection Pipeline** combining deterministic rules (regex, Shannon entropy, Luhn & Verhoeff checksums) with **Google Gemini (`gemini-3.5-flash-lite`)** contextual risk analysis.
2. Build a real-time **AI Prompt Firewall** (`POST /api/v1/guard/inspect`) supporting both JWT and scoped `x-api-key` authentication.
3. Persist multi-tenant security telemetry, **Data Lineage** graphs, custom regex policies, and immutable audit trails in **MongoDB Atlas**.
4. Provide a responsive, production-deployed SecOps SaaS workspace across **Vercel** (frontend) and **Render** (backend) with full automated test verification.

---

## 4. Key Features

- **Workspace Provisioning & JWT Auth:** `bcryptjs` (12 rounds) password hashing, JWT authentication, and automatic provisioning of a starter project and 6 baseline security policies.
- **Security Posture Overview:** Real MongoDB Atlas aggregations showing Posture Score, Total Scans, Open Findings, Blocked Prompts, 14-day trend bars, Severity breakdown, Top Leaked Entities, and Compliance exposure.
- **Deep Sensitive Data & File Scanner:** Scans pasted text/code or uploaded files (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`, `.yaml`, `.yml`, `.js`, `.ts`, `.py`, up to 2 MB) with tokenized redaction (`[REDACTED_...]`) and Gemini contextual risk briefs.
- **AI Prompt Firewall Gateway:** Detects PII/secrets/connection strings, blocks prompt injection & system-prompt extraction, masks sensitive values into reversible tokens, and optionally executes only the sanitized prompt via Gemini.
- **Interactive Data Lineage Visualizer:** Maps `Origin Sources` → `VeilTrace Hybrid Guard` → `Destination Sinks` with clickable node filtering and event history.
- **Custom Regex Policy Engine & Findings Triage:** Create/toggle/delete ReDoS-safe custom regex rules enforced in both Scanner and Prompt Firewall, triage findings (`open`, `investigating`, `mitigated`, `false_positive`) with analyst notes, and manage SHA-256 hashed API keys.

---

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, React Router DOM |
| **Backend** | Node.js (ESM), Express.js, Mongoose, Zod, Multer 2.x, Helmet, CORS, Express Rate Limit, Morgan |
| **Database** | MongoDB Atlas (8 collections: `users`, `projects`, `policies`, `scanjobs`, `findings`, `lineageevents`, `apikeys`, `auditlogs`) |
| **AI & Security** | Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite` + `gemini-flash-lite-latest` fallback), Shannon Entropy, Luhn & Verhoeff Checksums, `bcryptjs`, JWT, SHA-256 |
| **Hosting** | Vercel (Frontend SPA), Render (Backend REST API), MongoDB Atlas (Cloud Database) |

---

## 6. System Architecture

```mermaid
flowchart TD
    UI["React + Vite + TypeScript UI (Vercel)"] -->|HTTPS JWT Bearer| API["Express.js REST API (Render)"]
    CLI["External App / CI Pipeline"] -->|HTTPS x-api-key| API
    API --> AUTH["Auth & Rate Limit Middleware"]
    AUTH --> DET["Deterministic Scanner (Regex + Entropy + Luhn/Verhoeff)"]
    DET --> RAG["Active Workspace Policy Grounding"]
    RAG --> AI["Gemini AI Security Service (XML-Isolated JSON)"]
    AI -->|Structured Brief / Fallback| DB["MongoDB Atlas (8 Collections)"]
    DET --> LINEAGE["Data Lineage & Token Vault"]
    LINEAGE --> DB
```

---

## 7. Hybrid Detection Methodology

1. **Input Normalization & Upload Validation:** Validates payload length (up to 200,000 chars text / 2 MB file), rejects binary null-byte files and unsupported extensions.
2. **Deterministic Stage (`deterministicScanner.js`):**
   - **Secrets & Connection Strings:** `DATABASE_CONNECTION_STRING` (`mongodb+srv://`, `postgres://`, `mysql://`, `redis://`, etc.), `AWS_ACCESS_KEY`, `AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`, `STRIPE_SECRET_KEY`, `GOOGLE_API_KEY`, `OPENAI_API_KEY`, `JWT_TOKEN`, `PRIVATE_KEY_BLOCK`, and `HIGH_ENTROPY_ASSIGNMENT` (Shannon entropy ≥ 3.4).
   - **PII & Financial:** `CREDIT_CARD` (Luhn mod-10 validated), `AADHAAR_NUMBER` (Verhoeff checksum validated), `PAN_CARD`, `US_SSN`, `EMAIL_ADDRESS` (with URI-authority guard so connection strings are never misclassified as emails), `PHONE_NUMBER`, `IPV4_ADDRESS`.
   - **LLM Threats:** `PROMPT_INJECTION` and `SYSTEM_PROMPT_EXTRACTION`.
   - **Overlap Resolution & Masking:** Priority-sorted non-overlapping span matching followed by tokenized redaction (`[REDACTED_<ENTITY>_<N>]`) and masked storage previews.
3. **Contextual AI Stage (`aiSecurityService.js`):** Sends only masked metadata and truncated redacted excerpts wrapped in `<redacted_payload_excerpt>` tags to Gemini, validating structured JSON output via Zod and falling back cleanly to `degraded_deterministic` if Gemini is unavailable or rate-limited.

---

## 8. AI Prompt Firewall Workflow

1. Client submits prompt via UI or `POST /api/v1/guard/inspect` (`Authorization: Bearer` or `x-api-key`).
2. Deterministic scanner + active workspace policies inspect the prompt.
3. **Decision Engine:**
   - **Blocked:** Triggered if any `critical` secret, `prompt_injection` (`PROMPT_INJECTION` / `SYSTEM_PROMPT_EXTRACTION`), or `action: "block"` policy matches; downstream LLM execution is halted.
   - **Redacted:** Triggered when PII or `redact` policies match without a block rule; sensitive spans are replaced with `[REDACTED_...]`.
   - **Allowed:** Clean prompts pass unmodified.
4. If `runSafeModel: true` and decision is not `blocked`, **only the sanitized prompt** is forwarded to Gemini.
5. `ScanJob`, `Finding` records, `LineageEvent`, and `AuditLog` are persisted in MongoDB Atlas.

---

## 9. Data Lineage Explanation

Every scan and Prompt Firewall call creates a directed `LineageEvent` (`sourceNode` → `detectorStage` (`VeilTrace Hybrid Guard`) → `destinationNode`) tagged with `actionTaken` (`allowed`, `redacted`, `flagged`, `blocked`), `highestSeverity`, and detected `entityTypes`. The **Data Lineage** workspace aggregates these records into clickable source, control-plane, and destination nodes for interactive flow filtering.

---

## 10. Detection Policy Architecture

- New workspaces are automatically seeded with 6 baseline policies (`isBuiltIn: true`).
- Users can enable/disable baseline policies and create/delete custom regex policies (`isBuiltIn: false`).
- `policyValidator.js` enforces ReDoS-safety checks (rejecting nested quantifiers and empty-matching regular expressions) before saving policies to MongoDB.
- Both Data Scanner and Prompt Firewall load `enabled: true` workspace policies dynamically on every scan.

---

## 11. Compliance Mapping

Detections map automatically to applicable regulatory and security frameworks:
- **India DPDP Act:** Aadhaar (Verhoeff), PAN, Email, Phone, Credit Card
- **GDPR:** Email, Phone, IPv4, Credit Card, SSN, JWT
- **PCI-DSS:** Credit Card (Luhn), Stripe Secret Keys
- **HIPAA:** US SSN, Email
- **SOC 2 / ISO 27001:** Cloud/API keys, AWS Access & Secret Keys, Private Keys, Database Connection Strings, Custom Policies
- **OWASP-LLM01:** `PROMPT_INJECTION`, `SYSTEM_PROMPT_EXTRACTION`

---

## 12. Installation Instructions

```bash
git clone https://github.com/pallavibhandari07/veiltrace.git
cd veiltrace

cd backend && npm install
cd ../frontend && npm install
```

---

## 13. Environment Variable Configuration

### Backend (`backend/.env` — copied from `backend/.env.example`, never committed)

```env
PORT=5000
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/veiltrace?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
GEMINI_MODEL=gemini-3.5-flash-lite
```

### Frontend (`frontend/.env` — optional locally, copied from `frontend/.env.example`)

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 14. Local Development Instructions

> **macOS Note:** macOS AirPlay Receiver occupies port `5000` by default. Run the backend on `PORT=5001` locally if `EADDRINUSE :::5000` occurs.

```bash
# Terminal 1 — Backend
cd backend
PORT=5001 npm run dev

# Terminal 2 — Frontend
cd frontend
VITE_API_BASE_URL=http://localhost:5001/api/v1 npm run dev
```

Open `http://localhost:5173`.

---

## 15. Testing Instructions

```bash
# Backend unit, security, AI, validation & MongoDB integration tests (17 tests)
cd backend
NODE_ENV=test npm test

# Frontend TypeScript check & Vite production bundle
cd frontend
npm run build
```

---

## 16. Deployment Architecture

- **Frontend (Vercel):** Deployed from `frontend/` using Vite build (`dist/`) and [frontend/vercel.json](./frontend/vercel.json) SPA rewrites at https://veiltrace-hazel.vercel.app/.
- **Backend (Render):** Deployed from `backend/` using [render.yaml](./render.yaml) (`npm install` / `npm start`, health check `/api/health`) at https://veiltrace-api.onrender.com with `CLIENT_ORIGIN` restricted to the Vercel frontend origin.
- **Database (MongoDB Atlas):** Dedicated `veiltrace` database with TLS and indexed Mongoose schemas.

---

## 17. Screenshots

### Live Production Dashboard (Vercel + Render)
![VeilTrace Live Production Dashboard](./docs/live-production-dashboard.png)

### Landing Page
![VeilTrace Landing Page](./docs/landing.png)

### Security Posture Overview (Desktop & Mobile)
![VeilTrace Posture Overview](./docs/dashboard.png)

![VeilTrace Mobile Responsive Dashboard](./docs/mobile-dashboard.png)

### Hybrid Data Scanner & AI Security Brief
![VeilTrace Sensitive Data Scanner](./docs/scanner.png)

### AI Prompt Firewall Sandbox
![VeilTrace Prompt Firewall](./docs/firewall.png)

### Interactive Data Lineage Visualizer
![VeilTrace Data Lineage](./docs/lineage.png)

### Findings Triage Queue
![VeilTrace Findings Triage](./docs/findings.png)

---

## 18. Security Considerations

- Passwords hashed with `bcryptjs` (12 salt rounds); `passwordHash` excluded from queries by default (`select: false`).
- Programmatic API keys (`vt_live_...`) shown once at issuance and persisted strictly as SHA-256 hashes.
- Raw secrets and uploaded file buffers are never stored unmasked in `Finding` documents; only masked previews and SHA-256 fingerprints are persisted.
- Untrusted payload snippets sent to Gemini are redacted, truncated, and wrapped inside `<redacted_payload_excerpt>` delimiters.
- Helmet HTTP headers, strict CORS origin allowlisting, Multer 2 MB memory upload limits, ReDoS regex validation, and endpoint rate limiters (`authLimiter`, `aiScanLimiter`, `generalLimiter`) are enforced.
- `.env` files are excluded via `.gitignore` and verified absent from Git history.

---

## 19. Current Limitations

- **Deterministic Prompt-Injection Scope:** Deterministic detection covers implemented instruction-override, jailbreak, and system-prompt extraction patterns; novel obfuscated or multilingual attacks outside those patterns rely on contextual AI or future ML classifiers.
- **Line-Based Regex Scope:** Scanned payloads are plain-text formats up to 2 MB (200,000 characters analyzed per request); binary documents (PDF/DOCX/images) are not parsed in the MVP.
- **Single-User Workspace Tenancy:** Workspace isolation is enforced per authenticated `userId` rather than multi-user organization RBAC invitations.
- **Render Free-Tier Cold Starts:** Render free web services sleep after inactivity, causing an initial ~30–50s wake-up delay on the first cold request.

---

## 20. Future Enhancements

- Multi-member organization RBAC and team invitation workflows.
- Outbound Slack/Microsoft Teams/PagerDuty webhook alerts on `critical` exposures.
- Direct GitHub PR webhook and S3/cloud-storage scheduled connectors.
- PDF/DOCX text extraction and embedding-based semantic similarity across historical incidents.

---

## Documentation Suite

- [Final Project Report](./docs/VeilTrace_Final_Project_Report.md)
- [Testing Report](./docs/VeilTrace_Testing_Report.md)
- [Architecture Documentation](./docs/VeilTrace_Architecture.md)
- [Deployment Guide](./docs/VeilTrace_Deployment_Guide.md)
- [Presentation Outline](./docs/VeilTrace_Presentation.md)
- [Project Research](./PROJECT_RESEARCH.md) | [Open-Source Research](./OPEN_SOURCE_RESEARCH.md) | [Project Plan](./PROJECT_PLAN.md) | [Database Schema](./DATABASE_SCHEMA.md)
