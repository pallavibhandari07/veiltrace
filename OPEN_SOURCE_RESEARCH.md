# Open-Source Ecosystem Research

**Research Date:** December 15, 2026  
**Selected Product:** **VeilTrace** (AI-Native Data Security Posture, Lineage & Prompt Governance Platform)

To ensure our implementation reflects industry best practices without copying any commercial or open-source product, we researched three foundational open-source projects in PII detection, secret scanning, and LLM guardrails.

---

## 1. Microsoft Presidio (`data-privacy-stack/presidio`, formerly `microsoft/presidio`)

- **GitHub URL:** https://github.com/microsoft/presidio *(redirects to `https://github.com/data-privacy-stack/presidio`)*
- **Purpose:** Open-source SDK and framework for detecting, classifying, and anonymizing PII and PHI across text, structured tables, and images.
- **Main Technologies:** Python, spaCy / Stanza / Hugging Face NER, Regex & checksum recognizers, Docker/REST microservices.
- **Important Features:**
  - Modular `AnalyzerEngine` (pattern + checksum + context-word + NER detection) and `AnonymizerEngine` (redact, mask, replace, hash, encrypt).
  - Context-aware scoring that adjusts confidence based on surrounding words.
  - Support for multi-entity overlap resolution and custom `PatternRecognizer` plugins.
- **License:** **MIT License** (permissive; allows commercial use, modification, and integration with copyright/license attribution).
- **How It Relates to VeilTrace & Inspiration Used:**
  - Rather than running a heavy Python spaCy container separately, **VeilTrace** adapts Presidio's **two-stage Analyzer → Anonymizer architecture** directly in TypeScript/Node.js, pairing deterministic pattern + checksum recognizers (e.g., Luhn validation for payment cards, Verhoeff checksum awareness for Aadhaar, PAN/SSN/Email/Phone patterns) with **Gemini API semantic context scoring** to eliminate false positives.

---

## 2. Gitleaks (`gitleaks/gitleaks`)

- **GitHub URL:** https://github.com/gitleaks/gitleaks
- **Purpose:** Fast secret-detection tool for scanning codebases, git histories, files, and stdin for hardcoded credentials, API keys, private keys, and tokens.
- **Main Technologies:** Go, TOML rule configuration, regular expressions, Shannon entropy calculation.
- **Important Features:**
  - Extensive rule definitions matching cloud & SaaS secret formats (AWS, GCP, Stripe, GitHub, Slack, JWTs, PEM private keys).
  - Shannon entropy scoring to detect high-randomness secrets while filtering low-entropy false positives.
  - Allowlists, baseline suppression, and structured JSON/SARIF reporting.
- **License:** **MIT License** for the core open-source CLI and rule engine *(note: `gitleaks-action` has separate org-level licensing; VeilTrace uses only MIT concepts and writes its own scanner)*.
- **How It Relates to VeilTrace & Inspiration Used:**
  - VeilTrace implements an original **JavaScript/Node.js Shannon Entropy + Pattern Secret Detector** inspired by Gitleaks' dual regex + entropy verification strategy, extended with custom user-editable MongoDB policies and line/column offset tracking for source files, `.env` dumps, JSON payloads, and LLM prompts.

---

## 3. LLM Guard (`protectai/llm-guard`)

- **GitHub URL:** https://github.com/protectai/llm-guard
- **Purpose:** Security toolkit acting as a firewall/gateway around LLMs to inspect and sanitize both incoming user prompts and outgoing model responses.
- **Main Technologies:** Python, FastAPI, Transformer classifiers, Presidio integration, regex/heuristic scanners.
- **Important Features:**
  - **Input Scanners:** Prompt injection detection, PII anonymization, secret blocking, toxicity/code/gibberish filtering.
  - **Output Scanners:** Sensitive data leakage prevention, malicious URL scanning, relevance/consistency checks.
  - Reversible placeholder vaulting (`[REDACTED_ENTITY_1]`) so anonymized prompts remain coherent for downstream LLMs.
- **License:** **MIT License** (permissive; free for modification and SaaS use with attribution).
- **How It Relates to VeilTrace & Inspiration Used:**
  - VeilTrace builds a native **AI Prompt Firewall & Sanitizer Gateway** (`/api/v1/guard/inspect`) inspired by LLM Guard's Input → Vaulted Redaction → LLM Execution → Output Check pipeline, but enhances it with **MongoDB-persisted data lineage graphs**, **Gemini-powered contextual risk explanation**, and **human-in-the-loop incident triage**.

---

## Originality & Differentiation Strategy

VeilTrace is **not** a clone or wrapper of any of the above repositories or Matters.AI:

| Dimension | Open-Source Tools (Presidio / Gitleaks / LLM Guard) | VeilTrace Original Implementation |
|---|---|---|
| **User Interface** | CLI / minimal API docs | Full multi-view SaaS Security Operations Console (React + Tailwind + Framer Motion) |
| **Persistence & Ownership** | Stateless per-run CLI/API | MongoDB Atlas multi-tenant schema (`Users`, `Projects`, `Policies`, `ScanJobs`, `Findings`, `LineageEvents`, `ApiKeys`, `AuditLogs`) |
| **Hybrid AI Layer** | Local regex/NER/small models | Hybrid deterministic scanner (Regex + Entropy + Luhn/Verhoeff) + **Gemini Structured Risk & Remediation Engine** |
| **Lineage & Governance** | None (single-scan output only) | End-to-end **Data Lineage Graph** tracing Source → Policy Rule → Entity Classification → Destination (e.g., LLM/Cloud/Repo) |
| **Workflow & Access** | Local scripts | Authenticated SaaS workspace with incident triage lifecycle, custom policy CRUD, file uploads, and scoped API keys |

---

## License Compliance & Attribution Plan
- All three reference projects use the permissive **MIT License**.
- VeilTrace writes 100% original TypeScript/JavaScript code in both backend and frontend, does not copy source files from these repos, and credits them clearly in `README.md` under **Credits and Acknowledgements** and **Open-Source Repository References**.
