# SAINIK SAMBAL — AI-Powered Support for Military Families

**PromptWars HackAegis Submission**

---

## Chosen Vertical

**Social Impact & AI for Good** — **SAINIK SAMBAL** (*"Strengthening Those Who Stand Together"*).

SAINIK SAMBAL is a civilian-only, OPSEC-safe AI welfare guidance platform built for Indian Armed Forces families (Serving personnel, Veterans, Veer Naris, and Dependents). It bridges the gap between fragmented government portals (KSB, SPARSH, ECHS, CSD, AWES/KV, Tele-MANAS) and families navigating education scholarships, healthcare, pensions, and documentation.

---

## Approach & Logic

SAINIK SAMBAL enforces a **3-Layer Grounded Architecture** so that every response is operationally safe, privacy-preserving, and strictly anchored in verified official records:

```text
+-------------------------------------------------------------------------+
|                    React + Vite + Tailwind Frontend                     |
|  - Context Sidebar & Eligibility Checker   - Life-Event Playbooks (USP1)|
|  - Local Document Readiness Tracker (USP2) - Decision Trace & Print (3) |
+------------------------------------+------------------------------------+
                                     | HTTPS / JSON (8 KB max payload)
                                     v
+-------------------------------------------------------------------------+
|              Layer 1: Security, Sanitization & OPSEC Firewall           |
|  - helmet CSP/Headers, sliding-window rateLimiter, sanitizeInput        |
|  - opsecGuard.js: Blocks troop/deployment/coord queries (403)           |
|  - Redacts Aadhaar, Service No, PAN, Mobile, DOB before AI/logging      |
+------------------------------------+------------------------------------+
                                     | Sanitized Civilian Query + Context
                                     v
+-------------------------------------------------------------------------+
|        Layer 2: Deterministic Retrieval, Eligibility & Playbooks        |
|  - retrievalEngine.js: Scores 12 verified schemes (welfareSchemes.json) |
|  - playbookEngine.js: 4 sequenced Life-Event Action Playbooks           |
|  - cache.js: 10-min bounded in-memory TTL cache for schemes/playbooks   |
+------------------------------------+------------------------------------+
                                     | Verified Scheme Records Only
                                     v
+-------------------------------------------------------------------------+
|          Layer 3: Gemini Contextual Synthesizer + Offline Fallback      |
|  - geminiService.js (@google/genai, gemini-2.5-flash)                   |
|  - Multilingual output (EN / HI / BN / TA) + mandatory disclaimer       |
|  - Deterministic offline fallback if GEMINI_API_KEY is unset/unavailable|
+-------------------------------------------------------------------------+
```

---

## How the Solution Works

### End-to-End User Journey
1. **Set Family Context:** The user selects their Service Branch (`All`, `Army`, `Navy`, `Air Force`), Family Status (`Serving`, `Veteran`, `Veer Nari`, `Dependent`), and Need Category (`Education`, `Healthcare`, `Documentation`, `Welfare`) in the sidebar.
2. **Ask the Welfare Assistant:** The user clicks a Quick Prompt Chip or types a question in English, Hindi, Bengali, or Tamil.
3. **OPSEC & PII Check:** Input is sanitized, PII (Aadhaar, PAN, Service Numbers, Mobile, DOB) is redacted locally on the server, and any operational/deployment query is blocked with a supportive civilian-only notice.
4. **Grounded Guidance:** The retrieval engine selects the most relevant verified schemes and passes *only* those records to Gemini 2.5 Flash (or the deterministic offline fallback), returning plain-language guidance, numbered next steps, required documents, official `.gov.in` links, and the mandatory disclaimer.
5. **Explore USPs:**
   - **USP 1 — Life-Event Action Playbooks:** 4 curated situation-to-action roadmaps (`Retiring / Transitioning to Veteran Life`, `Child Entering College / Higher Education`, `Veer Nari Immediate Support & Rehabilitation`, `Family Healthcare & Mental Well-being`) with sequenced steps, timelines, and official portal links.
   - **USP 2 — Zero-Upload Document Readiness Tracker:** Privacy-first checklist of 7 core military-family documents stored strictly in browser `localStorage` (`sainik_sambal_doc_readiness`), syncing live `"Ready to Apply"` / `"X Core Docs Missing"` badges across all 12 scheme cards.
   - **USP 3 — Decision Traceability & Offline Printable Brief:** Expandable `"Why This Was Recommended (Decision Trace)"` drawer showing OPSEC status, applied context, grounded domains, and response mode—paired with a 1-click `"Print / Save Offline Brief"` (`@media print`) formatter.

### API Endpoints
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/schemes` | Filterable, cached directory of 12 verified schemes |
| `POST` | `/api/assistant/query` | OPSEC check + retrieval + Gemini/fallback guidance |
| `POST` | `/api/eligibility/check` | Deterministic scheme eligibility & document checklist |
| `GET` | `/api/playbooks` | Cached list of 4 Life-Event Action Playbooks |
| `GET` | `/api/playbooks/:id` | Single playbook lookup with `404` handling |

### Local Setup Instructions
```bash
# 1. Configure environment variables
cp .env.example .env
# Optional: Add GEMINI_API_KEY in .env (app works 100% offline via fallback without it)

# 2. Install dependencies
npm --prefix server install
npm --prefix client install

# 3. Run automated tests
npm test

# 4. Start backend (port 5000) and frontend (port 5173)
npm run dev
```

---

## Evaluation Focus Areas Mapping

| Criterion | Implementation & Exact Repository Files |
| --- | --- |
| **Code Quality** (High Impact) | Modular ES Modules, single-responsibility pure functions, JSDoc comments, zero dead code: [`server/services/opsecGuard.js`](server/services/opsecGuard.js), [`server/services/retrievalEngine.js`](server/services/retrievalEngine.js), [`server/services/playbookEngine.js`](server/services/playbookEngine.js), [`server/services/geminiService.js`](server/services/geminiService.js), [`client/src/hooks/useWelfareApp.js`](client/src/hooks/useWelfareApp.js), [`client/src/utils/readinessUtils.js`](client/src/utils/readinessUtils.js) |
| **Problem Statement Alignment** | Grounded 12-scheme dataset, multilingual UI (`en`, `hi`, `bn`, `ta`), Life-Event Playbooks, Document Readiness Tracker, Decision Trace & Printable Brief: [`server/data/welfareSchemes.json`](server/data/welfareSchemes.json), [`client/src/i18n/translations.js`](client/src/i18n/translations.js), [`client/src/components/LifeEventPlaybooks.jsx`](client/src/components/LifeEventPlaybooks.jsx), [`client/src/components/DocumentReadiness.jsx`](client/src/components/DocumentReadiness.jsx), [`client/src/components/AssistantPanel.jsx`](client/src/components/AssistantPanel.jsx) |
| **Security** (Medium Impact) | Helmet CSP/headers, recursive XSS/NoSQL input sanitization, `8kb` payload cap, sliding-window rate limiter, OPSEC blocker & PII redactor, zero hardcoded keys: [`server/middleware/security.js`](server/middleware/security.js), [`server/services/opsecGuard.js`](server/services/opsecGuard.js), [`.env.example`](.env.example), [`.gitignore`](.gitignore) |
| **Efficiency** (Medium Impact) | 10-minute bounded in-memory TTL cache, memoized React filtering (`useMemo`), lightweight `lucide-react` icons, zero heavy media assets: [`server/middleware/cache.js`](server/middleware/cache.js), [`client/src/components/SchemeDirectory.jsx`](client/src/components/SchemeDirectory.jsx) |
| **Testing** (Low Impact) | Native Node.js test runner (`node --test`) covering OPSEC/PII, retrieval/eligibility, Gemini fallback, playbooks, and Express API integration (21 tests / 6 suites): [`server/tests/opsecGuard.test.js`](server/tests/opsecGuard.test.js), [`server/tests/retrievalEngine.test.js`](server/tests/retrievalEngine.test.js), [`server/tests/geminiService.test.js`](server/tests/geminiService.test.js), [`server/tests/playbookEngine.test.js`](server/tests/playbookEngine.test.js), [`server/tests/api.test.js`](server/tests/api.test.js) |
| **Accessibility** (Low Impact) | Semantic landmarks (`<header>`, `<main>`, `<aside>`, `<nav>`, `<footer>`), skip-to-content link, `aria-live="polite"`, `aria-pressed`, `aria-expanded`, `role="progressbar"`, keyboard Escape modal close, and WCAG High Contrast mode: [`client/src/index.css`](client/src/index.css), [`client/src/components/Header.jsx`](client/src/components/Header.jsx), [`client/src/components/ContextSidebar.jsx`](client/src/components/ContextSidebar.jsx) |

---

## Assumptions Made

- **Civilian-Only Scope:** SAINIK SAMBAL strictly serves civilian family welfare, education, healthcare, pension, and documentation needs; operational, tactical, or classified military queries are intentionally blocked.
- **Verified Public Baseline:** All 12 scheme records and 4 playbooks are anchored to public `.gov.in` / `.nic.in` / official Armed Forces welfare portals (`ksb.gov.in`, `echs.gov.in`, `sparsh.defencepension.gov.in`, `desw.gov.in`, `csdindia.gov.in`, `telemanas.mohfw.gov.in`, `kvsangathan.nic.in`).
- **Local-Only Document Privacy:** The Document Readiness Tracker stores checkbox states exclusively in the user's browser `localStorage` and never uploads documents or checklist state to any server.
- **Non-Legal / Non-Medical Disclaimer:** Guidance provided by the platform is informational only and does not replace official Zila Sainik Boards, Record Offices, or legal, financial, and medical authorities.
