# VeilTrace

**AI-Native Data Security Posture, Lineage & Prompt Governance Platform**

> Inspired by [Matters.AI](https://www.matters.ai/) (₹115 Cr / ~$12M Pre-Series A on November 23, 2026).  
> Built as an original full-stack + AI engineering SaaS platform.

---

## 1. Overview & Problem Statement

Modern engineering, product, and AI platform teams routinely risk leaking API keys, database credentials, customer PII (Aadhaar, PAN, SSN, emails, phone numbers), and payment card numbers across logs, source repositories, exported datasets, and third-party LLM prompts. Legacy regex-only DLP tools trigger high false positives and lack semantic context, prompt governance, or data lineage.

**VeilTrace** solves this with a two-stage **Hybrid AI Security Pipeline**:
1. **Deterministic Scanner Engine:** Combines regex patterns, Shannon entropy scoring, mathematical checksum validators (Luhn mod-10 for payment cards, Verhoeff for 12-digit Aadhaar), and custom ReDoS-safe user policies.
2. **Gemini AI Contextual Security Engineer:** Evaluates redacted excerpts inside strict `<redacted_payload_excerpt>` XML delimiters to distinguish test fixtures from real production leaks, assess compliance impact (`DPDP Act`, `GDPR`, `PCI-DSS`, `HIPAA`, `SOC 2`, `OWASP-LLM01`), and generate concrete engineering remediation steps—automatically falling back to `degraded_deterministic` mode if Gemini is unavailable or rate-limited.

---

## 2. Features

- **Workspace Provisioning & JWT Auth:** Registration/login with `bcryptjs` password hashing (12 rounds), JWT authorization, and automatic provisioning of a starter Project + 6 baseline security Policies.
- **Security Posture Overview:** Real MongoDB Atlas aggregations displaying Posture Score, Open Findings, Blocked Prompts, 14-day Activity Trend, Severity Breakdown, Top Leaked Entities, and Compliance Exposure.
- **Sensitive Data & File Scanner:** Inspects pasted text/code or uploaded files (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`, `.yaml`, `.yml`, `.js`, `.ts`, `.py`, max 2 MB) with tokenized redaction (`[REDACTED_...]`) and Gemini contextual risk briefs.
- **AI Prompt Firewall (`POST /api/v1/guard/inspect`):** Supports both JWT and scoped `x-api-key` authentication; masks PII into reversible tokens, blocks prompt injection/critical secrets, logs lineage, and optionally forwards only the sanitized prompt to Gemini.
- **Interactive Data Lineage Visualizer:** Traces `Origin Sources` → `VeilTrace Hybrid Guard` → `Destination Sinks` with clickable node filtering and a live event ledger.
- **Findings Triage, Custom Policies & Audit Logs:** Search, filter, sort, paginate, update triage status (`open`, `investigating`, `mitigated`, `false_positive`), save analyst notes, manage custom regex policies, issue/revoke SHA-256 hashed API keys, and audit workspace actions.

---

## 3. Application Screenshots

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

## 4. System Architecture & Stack

```text
React 19 + Vite + TypeScript + Tailwind CSS (Frontend)
                  │
                  │ HTTPS (JWT Bearer / x-api-key)
                  ▼
Node.js + Express.js + Zod + Multer 2.x + Helmet (Backend)
        ├── Deterministic Scanner (Regex + Shannon Entropy + Luhn / Verhoeff)
        ├── Gemini AI Security Service (@google/genai, structured JSON + fallback)
        └── MongoDB Atlas (8 collections via Mongoose)
```

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, React Router DOM
- **Backend:** Node.js (ESM), Express.js, Mongoose, Zod, Multer 2.x, Helmet, CORS, Express Rate Limit, Morgan
- **Database:** MongoDB Atlas (`users`, `projects`, `policies`, `scanjobs`, `findings`, `lineageevents`, `apikeys`, `auditlogs`)
- **AI Engine:** Google Gemini API (`@google/genai`, default `gemini-3.5-flash-lite` with fallback to `gemini-flash-lite-latest`)

### Key API Endpoints (`/api/v1`)
- `GET /api/health` — Server, MongoDB Atlas, and Gemini readiness check
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `PATCH /api/v1/auth/profile`
- `GET/POST/PATCH/DELETE /api/v1/projects`
- `POST/GET /api/v1/scans`, `GET /api/v1/scans/:id`
- `POST /api/v1/guard/inspect` *(JWT or `x-api-key`)*
- `GET /api/v1/findings`, `PATCH /api/v1/findings/:id`
- `GET/POST/PATCH/DELETE /api/v1/policies`
- `GET /api/v1/analytics/overview`, `GET /api/v1/analytics/lineage`, `GET /api/v1/audit-logs`
- `GET/POST/DELETE /api/v1/api-keys`

---

## 5. Local Setup & Environment Variables

### Prerequisites
- Node.js 20+ (tested on Node v24.11.1)
- [MongoDB Atlas](https://cloud.mongodb.com/) cluster URI (using a dedicated `/veiltrace` database)
- [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key

### Environment Variables

Create `backend/.env` from `backend/.env.example` (never commit `.env`):

```env
PORT=5000
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/veiltrace?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
GEMINI_MODEL=gemini-3.5-flash-lite
```

Create `frontend/.env` (optional locally) from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

> **macOS Note:** macOS AirPlay Receiver listens on port `5000` by default. If `EADDRINUSE :::5000` occurs locally, start the backend with `PORT=5001 node src/server.js` and the frontend with `VITE_API_BASE_URL=http://localhost:5001/api/v1 npm run dev`.

### Install & Run

```bash
# 1. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 2. Start backend (Terminal 1)
cd backend
PORT=5001 npm run dev

# 3. Start frontend (Terminal 2)
cd frontend
VITE_API_BASE_URL=http://localhost:5001/api/v1 npm run dev
```

Open `http://localhost:5173`.

---

## 6. Testing & Verification

```bash
# Backend unit, AI, validation & MongoDB Atlas integration tests (13 tests)
cd backend
NODE_ENV=test npm test

# Frontend TypeScript check & Vite production bundle
cd frontend
npm run build
```

---

## 7. Open-Source References & Attribution

VeilTrace writes 100% original application code and adapts architectural concepts from three MIT-licensed open-source projects:
- [Microsoft Presidio](https://github.com/microsoft/presidio) (`MIT`) — Analyzer → Anonymizer pipeline & checksum validation concepts
- [Gitleaks](https://github.com/gitleaks/gitleaks) (`MIT`) — Regex + Shannon entropy secret detection approach
- [LLM Guard](https://github.com/protectai/llm-guard) (`MIT`) — Input/output LLM prompt firewall & tokenized redaction concepts

---

## 8. Security & Privacy Controls

- Passwords hashed with `bcryptjs` (12 rounds); JWTs signed with `JWT_SECRET`.
- Programmatic API keys (`vt_live_...`) are shown once at creation and stored strictly as SHA-256 hashes.
- Raw secrets and uploaded file contents are never persisted unmasked in `Finding` records (masked previews + SHA-256 fingerprints only).
- Untrusted payload excerpts sent to Gemini are truncated and wrapped in `<redacted_payload_excerpt>` delimiters.
- Helmet headers, strict CORS allowlists, Multer 2 MB file limits, ReDoS regex guards, and rate limiting are enforced.

---

## 9. Documentation Index

- [Project Research & Startup Comparison](./PROJECT_RESEARCH.md)
- [Open-Source Ecosystem Research](./OPEN_SOURCE_RESEARCH.md)
- [Project Plan](./PROJECT_PLAN.md)
- [System Architecture](./ARCHITECTURE.md)
- [Database Schema](./DATABASE_SCHEMA.md)

---

## 10. Deployment & Domain Status

- **Public Deployment:** Pending approval (ready for Render backend + Vercel frontend).
- **Custom Domain:** Pending approval.
