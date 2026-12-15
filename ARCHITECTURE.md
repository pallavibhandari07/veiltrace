# System Architecture: VeilTrace

**Version:** 1.0  
**Last Updated:** December 15, 2026

---

## 1. High-Level System Architecture

```
+-------------------------------------------------------------------+
|                     Client Browser / External Apps                |
|   [React + Vite + Tailwind SaaS UI]     [CLI / CI / App SDK]      |
|                 |                                 |               |
+-----------------|---------------------------------|---------------+
                  | HTTPS (JWT Bearer)              | HTTPS (x-api-key)
                  v                                 v
+-------------------------------------------------------------------+
|                Express.js REST API Server (Render)                |
|  - Helmet, CORS, Rate Limiter, Morgan Request Logger              |
|  - Auth Middleware (JWT) & API Key Middleware (SHA-256 lookup)    |
|  - Multer Memory Upload (.txt/.json/.csv/.env/.md/.log, <= 2MB)   |
+-------------------------------------------------------------------+
        |                        |                        |
        v                        v                        v
+-------------------+   +-------------------+   +-------------------+
| Deterministic     |   | Gemini AI         |   | MongoDB Atlas     |
| Scanner Engine    |-->| Security Service  |   | (Mongoose ODM)    |
| - Regex Patterns  |   | - Prompt Guard    |   | - Users, Projects |
| - Shannon Entropy |   | - Context Risk    |   | - Policies, Scans |
| - Luhn & Verhoeff |   | - Policy RAG      |   | - Findings        |
| - Token Redactor  |   | - Safe Execution  |   | - Lineage, Audits |
+-------------------+   +-------------------+   +-------------------+
```

---

## 2. Technology Stack Rationale

- **Frontend:** **React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion + Lucide Icons**
  - Fast SPA compilation, strict TypeScript models matching API contracts, responsive dark/slate SecOps SaaS aesthetic, restrained animations.
- **Backend:** **Node.js + Express.js (ESM)**
  - Unified JS/TS ecosystem, non-blocking I/O for streaming multipart scans and LLM API calls, clean MVC/Service layering (`routes -> controllers -> services -> models`).
- **Database:** **MongoDB Atlas + Mongoose**
  - Flexible schema for polymorphic finding metadata, dynamic policy rules, lineage graph edges, and fast indexed aggregations for posture analytics.
- **AI Engine:** **Google Gemini API (`@google/genai`)**
  - Used for semantic context risk evaluation (distinguishing test fixtures vs. live customer leaks), policy-grounded remediation generation, and Prompt Firewall safe execution.
- **Validation & Security:** **Zod** (request & AI JSON output validation), **bcryptjs** (password hashing), **jsonwebtoken** (stateless auth), **helmet**, **express-rate-limit**, **crypto** (SHA-256 API key hashing).
- **Deployment:** **Vercel** (Frontend SPA), **Render** (Express API), **MongoDB Atlas** (Cloud DB).

---

## 3. Hybrid AI Security Pipeline

Every scan (`POST /api/v1/scans`) or prompt guard request (`POST /api/v1/guard/inspect`) executes a strict 5-step pipeline:

1. **Input Normalization & Ingestion:** Accepts pasted text or uploaded text/JSON/CSV/ENV/Markdown files (max 2 MB), enforces size limits, normalizes line endings, and splits lines for offset indexing.
2. **Deterministic Detection Stage:**
   - Runs built-in recognizers + active user `Policy` rules from MongoDB:
     - *Secrets:* AWS Access Keys (`AKIA...`), GitHub PATs (`ghp_...`), Stripe keys, Google API keys (`AIza...`), JWTs, Private PEM blocks, generic high-entropy strings (Shannon entropy > 4.2).
     - *PII / Financial / Healthcare:* Email, Phone, IPv4, Credit Cards (Luhn checksum validated), Aadhaar (12-digit Verhoeff checksum validated), PAN (`[A-Z]{5}[0-9]{4}[A-Z]`), US SSN.
     - *AI Threats:* Prompt injection heuristics (`ignore previous instructions`, system-prompt exfiltration patterns).
   - Produces deterministic `CandidateFinding[]` and masked preview text (`[REDACTED_TYPE_N]`).
3. **Policy Grounding (RAG Context Assembly):** Retrieves active `Policy` documents belonging to the user/workspace matching the detected categories and injects their compliance tags (`DPDP`, `GDPR`, `HIPAA`, `SOC2`) and severity weights into the AI prompt.
4. **Gemini Contextual Analysis Stage (`aiSecurityService`):**
   - Sends *redacted/truncated snippet windows* + finding metadata + matched policies inside strict XML boundaries (`<payload_excerpt>`) so untrusted text cannot hijack the analyzer prompt.
   - Requests structured JSON (`zod`-validated):
     - `isLikelyTestData` (boolean + reasoning)
     - `adjustedRiskScore` (0–100)
     - `executiveSummary`
     - `complianceImpact` (list of frameworks + clause rationale)
     - `remediationSteps` (ordered engineering actions)
   - If `GEMINI_API_KEY` is missing or rate-limited, returns deterministic findings with `aiStatus: "degraded_deterministic"` and explicit warning metadata—never fabricating AI output.
5. **Persistence & Lineage Graphing:**
   - Stores `ScanJob`, `Finding` documents, `LineageEvent` (`sourceNode -> scannerNode -> destinationNode`), and `AuditLog` in MongoDB Atlas.

---

## 4. API Architecture

Base Prefix: `/api/v1` (plus `/api/health`)

### Health & Public API
- `GET /api/health` — Server + MongoDB connection + AI service readiness check.
- `POST /api/v1/guard/inspect` — Authenticated via JWT **or** `x-api-key`; inspects & sanitizes LLM prompt, logs lineage, optionally executes safe prompt on Gemini.

### Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Create user + seed starter Project & default Policies.
- `POST /api/v1/auth/login` — Authenticate and issue JWT.
- `GET /api/v1/auth/me` — Fetch current user profile.
- `PATCH /api/v1/auth/profile` — Update display name / organization / notification preferences.

### Projects (`/api/v1/projects`)
- `GET /api/v1/projects` — List user projects with scan/finding counts.
- `POST /api/v1/projects` — Create monitored source/project.
- `PATCH /api/v1/projects/:id` — Update project metadata.
- `DELETE /api/v1/projects/:id` — Delete project and cascade/archive related records.

### Scans & Findings (`/api/v1/scans`, `/api/v1/findings`)
- `POST /api/v1/scans` — Run scan on text or uploaded file (`multipart/form-data` or JSON).
- `GET /api/v1/scans` — Paginated scan history with search & project filter.
- `GET /api/v1/scans/:id` — Full scan job detail + findings + redacted output + AI brief.
- `GET /api/v1/findings` — Paginated, filterable (`severity`, `status`, `category`, `projectId`, `q`), sortable findings queue.
- `PATCH /api/v1/findings/:id` — Update triage status (`open`, `investigating`, `mitigated`, `false_positive`) and analyst notes; writes `AuditLog`.

### Dashboard & Lineage (`/api/v1/analytics`)
- `GET /api/v1/analytics/overview` — Aggregated posture score, severity counts, category breakdown, 14-day trend, compliance exposure.
- `GET /api/v1/analytics/lineage` — Returns nodes & edges aggregated from `LineageEvent` records for interactive graph rendering.

### Policies, API Keys & Audit Logs
- `GET /api/v1/policies`, `POST /api/v1/policies`, `PATCH /api/v1/policies/:id`, `DELETE /api/v1/policies/:id`
- `GET /api/v1/api-keys`, `POST /api/v1/api-keys`, `DELETE /api/v1/api-keys/:id`
- `GET /api/v1/audit-logs` — Paginated workspace audit trail.

---

## 5. Application Folder Structure

```
veiltrace/
├── README.md
├── PROJECT_RESEARCH.md
├── OPEN_SOURCE_RESEARCH.md
├── PROJECT_PLAN.md
├── ARCHITECTURE.md
├── DATABASE_SCHEMA.md
├── FINAL_SUBMISSION_CHECKLIST.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Project.js
│   │   │   ├── Policy.js
│   │   │   ├── ScanJob.js
│   │   │   ├── Finding.js
│   │   │   ├── LineageEvent.js
│   │   │   ├── ApiKey.js
│   │   │   └── AuditLog.js
│   │   ├── services/
│   │   │   ├── deterministicScanner.js
│   │   │   ├── aiSecurityService.js
│   │   │   ├── seedService.js
│   │   │   └── auditService.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── projectController.js
│   │   │   ├── scanController.js
│   │   │   ├── findingController.js
│   │   │   ├── guardController.js
│   │   │   ├── policyController.js
│   │   │   ├── analyticsController.js
│   │   │   └── apiKeyController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   ├── rateLimiter.js
│   │   │   └── validate.js
│   │   └── routes/
│   │       └── index.js
│   └── tests/
│       ├── scanner.test.js
│       ├── aiService.test.js
│       └── api.integration.test.js
└── frontend/
    ├── package.json
    ├── .env.example
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── types/
        ├── context/
        ├── services/
        ├── components/
        └── pages/
            ├── LandingPage.tsx
            ├── AuthPage.tsx
            ├── OverviewPage.tsx
            ├── ScannerPage.tsx
            ├── PromptFirewallPage.tsx
            ├── LineagePage.tsx
            ├── FindingsPage.tsx
            ├── PoliciesPage.tsx
            ├── ApiKeysPage.tsx
            └── SettingsPage.tsx
```

---

## 6. Deployment & Security Architecture
- **Frontend (Vercel):** Static Vite SPA build (`dist/`), `VITE_API_BASE_URL` pointing to Render backend, `vercel.json` SPA fallback rewrite.
- **Backend (Render):** Node.js web service, strict CORS allowlist (`CLIENT_ORIGIN`), `helmet()` headers, rate limiters on auth (`/auth/*`) and expensive AI scan endpoints (`/scans`, `/guard/inspect`), secrets kept strictly in server env vars.
- **Database (MongoDB Atlas):** Dedicated database user with least-privilege read/write access on the `veiltrace` database, TLS enforced.
