# ApplyMate — System Architecture & Database ERD

## 1. High-Level Architecture

ApplyMate is built as a strictly typed, single-runtime full-stack Next.js 16 (App Router) application backed by Supabase (PostgreSQL + Auth + Private Storage + Row-Level Security) and Google Gemini via a centralized server-only AI gateway.

```mermaid
flowchart TD
    Browser["Next.js Client (React 19 + Tailwind v4 + shadcn/ui + Recharts + next-intl EN/ID)"]
    Proxy["Next.js 16 Proxy (src/proxy.ts: i18n + Supabase Session Refresh + Route Guard)"]
    RSC["Server Components (SSR Data Loaders)"]
    API["API Route Handlers (/api/resumes, /api/ai/*, /api/applications, /api/exports, /api/automations)"]

    DocPipe["Document Pipeline (unpdf + mammoth + pdf-lib + docx)"]
    Scoring["Deterministic Domain Logic (match-calculator.ts + fabrication-guard.ts)"]
    AutoSvc["Smart Automation Dispatcher (after() + idempotent DB executions)"]
    AIGateway["Centralized Gemini AI Gateway (src/lib/ai/client.ts + prompts.ts + schemas.ts)"]

    SupaAuth["Supabase Auth"]
    SupaDB[("Supabase PostgreSQL (21 Tables + RLS)")]
    SupaStore["Supabase Private Storage (resumes, avatars)"]
    Gemini["Google Gemini API"]

    Browser --> Proxy
    Proxy --> RSC
    Proxy --> API
    Proxy --> SupaAuth
    RSC --> SupaDB
    API --> DocPipe
    API --> Scoring
    API --> AutoSvc
    API --> AIGateway
    AIGateway --> Gemini
    AIGateway --> SupaDB
    DocPipe --> SupaStore
    AutoSvc --> SupaDB
```

## 2. AI vs. Deterministic Responsibility Split

| Concern | Handled By | Why |
|---|---|---|
| Resume & JD entity extraction | Gemini AI (`@google/genai` + Zod validation) | Unstructured text parsing across EN & ID formats |
| Compatibility percentage (`0–100%`) | TypeScript (`src/lib/scoring/match-calculator.ts`) | Transparent, reproducible weighted math (`40/25/15/15/5`, configurable) |
| Anti-fabrication verification | Prompt rules + TypeScript (`src/lib/scoring/fabrication-guard.ts`) | Flags unverified skills, certifications, and invented numeric metrics |
| Status transitions & history | PostgreSQL RPC (`transition_application_status`) | Transactional audit integrity |
| Tenant isolation & file security | Supabase PostgreSQL RLS + Private Storage folder RLS | Defense-in-depth at database and storage layers |

## 3. Normalized PostgreSQL ERD (21 Tables)

```mermaid
erDiagram
    profiles ||--|| user_preferences : "has"
    profiles ||--o{ resumes : "owns"
    profiles ||--o{ job_descriptions : "saves"
    profiles ||--o{ job_applications : "tracks"
    profiles ||--o{ interview_sessions : "practices"
    profiles ||--o{ career_insights : "generates"
    profiles ||--o{ learning_roadmaps : "follows"
    profiles ||--o{ automation_rules : "configures"
    profiles ||--o{ notifications : "receives"
    profiles ||--o{ ai_usage_logs : "logs"

    resumes ||--o{ resume_versions : "versions"
    resume_versions ||--o{ resume_analyses : "audited_by"
    resume_versions ||--o{ resume_skills : "contains"
    resume_versions ||--o{ job_matches : "matched_in"
    resume_versions ||--o{ cover_letters : "used_in"
    resume_versions ||--o{ job_applications : "attached_to"

    job_descriptions ||--o{ job_matches : "compared_in"
    job_descriptions ||--o{ cover_letters : "targeted_by"
    job_descriptions ||--o{ job_applications : "linked_to"
    job_descriptions ||--o{ interview_sessions : "prepares_for"

    job_applications ||--o{ application_status_history : "transitions"
    interview_sessions ||--o{ interview_questions : "asks"
    interview_questions ||--o| interview_answers : "answered_by"
    interview_sessions ||--o| interview_reports : "evaluated_in"
    career_insights ||--o{ learning_roadmaps : "produces"
    automation_rules ||--o{ automation_executions : "runs"
```

## 4. Security & Privacy Controls

- **Magic-byte upload validation** (`%PDF`, `PK\x03\x04`) and strict 5 MB cap on resumes, 2 MB on avatars.
- **Private Storage buckets** (`resumes`, `avatars`) with folder prefix RLS (`{user_id}/...`) and 60-second signed download URLs.
- **Zero PII in AI logs**: `ai_usage_logs` stores token counts, latency, module name, and status only.
- **Rate limiting**: Per-user sliding hourly window (30 requests/hour) enforced in `src/lib/ai/client.ts`.
- **Self-service data export & deletion**: `/api/privacy/data` supports JSON export and permanent resume + storage object purge.
