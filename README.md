# SAINIK SAMBAL — AI-Powered Support for Military Families

> **"Strengthening Those Who Stand Together"**  
> **PromptWars HackAegis • Chosen Vertical: Social Impact & AI for Good — PS 3: SAINIK SAMBAL**

---

## 1. Executive Summary

Indian Armed Forces families (Serving personnel, Veterans, Veer Naris, and Dependents) often navigate fragmented welfare portals—such as **KSB**, **SPARSH**, **ECHS**, **CSD**, **AWES/KV**, and **Tele-MANAS**—while dealing with complex documentation rules, eligibility nuances, and regional language barriers.

**SAINIK SAMBAL** is a civilian-only, OPSEC-safe AI welfare guidance platform that translates military family situations into verified, actionable steps. It combines deterministic knowledge retrieval, multi-layered OPSEC/PII guardrails, multilingual AI synthesis (with an automatic offline fallback), and offline-ready stamped PDF dossiers—all in a lightweight, WCAG AA+ accessible web application.

---

## 2. System Architecture & Approach/Logic

### 4-Stage Grounded Pipeline

```text
+-----------------------------------------------------------------------------+
|  Stage 1: User Context + Query (React + Vite + Tailwind CSS)                |
|  - Branch / Status / Category Filters  - Multilingual (EN | HI | BN | TA)   |
|  - Life-Event Playbooks (USP 1)        - Local Readiness Tracker (USP 2)    |
+--------------------------------------+--------------------------------------+
                                       | HTTPS / JSON (8 KB max payload)
                                       v
+-----------------------------------------------------------------------------+
|  Stage 2: Express Security, Rate Limiter & OPSEC / PII Firewall             |
|  - helmet CSP & security headers, recursive XSS/NoSQL sanitizeInput         |
|  - Sliding-window rateLimiter (60 req/min/IP)                               |
|  - opsecGuard.js: Blocks troop/deployment/coord queries (403)               |
|  - Redacts Aadhaar, Service No, PAN, Mobile, DOB before AI or PDF rendering |
+--------------------------------------+--------------------------------------+
                                       | Sanitized Civilian Query + Context
                                       v
+-----------------------------------------------------------------------------+
|  Stage 3: Deterministic Retrieval, Eligibility & Playbook Engine            |
|  - retrievalEngine.js: Scores 12 verified schemes (welfareSchemes.json)     |
|  - playbookEngine.js: 4 sequenced Life-Event Action Playbooks               |
|  - cache.js: 10-minute bounded in-memory TTL cache                          |
+--------------------------------------+--------------------------------------+
                                       | Verified Scheme Records Only
                                       v
+-----------------------------------------------------------------------------+
|  Stage 4: Gemini 2.5 Flash Synthesizer (with Deterministic Offline Fallback)|
|  - geminiService.js (@google/genai) grounded strictly in retrieved schemes  |
|  - Structured JSON output + mandatory non-legal/non-medical disclaimer      |
|  - pdfService.js (pdfkit): Stamped A4 PDF Action Brief + Decision Trace     |
+-----------------------------------------------------------------------------+
```

### Why Hybrid Deterministic Grounding + Gemini?
1. **Zero Hallucinations:** Gemini 2.5 Flash is strictly instructed to synthesize answers *only* from the verified scheme records retrieved by `retrievalEngine.js`—never inventing URLs, deadlines, or eligibility criteria.
2. **Guaranteed `.gov.in` Citations:** Every response cites verified Ministry of Defence, KSB, ECHS, SPARSH, DESW, CSD, or MoHFW portals.
3. **100% Offline Evaluation Reliability:** If `GEMINI_API_KEY` is unset or an external API call fails, `geminiService.js` seamlessly switches to `buildFallbackResponse()` so all workflows and tests remain deterministic and functional.

---

## 3. Complete Feature & USP Breakdown

### Core AI Welfare Assistant (`AssistantPanel.jsx` + `geminiService.js`)
- Context-aware answers tailored to **Service Branch** (`All`, `Army`, `Navy`, `Air Force`), **Family Status** (`All`, `Serving`, `Veteran`, `Veer Nari`, `Dependent`), and **Need Category** (`Education`, `Healthcare`, `Documentation`, `Welfare`).
- Full multilingual support across **English (`en`)**, **Hindi (`hi`)**, **Bengali (`bn`)**, and **Tamil (`ta`)** for both UI controls and AI-generated guidance.
- 1-click **Quick Prompt Chips** for immediate testing.

### OPSEC & PII Redaction Firewall (`opsecGuard.js` + `security.js`)
- **OPSEC Blocker:** Detects and blocks operational/classified queries (troop movements, tactical deployments, unit coordinates, patrol schedules, weapon/missile logistics, base security) with HTTP `403` (`OPSEC_RESTRICTION`) and a supportive civilian-only notice.
- **PII Redaction:** Automatically redacts **12-digit Aadhaar** (`[REDACTED_AADHAAR]`), **Armed Forces Service Numbers** (`[REDACTED_SERVICE_NO]`), **PAN** (`[REDACTED_PAN]`), **Mobile Numbers** (`[REDACTED_MOBILE]`), and **Dates of Birth** (`[REDACTED_DOB]`) before any AI call or PDF generation.

### Verified 12-Scheme Knowledge Base & Eligibility Checker (`welfareSchemes.json` + `retrievalEngine.js`)
- **4 Categories:** `Welfare` (SPARSH Pension, KSB Financial Assistance, AFFDF, AWWA/AFWWA/NWWA, Veer Nari Support), `Education` (PMSS-KSB, AWES & KV Priority Admission), `Healthcare` (ECHS, E-Sehat Tele-consultation, Tele-MANAS Counseling), and `Documentation` (ESM Identity Card & ZSB Registration, CSD Smart Card).
- **Quick Eligibility Checker:** Deterministic branch/status evaluation returning matched criteria, verification items, and required documents.

### USP 1 — Life-Event Action Playbooks (`playbookEngine.js` + `LifeEventPlaybooks.jsx`)
4 curated situation-to-action roadmaps hydrated directly from `welfareSchemes.json`:
1. **Retiring / Transitioning to Veteran Life:** ZSB Registration & ESM ID → SPARSH e-PPO → ECHS Smart Card → CSD Smart Card.
2. **Child Entering College / Higher Education:** PMSS Scholarship → KSB Education Grant → AWES & KV Priority Seats.
3. **Veer Nari (War Widow) Immediate Support & Rehabilitation:** Special/Liberalised Family Pension → Veer Nari Rehabilitation → KSB Grants → AWWA/AFWWA/NWWA Cell.
4. **Family Healthcare & Mental Well-being:** ECHS Polyclinic → E-Sehat Tele-consultation & 48-Hour Emergency Protocol → 24x7 Tele-MANAS Counseling (`14416`).

### USP 2 — Privacy-First Document Readiness Tracker (`readinessUtils.js` + `DocumentReadiness.jsx`)
- Zero-upload checklist of 7 core documents (`ESM Identity Card`, `Discharge Book`, `SPARSH PPO`, `Dependent Card`, `Aadhaar Card`, `Bank Passbook`, `Bonafide Certificate`).
- Persisted strictly in browser `localStorage` (`sainik_sambal_doc_readiness`)—never sent to any server.
- Displays an accessible `role="progressbar"` **Readiness Score (%)** and syncs live `"Ready to Apply"` / `"X Core Docs Missing"` badges across every card in `SchemeDirectory.jsx`.

### USP 3 — Transparent Decision Trace & Stamped PDF Action Brief (`AssistantPanel.jsx` + `pdfService.js`)
- **Decision Trace Drawer:** Collapsible `aria-expanded` panel (`"Why This Was Recommended"`) exposing OPSEC/PII guardrail status, applied family context, grounded `.gov.in` domains, and response mode (`Live Gemini AI` vs. `Deterministic Offline Fallback`).
- **Stamped PDF Brief (`pdfkit`):** `POST /api/brief/pdf` re-runs `opsecGuard`, generates a ReportLab-quality A4 dossier with Regimental Olive/Brass branding, unique Reference ID (`SS-BRIEF-YYYYMMDD-XXXX`), rotated vector verification stamp, `[ ]` document checklist, clickable official URLs, and Safety Red disclaimer—paired with a secondary `@media print` quick-print button.

### Institutional Accessibility (WCAG AA+)
- **Design System:** Warm Alabaster (`#F9F8F4`), Regimental Olive-Charcoal (`#1B241E`), Soft Linen (`#EFECE5`), Muted Brass Gold (`#9A7B3E`), and Safety Red (`#8B2E24`), paired with `Instrument Serif` and `Inter`.
- Semantic landmarks (`<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>`), skip-to-content link, `aria-live="polite"` response updates, `aria-pressed` filter pills, `Escape`-closable modals, and a **High Contrast** mode toggle.

---

## 4. Complete API Reference

| Method | Endpoint | Purpose | Sample Request / Query |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Service health check | `GET /api/health` |
| `GET` | `/api/schemes` | Filterable, 10-min cached scheme directory | `GET /api/schemes?category=education&branch=Army&status=Dependent&search=PMSS` |
| `POST` | `/api/assistant/query` | OPSEC check + retrieval + Gemini/fallback guidance | `{ "query": "How do I apply for PMSS?", "userContext": { "branch": "Army", "status": "Dependent" }, "language": "en" }` |
| `POST` | `/api/eligibility/check` | Deterministic scheme eligibility & document check | `{ "schemeId": "echs-healthcare", "userContext": { "branch": "Navy", "status": "Veteran" } }` |
| `GET` | `/api/playbooks` | Cached list of 4 Life-Event Action Playbooks | `GET /api/playbooks` |
| `GET` | `/api/playbooks/:id` | Single playbook lookup (`404` on invalid ID) | `GET /api/playbooks/transition-to-veteran` |
| `POST` | `/api/brief/pdf` | OPSEC-checked, vector-stamped A4 PDF dossier | `{ "answer": "...", "nextSteps": ["..."], "documentsNeeded": ["..."], "citedSchemes": [{ "title": "...", "officialSourceUrl": "https://..." }], "userContext": { "branch": "Army" }, "language": "en" }` |

---

## 5. Evaluation Focus Areas Compliance Matrix

| Criterion | Weight | Implementation & Exact Repository Files |
| --- | --- | --- |
| **Code Quality** | High Impact | Pure ES Modules (`"type": "module"`), single-responsibility functions, JSDoc comments on all exported functions, custom React hooks, zero dead code: [`server/services/opsecGuard.js`](server/services/opsecGuard.js), [`server/services/retrievalEngine.js`](server/services/retrievalEngine.js), [`server/services/playbookEngine.js`](server/services/playbookEngine.js), [`server/services/geminiService.js`](server/services/geminiService.js), [`server/services/pdfService.js`](server/services/pdfService.js), [`client/src/hooks/useWelfareApp.js`](client/src/hooks/useWelfareApp.js), [`client/src/utils/readinessUtils.js`](client/src/utils/readinessUtils.js) |
| **Problem Statement Alignment** | Core | 12 verified schemes across 4 categories, multilingual UI (`en`, `hi`, `bn`, `ta`), Life-Event Playbooks, Document Readiness Tracker, Decision Trace & Stamped PDF Brief: [`server/data/welfareSchemes.json`](server/data/welfareSchemes.json), [`client/src/i18n/translations.js`](client/src/i18n/translations.js), [`client/src/components/LifeEventPlaybooks.jsx`](client/src/components/LifeEventPlaybooks.jsx), [`client/src/components/DocumentReadiness.jsx`](client/src/components/DocumentReadiness.jsx), [`client/src/components/AssistantPanel.jsx`](client/src/components/AssistantPanel.jsx) |
| **Security** | Medium Impact | Helmet CSP & headers, recursive XSS/NoSQL `sanitizeInput`, `8kb` payload cap, sliding-window `rateLimiter`, OPSEC blocker & PII redaction in both assistant and PDF routes, zero hardcoded secrets: [`server/middleware/security.js`](server/middleware/security.js), [`server/services/opsecGuard.js`](server/services/opsecGuard.js), [`server/routes/assistantRoutes.js`](server/routes/assistantRoutes.js), [`.env.example`](.env.example), [`.gitignore`](.gitignore) |
| **Efficiency** | Medium Impact | 10-minute bounded in-memory TTL cache, memoized React filtering (`useMemo`), lightweight `lucide-react` icons & `pdfkit` streaming (repo < 1 MB tracked): [`server/middleware/cache.js`](server/middleware/cache.js), [`client/src/components/SchemeDirectory.jsx`](client/src/components/SchemeDirectory.jsx) |
| **Testing** | Low Impact | Native Node.js test runner (`node --test`) with **24 tests across 8 suites** covering OPSEC/PII, retrieval/eligibility, Gemini fallback, playbooks, PDF binary generation, and Express API integration: [`server/tests/opsecGuard.test.js`](server/tests/opsecGuard.test.js), [`server/tests/retrievalEngine.test.js`](server/tests/retrievalEngine.test.js), [`server/tests/geminiService.test.js`](server/tests/geminiService.test.js), [`server/tests/playbookEngine.test.js`](server/tests/playbookEngine.test.js), [`server/tests/pdfService.test.js`](server/tests/pdfService.test.js), [`server/tests/api.test.js`](server/tests/api.test.js) |
| **Accessibility** | Low Impact | Semantic landmarks, skip-to-content link, `aria-live="polite"`, `aria-pressed`, `aria-expanded`, `role="progressbar"`, `Escape` modal close, and WCAG High Contrast toggle: [`client/src/index.css`](client/src/index.css), [`client/src/components/Header.jsx`](client/src/components/Header.jsx), [`client/src/components/ContextSidebar.jsx`](client/src/components/ContextSidebar.jsx) |

---

## 6. Local Setup, Running & Testing Guide

### Prerequisites
- Node.js **v18+** (tested on Node v24.20.0) and npm

### Setup & Commands
```bash
# 1. Clone the repository
git clone https://github.com/SouvikSaha2006/Sainik-Sambal.git
cd Sainik-Sambal

# 2. Configure environment variables
cp .env.example .env
# Optional: Set GEMINI_API_KEY in .env (runs 100% offline via deterministic fallback if omitted)

# 3. Install backend and frontend dependencies
npm --prefix server install
npm --prefix client install

# 4. Run the full automated test suite (24 tests)
npm test

# 5. Build the production frontend
npm --prefix client run build

# 6. Start both backend (http://localhost:5000) and frontend (http://localhost:5173)
npm run dev
```

---

## 7. Assumptions Made & Ethical Boundaries

- **Civilian-Only Welfare Scope:** SAINIK SAMBAL is strictly scoped to civilian family welfare, education, healthcare, pensions, and documentation. Operational, tactical, or classified military queries are intentionally blocked at the firewall layer.
- **Verified Public Baseline:** All 12 schemes and 4 playbooks are curated from official public `.gov.in` / `.nic.in` / Armed Forces welfare portals (`ksb.gov.in`, `echs.gov.in`, `sparsh.defencepension.gov.in`, `desw.gov.in`, `csdindia.gov.in`, `telemanas.mohfw.gov.in`, `kvsangathan.nic.in`).
- **Zero Server-Side PII Storage:** Sensitive identifiers are redacted in-memory prior to AI/PDF processing, and the Document Readiness Tracker persists state exclusively in browser `localStorage`.
- **Non-Legal / Non-Medical Disclaimer:** Guidance is informational only and does not replace Zila Sainik Boards (ZSB), Record Offices, or qualified legal, financial, and medical authorities.
