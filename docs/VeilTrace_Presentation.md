# VeilTrace — Project Presentation Outline (15 Slides)

---

### Slide 1: Title
- **Title:** VeilTrace: AI-Native Data Security Posture, Lineage & Prompt Governance Platform
- **Subtitle:** Inspired by Matters.AI (Nov 2026) | Full-Stack MERN + Google Gemini Security Platform
- **Presenter:** Pallavi Bhandari (Second-Year CSE — AI & ML)
- **Live App:** https://veiltrace-hazel.vercel.app/ | **GitHub:** https://github.com/pallavibhandari07/veiltrace

---

### Slide 2: Problem Statement
- Developers and employees routinely paste `.env` credentials, database URIs, payment cards, and customer PII into logs, repos, and LLM prompts.
- Unmonitored AI usage creates two new attack vectors: **data exfiltration via prompts** and **prompt injection / system-prompt extraction**.
- Organizations lack unified visibility into *what* leaked, *where* it traveled, and *which* compliance regulations were impacted.

---

### Slide 3: Why Existing Approaches Are Insufficient
- **Regex-only DLP tools:** High false positives, brittle rules, zero semantic context (cannot distinguish test fixtures from real leaks).
- **Static Secret Scanners:** Run only in CI/git; blind to live AI prompt traffic and data lineage.
- **Standalone LLM Wrappers:** Rely purely on another LLM prompt (slow, expensive, prone to bypass) instead of deterministic checksum/entropy enforcement.

---

### Slide 4: Proposed Solution — VeilTrace
- A unified SecOps SaaS platform combining:
  1. **Deterministic Security Engine** (Regex + Shannon Entropy + Luhn & Verhoeff Checksums + Custom Policies)
  2. **Gemini AI Contextual Security Engineer** (XML-isolated risk analysis, compliance mapping, remediation plans)
  3. **Real-Time AI Prompt Firewall** (Tokenized PII redaction + deterministic injection blocking)
  4. **Interactive Data Lineage & Findings Triage** persisted in MongoDB Atlas.

---

### Slide 5: Project Objectives
- Build an original SaaS security workspace with real persistence and multi-tenant workspace isolation.
- Detect global & Indian identifiers (AWS/Stripe/GitHub/OpenAI/Google keys, DB URIs, JWTs, PEM keys, Aadhaar, PAN, SSN, Credit Cards).
- Provide a dual-auth (JWT & `x-api-key`) Prompt Firewall safe gateway.
- Achieve graceful degradation (`degraded_deterministic`) whenever external LLM APIs are unavailable.

---

### Slide 6: System Architecture
- **Client:** React 19 + Vite + TypeScript SPA hosted on **Vercel** (`https://veiltrace-hazel.vercel.app/`).
- **API Tier:** Node.js + Express.js REST API hosted on **Render** (`https://veiltrace-api.onrender.com`) with Helmet, CORS, Zod, Multer 2.x, and Rate Limiting.
- **Intelligence Layer:** Deterministic Scanner → Policy RAG Grounding → Gemini (`gemini-3.5-flash-lite`).
- **Persistence:** **MongoDB Atlas** (`veiltrace` DB across 8 indexed collections).

---

### Slide 7: Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons, React Router DOM
- **Backend:** Node.js (ESM), Express.js, Mongoose, Zod, Multer 2.x, `bcryptjs`, `jsonwebtoken`
- **AI & Detection:** `@google/genai`, Shannon Entropy, Luhn mod-10, Verhoeff checksum, SHA-256
- **Cloud & DevOps:** Vercel, Render, MongoDB Atlas, GitHub Actions/Push Protection verified

---

### Slide 8: Deep Sensitive Data Scanner
- Supports **Text/Code Paste** (up to 200,000 chars) and **File Uploads** (`.txt`, `.json`, `.csv`, `.env`, `.md`, `.log`, `.yaml`, `.js`, `.ts`, `.py` up to 2 MB in memory).
- Priority-based overlap resolution ensures `DATABASE_CONNECTION_STRING` (`priority: 99`) and `AWS_SECRET_ACCESS_KEY` (`priority: 98`) take precedence over `EMAIL_ADDRESS`.
- Outputs **Tokenized Redacted Text**, **AI Security Brief**, **Risk Score (0–100)**, **Compliance Tags**, and **Actionable Remediation Steps**.

---

### Slide 9: AI Prompt Firewall
- Accessible in UI (`/app/firewall`) and programmatically via `POST /api/v1/guard/inspect` (`x-api-key`).
- Three deterministic outcomes: `ALLOWED`, `REDACTED` (`[REDACTED_EMAIL_ADDRESS_1]`), or `BLOCKED` (critical secrets, `PROMPT_INJECTION`, `SYSTEM_PROMPT_EXTRACTION`, or `block` policies).
- Optional **Safe Gemini Execution**: forwards *only* the sanitized prompt to Gemini so downstream responses stay privacy-preserving.

---

### Slide 10: Interactive Data Lineage
- Every scan and Prompt Firewall request records a `LineageEvent`:
  `Origin Source` → `VeilTrace Hybrid Guard` → `Destination Sink`
- Tagged with action taken (`allowed`, `redacted`, `flagged`, `blocked`), highest severity, and entity types.
- Interactive 3-column topology lets analysts click any source or destination node to filter historical data flows.

---

### Slide 11: Custom Detection Policies
- Auto-provisions **6 baseline policies** on registration.
- Security engineers can toggle baseline rules or create/delete **custom regex policies** (`PoliciesPage`).
- Protected by ReDoS-safe validation (`isSafeRegexPattern` rejects nested quantifiers and empty-matching patterns).
- Enforced dynamically across **both** the Data Scanner and Prompt Firewall.

---

### Slide 12: Compliance Mapping & Security Controls
- Automatic mapping to **India DPDP Act**, **GDPR**, **PCI-DSS**, **HIPAA**, **SOC 2**, **ISO 27001**, and **OWASP-LLM01**.
- **Privacy-by-Design:** Raw secrets and uploaded files are never stored unmasked in `Finding` records (masked previews + SHA-256 fingerprints only); API keys are stored strictly as SHA-256 hashes; `passwordHash` uses 12-round `bcryptjs`.

---

### Slide 13: Testing, Security Audit & Results
- **Automated Backend Suite:** **17 / 17 tests passed** (`scanner.test.js`, `aiService.test.js`, `api.integration.test.js`) covering checksums, entropy, redaction, fallback, workspace isolation, file limits, and HTTP validation.
- **Audit Fixes Verified:** Fixed AWS secret key redaction, DB URI vs. email misclassification, deterministic prompt-injection rule visibility, and project deletion ownership ordering.
- **Frontend Build:** `tsc -b && vite build` succeeded in `1.91s`.

---

### Slide 14: Live Production Deployment
- **Vercel Live URL:** https://veiltrace-hazel.vercel.app/
- **Render API Health:** https://veiltrace-api.onrender.com/api/health (`200 OK`, Atlas `connected`, Gemini active)
- **Live Browser Verification:** 8/8 checks passed across registration, JWT persistence after refresh, custom policy persistence, Scanner, Prompt Firewall, Lineage, logout/login, and `390x844` mobile layout (`0` HTTP/console errors).

---

### Slide 15: Conclusion & Future Scope
- **Conclusion:** VeilTrace delivers a genuine, deployed, test-verified AI Data Security & Prompt Governance SaaS platform inspired by recent industry innovation (Matters.AI).
- **Future Enhancements:** Multi-user team RBAC, outbound Slack/SIEM webhooks, GitHub PR webhook scanning, and PDF/DOCX document parsing.
