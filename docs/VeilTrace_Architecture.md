# VeilTrace — System & Security Architecture Documentation

**Project:** VeilTrace  
**Live Frontend:** https://veiltrace-hazel.vercel.app/  
**Live Backend:** https://veiltrace-api.onrender.com  
**Repository:** https://github.com/pallavibhandari07/veiltrace  

---

## 1. High-Level Architecture

```mermaid
flowchart TD
    Browser["User Browser (React 19 + Vite SPA on Vercel)"] -->|HTTPS + JWT Bearer| Express["Express.js API Server (Render)"]
    ExtApp["External App / CI Script"] -->|HTTPS + x-api-key| Express

    subgraph BackendLayers["Backend Service Layers"]
        MW["Helmet + CORS + Rate Limit + Morgan + Auth + Zod"]
        Scanner["Deterministic Scanner (Regex + Entropy + Luhn + Verhoeff)"]
        PolicyLoader["Workspace Policy Loader (MongoDB)"]
        GeminiSvc["AI Security Service (@google/genai + Zod JSON Validation)"]
        Orch["Scan Orchestrator & Lineage Builder"]
    end

    Express --> MW --> Orch
    Orch --> PolicyLoader --> Scanner
    Scanner --> GeminiSvc
    GeminiSvc --> Mongo["MongoDB Atlas (veiltrace DB - 8 Collections)"]
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework & Build:** React 19, TypeScript, Vite 6 (`dist/` static bundle), Tailwind CSS, Framer Motion, Lucide React, React Router DOM v7.
- **SPA Routing & State:**
  - `AuthContext` (`src/context/AuthContext.tsx`) persists JWT tokens in `localStorage`, hydrates the session via `GET /api/v1/auth/me`, and exposes `login`, `register`, `logout`, and `refreshUser`.
  - `ProtectedRoute` guards `/app/*` routes while showing a loading state during session verification.
  - `api.ts` (`src/services/api.ts`) centralizes typed HTTP requests (`VITE_API_BASE_URL`), attaches `Authorization: Bearer <token>`, supports `FormData` file uploads, and surfaces structured backend validation messages.
- **Pages:** `LandingPage`, `AuthPage`, `OverviewPage`, `ScannerPage`, `PromptFirewallPage`, `LineagePage`, `FindingsPage`, `PoliciesPage`, `ApiKeysPage`, `SettingsPage`.

---

## 3. Backend Architecture (`backend/`)

Layered ESM Express architecture (`routes -> validators -> middleware -> controllers -> services -> models`):
- **Security & Middleware:**
  - `helmet()` sets HTTP security headers.
  - `cors()` enforces strict origin checking against `CLIENT_ORIGIN` (allowing `https://veiltrace-hazel.vercel.app` in production).
  - `express-rate-limit` applies `generalLimiter` (300 req / 15 min), `authLimiter` (30 req / 15 min), and `aiScanLimiter` (25 req / min).
  - `multer.memoryStorage()` limits file uploads to 1 file ≤ 2 MB in memory (never writing unmasked payloads to disk).
  - `errorHandler.js` normalizes `ZodError`, `MulterError`, `Mongoose CastError`/`ValidationError`, duplicate keys (`11000`), and `AppError` without leaking stack traces or environment variables.

---

## 4. Database Architecture (`MongoDB Atlas`)

Eight indexed collections inside the dedicated `veiltrace` database:
1. `users`: Account identity, `passwordHash` (`select: false`, bcrypt 12 rounds), organization, role.
2. `projects`: Monitored pipelines/sources scoped to `userId`.
3. `policies`: Built-in baseline rules (`isBuiltIn: true`) and custom ReDoS-validated user regex rules.
4. `scanjobs`: Inspection metadata, `contentHash`, `riskScore`, `aiStatus`, `aiSummary`, `complianceImpact`, `remediationSteps`, `redactedPreview`, `firewallDecision`.
5. `findings`: Detected entities with `maskedValue`, `valueFingerprint` (16-char SHA-256 prefix), `contextSnippet` (masked), `severity`, `status`, `analystNotes`, `resolvedAt`.
6. `lineageevents`: Directed flow edges (`sourceNode` → `detectorStage` → `destinationNode`, `actionTaken`, `highestSeverity`, `entityTypes`).
7. `apikeys`: Scoped programmatic keys stored strictly as SHA-256 `keyHash` + `keyPrefix`.
8. `auditlogs`: Immutable record of workspace security and triage events.

---

## 5. Scanner Pipeline (`deterministicScanner.js` + `scanOrchestrator.js`)

```mermaid
sequenceDiagram
    participant Client
    participant API as Scan/Guard Controller
    participant Det as Deterministic Scanner
    participant AI as Gemini AI Service
    participant DB as MongoDB Atlas

    Client->>API: Submit text, file, or prompt
    API->>DB: Load enabled workspace Policies
    API->>Det: Run Regex + Entropy + Checksums + Custom Policies
    Det-->>API: Non-overlapping findings + Tokenized redactedText + Baseline risk
    alt Findings > 0 and AI enabled
        API->>AI: Send masked findings + XML-wrapped redacted excerpt
        AI-->>API: Zod-validated JSON (or deterministic fallback on error)
    end
    API->>DB: Persist ScanJob, Findings, LineageEvent, AuditLog
    API-->>Client: Return scanJob, findings, redacted output
```

---

## 6. AI Prompt Firewall Pipeline (`guardController.js`)

1. Accepts `JWT` or `x-api-key` (`requireJwtOrApiKey` middleware).
2. Runs deterministic inspection with active workspace policies (`runDeterministicScan`).
3. Computes `decision`:
   - `blocked` if `shouldBlock` (`critical` severity, `prompt_injection` category, or `policyAction === 'block'`).
   - `redacted` if non-blocking PII/findings exist.
   - `allowed` if zero findings exist.
4. Persists `ScanJob`, `Finding` docs, `LineageEvent`, and `AuditLog`.
5. Only when `runSafeModel === true` and `decision !== 'blocked'`, forwards `result.redactedText` (never raw `prompt`) to `executeSafePromptWithGemini`.

---

## 7. Data Lineage Pipeline (`analyticsController.js`)

`GET /api/v1/analytics/lineage` queries recent `LineageEvent` documents for `req.user._id` (optionally filtered by `projectId`), constructs deduplicated `source`, `detector`, and `destination` nodes with aggregated counts and highest severities, and returns edges + chronological flow events to `LineagePage.tsx` for interactive node filtering.
