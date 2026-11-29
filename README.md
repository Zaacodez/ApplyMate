<div align="center">
  <img src="docs/branding/logo.svg" alt="ApplyMate Logo" width="280" />

  <h3>Your entire job search journey, powered by transparent AI.</h3>

  <p>
    A full-stack, bilingual (<strong>English &amp; Bahasa Indonesia</strong>) AI career workspace built with
    <strong>Next.js 16</strong>, <strong>TypeScript (strict)</strong>, <strong>Supabase PostgreSQL + RLS</strong>,
    and <strong>Google Gemini</strong>.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16_App_Router-0F172A?style=flat-square&logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/TypeScript-Strict_Mode-2563EB?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-059669?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Google_Gemini-Structured_JSON-1D4ED8?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini" />
    <img src="https://img.shields.io/badge/i18n-EN_%7C_ID-475569?style=flat-square" alt="Bilingual EN and ID" />
    <img src="https://img.shields.io/badge/License-MIT-0F172A?style=flat-square" alt="MIT License" />
  </p>

  <br />

  <img src="docs/showcase/hero.png" alt="ApplyMate Main Product Hero" width="100%" />
</div>

---

## Introduction

Job seekers often juggle disconnected CV editors, opaque "ATS score" checkers that invent percentages, AI writers that fabricate credentials, and messy spreadsheets.

**ApplyMate** brings the entire job application lifecycle into one calm, light-themed SaaS workspace designed for fresh graduates, university students, career switchers, and experienced professionals across Indonesia and global markets. AI handles structured extraction, reasoning, and coaching—while deterministic TypeScript logic controls match math, anti-fabrication checks, permissions, and audited workflow transitions.

---

## Product Overview

<p align="center">
  <img src="docs/showcase/product-overview.png" alt="ApplyMate Multi-Screen Product Showcase" width="100%" />
</p>

<p align="center">
  <img src="docs/showcase/mobile-preview.png" alt="ApplyMate Responsive Mobile Preview" width="100%" />
</p>

---

## Key Features

<p align="center">
  <img src="docs/showcase/feature-overview.png" alt="ApplyMate Feature Architecture Overview" width="100%" />
</p>

| Module | What It Delivers |
|---|---|
| **Overview Dashboard** | Real-time KPIs, application conversion funnel, primary resume health, upcoming interviews, and recent AI audits—computed strictly from user database records. |
| **My Resumes** | Secure PDF (`unpdf`) & DOCX (`mammoth`) upload with magic-byte validation, 5 MB limit, private encrypted bucket storage, 60-second signed URLs, and immutable version history. |
| **AI Resume Analyzer** | Structured extraction and clarity/structure/keyword rubric scoring, weak bullet detection, missing information alerts, and saved history (never claims guaranteed ATS pass rates). |
| **Job Description Matcher** | AI extracts verbatim JD vs. Resume proof while TypeScript computes deterministic compatibility scores using configurable weights (`40% Tech / 25% Exp / 15% Edu / 15% Projects / 5% Certs`). |
| **AI Resume Optimizer** | Before-and-after diff editor with per-suggestion Accept/Reject/Edit controls, deterministic **Zero-Fabrication Guard**, preserved original versions, and PDF/DOCX export. |
| **Cover Letter Generator** | Grounded drafts tailored to resume + JD with 4 tones, 3 templates, EN/ID support, per-section regeneration, CV proof tags, saved drafts, and PDF/DOCX export. |
| **AI Interview Coach** | Interactive one-question-at-a-time mock interviews (HR, Technical, Behavioral, Situational, General) across 4 difficulty levels with a 6-axis Recharts Radar evaluation report. |
| **Job Application Tracker** | 7-stage pipeline (`Wishlist → Applied → Assessment → Interview → Offer → Rejected → Withdrawn`) with accessible `@dnd-kit` Kanban, List, Calendar, Analytics, and transactional status history. |
| **Career Intelligence** | Evidence-cited skill gap comparison chart, career readiness score, interactive checkable learning roadmaps, and targeted portfolio project recommendations. |
| **Smart Automation & i18n** | 6 toggleable workflow rules tracked with idempotency keys and retry logs, hourly reminder cron, notifications center, and 100% English / Bahasa Indonesia UI & AI parity. |

---

## Module Showcase

### Overview Dashboard
<img src="docs/showcase/dashboard.png" alt="ApplyMate Overview Dashboard Showcase" width="100%" />

### AI Resume Analyzer
<img src="docs/showcase/resume-analyzer.png" alt="ApplyMate AI Resume Analyzer Showcase" width="100%" />

### Deterministic Job Matcher
<img src="docs/showcase/job-matcher.png" alt="ApplyMate Job Matcher Showcase" width="100%" />

### AI Interview Coach
<img src="docs/showcase/interview-coach.png" alt="ApplyMate AI Interview Coach Showcase" width="100%" />

### Job Application Tracker
<img src="docs/showcase/application-tracker.png" alt="ApplyMate Job Application Tracker Showcase" width="100%" />

### Career Intelligence
<img src="docs/showcase/career-intelligence.png" alt="ApplyMate Career Intelligence Showcase" width="100%" />

<details>
  <summary><strong>View Full-Resolution Application Screenshots (10 Screens)</strong></summary>
  <br />
  <table>
    <tr>
      <td align="center"><strong>Landing Page</strong><br /><img src="docs/screenshots/landing-page.png" alt="Landing Page" width="460" /></td>
      <td align="center"><strong>Main Dashboard</strong><br /><img src="docs/screenshots/dashboard.png" alt="Dashboard" width="460" /></td>
    </tr>
    <tr>
      <td align="center"><strong>My Resumes</strong><br /><img src="docs/screenshots/resumes.png" alt="My Resumes" width="460" /></td>
      <td align="center"><strong>Resume Analyzer</strong><br /><img src="docs/screenshots/analyzer.png" alt="Resume Analyzer" width="460" /></td>
    </tr>
    <tr>
      <td align="center"><strong>Job Matcher</strong><br /><img src="docs/screenshots/job-matcher.png" alt="Job Matcher" width="460" /></td>
      <td align="center"><strong>Resume Optimizer</strong><br /><img src="docs/screenshots/optimizer.png" alt="Resume Optimizer" width="460" /></td>
    </tr>
    <tr>
      <td align="center"><strong>Cover Letter Generator</strong><br /><img src="docs/screenshots/cover-letters.png" alt="Cover Letter Generator" width="460" /></td>
      <td align="center"><strong>AI Interview Coach</strong><br /><img src="docs/screenshots/interview-coach.png" alt="Interview Coach" width="460" /></td>
    </tr>
    <tr>
      <td align="center"><strong>Job Applications Kanban</strong><br /><img src="docs/screenshots/applications.png" alt="Job Applications" width="460" /></td>
      <td align="center"><strong>Career Intelligence</strong><br /><img src="docs/screenshots/career-intelligence.png" alt="Career Intelligence" width="460" /></td>
    </tr>
  </table>
</details>

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router + `proxy.ts`), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Radix UI / shadcn primitives, Lucide icons, Recharts, `@dnd-kit/core`, React Hook Form, Zod v4, `next-intl` |
| **Backend** | Next.js Server Components (`force-dynamic` on authenticated routes), 19 Route Handlers, `after()` non-blocking automation execution, Vercel Cron |
| **Database & Auth** | Supabase PostgreSQL (21 normalized tables), Supabase Auth (SSR cookies), Supabase Private Storage, Row-Level Security (RLS) |
| **AI & Documents** | `@google/genai` (structured JSON + Zod validation), `unpdf`, `mammoth`, `pdf-lib`, `docx` |
| **Quality & Testing** | Vitest, Testing Library, ESLint 9 flat config, strict `tsc --noEmit` |

---

## System Architecture

<p align="center">
  <img src="docs/diagrams/system-architecture.png" alt="ApplyMate System Architecture Diagram" width="100%" />
</p>

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md) for full service boundaries and endpoint contracts.

---

## Database Architecture

<p align="center">
  <img src="docs/diagrams/database-erd.png" alt="ApplyMate 21-Table PostgreSQL ERD" width="100%" />
</p>

All 4 versioned SQL migrations live in [`supabase/migrations/`](supabase/migrations/):
- `0001_initial_schema.sql` — 21 normalized tables, UUID PKs, check constraints, composite indexes, and `updated_at` triggers.
- `0002_rls_policies.sql` — Explicit per-user RLS (`(SELECT auth.uid()) = user_id`) enabled on 21/21 tables.
- `0003_storage_buckets.sql` — Private `resumes` (5 MB) and `avatars` (2 MB) buckets with folder-scoped RLS (`{user_id}/...`).
- `0004_auth_triggers.sql` — Auto-provisions `profiles`, `user_preferences`, and 6 default `automation_rules` on signup, plus transactional `transition_application_status` RPC.

---

## Installation

### Prerequisites
- Node.js 20+ (verified on `v24.22.1`) and npm 10+
- A [Supabase](https://supabase.com) project
- A [Google Gemini API](https://aistudio.google.com) key

### Setup Steps

```bash
# 1. Clone the repository and install dependencies
git clone https://github.com/Zaacodez/ApplyMate.git
cd ApplyMate
npm install

# 2. Create environment config
cp .env.example .env.local
```

Apply the 4 migrations in order via Supabase SQL Editor or CLI:

```bash
npx supabase db push
```

Run locally:

```bash
npm run dev
```

> **Quick Local UI Preview (No API Keys Required):**
> Reviewers evaluating the interface locally before configuring Supabase/Gemini can run:
> ```bash
> APPLYMATE_DEMO_PREVIEW=true npm run dev
> ```
> Demo preview activates **only** when `APPLYMATE_DEMO_PREVIEW=true` is explicitly set and Supabase keys are absent, and badges the workspace clearly as `Demo Data`.

---

## Environment Configuration

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Your Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Admin key for scheduled `/api/cron/reminders` |
| `GEMINI_API_KEY` | Server Only | Google Gemini API key (never expose to client) |
| `GEMINI_MODEL` | Server Only | Optional override (defaults to `gemini-2.5-flash`) |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Base URL for auth callbacks (`http://localhost:3000` in dev) |
| `CRON_SECRET` | Server Only | Bearer token protecting `/api/cron/reminders` |

Full deployment walkthrough (Vercel + Supabase Auth callback setup): [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Usage Guide

1. **Create Account & Set Language** — Register at `/en/register` or `/id/register`; switch EN ↔ ID anytime from the top bar or Settings.
2. **Upload & Audit CV** — Upload a PDF or DOCX resume in **My Resumes**; review strengths, missing info, and weak bullets in **Resume Analyzer**.
3. **Match Against Target Job** — Paste a job description in **Job Matcher**, tune the 5 scoring weights (summing to 100%), and inspect **Extracted Evidence** vs. **AI Interpretation**.
4. **Optimize & Export Truthfully** — Rewrite weak bullets in **Resume Optimizer** (Accept/Reject/Edit per suggestion while preserving original `v1`), draft a grounded letter in **Cover Letter Generator**, and export clean PDF or DOCX files.
5. **Practice & Track** — Run timed mock rounds in **Interview Coach**, move opportunities across the 7-column **Job Applications** board, and track skill-gap milestones in **Career Intelligence**.

---

## AI Integration Architecture

All Google Gemini calls route through a single server-only gateway ([`src/lib/ai/client.ts`](src/lib/ai/client.ts)):

- **Separated Prompt Registry** ([`src/lib/ai/prompts.ts`](src/lib/ai/prompts.ts)) — Versioned EN & ID prompt templates isolated from UI and business logic.
- **Strict Zod Output Contracts** ([`src/lib/ai/schemas.ts`](src/lib/ai/schemas.ts)) — Every AI JSON response is parsed and validated before persistence; invalid payloads trigger bounded exponential retries.
- **Deterministic Scoring** ([`src/lib/scoring/match-calculator.ts`](src/lib/scoring/match-calculator.ts)) — Compatibility scores are calculated mathematically from extracted evidence ratios and user weights, never invented by the LLM.
- **Anti-Fabrication Verification** ([`src/lib/scoring/fabrication-guard.ts`](src/lib/scoring/fabrication-guard.ts)) — Deterministically flags novel tech keywords, certifications, or numeric metrics absent from the candidate's original resume.
- **Rate Limiting & PII-Free Telemetry** — Per-user sliding-window limit (30 AI requests/hour) logged to `ai_usage_logs` with token counts and latency only—zero CV text logged.

---

## Security & Privacy

- **Upload Validation**: Enforces 5 MB limit (2 MB avatars), allowed MIME types, and binary magic-byte inspection (`%PDF`, `PK\x03\x04`) to reject spoofed uploads.
- **Private Storage & Signed URLs**: Uploaded resumes live in a private Supabase bucket scoped to `{user_id}/` and download only via server-authenticated 60-second signed URLs.
- **Database Isolation**: Every route verifies `supabase.auth.getUser()` server-side, reinforced by Row-Level Security on all 21 PostgreSQL tables.
- **User Data Ownership**: Self-service JSON export and permanent resume + storage object purge available under **Settings → Privacy & Data** (`/api/privacy/data`). Personal documents are never used for AI training.
- **HTTP Hardening**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` configured globally in `next.config.ts`.

---

## Testing & Verification

```bash
npm run typecheck   # Strict TypeScript check
npm test            # Vitest unit, integration, i18n parity & 21-table RLS checks
npm run lint        # ESLint 9 check
npm run build       # Production build verification
```

See [docs/TESTING.md](docs/TESTING.md) for test suite details and end-to-end verification checklists.

---

## Project Roadmap

- [x] **Phase 0**: Architecture design, 21-table ERD, design tokens, and 12-screen UI direction
- [x] **Phase 1**: Next.js 16 foundation, Supabase Auth, RLS migrations, App Shell, and EN/ID i18n
- [x] **Phase 2**: Private CV storage, PDF/DOCX extraction, centralized Gemini gateway, and Resume Analyzer
- [x] **Phase 3**: Job Description Analyzer and deterministic weighted Job Matcher
- [x] **Phase 4**: Anti-fabrication Resume Optimizer, Cover Letter Generator, and PDF/DOCX exports
- [x] **Phase 5**: Interactive AI Interview Coach and 6-axis Recharts Radar reports
- [x] **Phase 6**: Grounded Career Intelligence and interactive Learning Roadmaps
- [x] **Phase 7**: 7-stage Job Application Tracker (Kanban, List, Calendar, Analytics) and live Dashboard
- [x] **Phase 8**: 6 Smart Automation rules, execution logs, retries, notifications, and hourly cron reminders
- [x] **Phase 9–10**: Automated test suite, strict build verification, security headers, and deployment docs
- [x] **Phase 11**: High-resolution screenshots, promotional showcase graphics, architecture/ERD diagrams, and portfolio README

## Future Improvements

- Optional OCR adapter behind `DocumentParser` for scanned image-only PDFs
- `.ics` calendar export for scheduled interviews and follow-up reminders
- Browser extension to clip job descriptions directly into **Job Matcher**
- Voice input mode for **AI Interview Coach** using browser speech recognition

---

## License

Released under the [MIT License](LICENSE).
