# ApplyMate API Reference

All authenticated endpoints verify `supabase.auth.getUser()` server-side and rely on PostgreSQL Row-Level Security for per-user isolation.

## Auth & Profile

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/auth/callback` | Exchanges Supabase auth/recovery code for session cookie and redirects safely. |
| `GET` | `/api/profile` | Fetches user `profiles`, `user_preferences`, and short-lived signed avatar URL. |
| `PATCH` | `/api/profile` | Updates profile metadata, language (`en`/`id`), or default match weights (must sum to 100). |
| `POST` | `/api/profile/avatar` | Uploads avatar image (`image/jpeg|png|webp`, max 2 MB) to private `avatars` bucket. |

## Resumes & AI Resume Analyzer

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/resumes` | Lists user resumes with version metadata and latest analysis scores. |
| `POST` | `/api/resumes` | Multipart upload (`file`, `title?`, `language?`). Validates PDF/DOCX magic bytes & 5 MB cap, extracts text, stores privately, triggers `resume.uploaded` automation. |
| `GET` | `/api/resumes/[id]` | Returns resume details and all immutable versions. |
| `PATCH` | `/api/resumes/[id]` | Renames resume or marks it as primary. |
| `DELETE` | `/api/resumes/[id]` | Deletes resume, cascades DB rows, and removes all private Storage objects. |
| `GET` | `/api/resumes/[id]/download` | Returns a 60-second signed download URL. |
| `GET` | `/api/ai/analyze-resume` | Lists saved AI resume analysis reports. |
| `POST` | `/api/ai/analyze-resume` | Runs Gemini structured analysis (`{ resumeVersionId, language }`), updates `parsed_data` and `resume_skills`. |

## Job Intelligence & Deterministic Matching

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` | `/api/jobs` | Lists or saves job descriptions (emits `job_description.saved` automation). |
| `GET` / `POST` | `/api/ai/match-job` | Extracts JD/CV evidence via Gemini and computes deterministic compatibility score using user weights (`40/25/15/15/5` default). |

## AI Writing Tools & Document Exports

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ai/optimize-resume` | Generates grounded before/after suggestions with deterministic `fabricationCheck` flags. |
| `PUT` | `/api/ai/optimize-resume` | Saves accepted edits as a new `resume_versions` record without mutating the original. |
| `GET` / `POST` / `PATCH` | `/api/ai/cover-letter` | Lists drafts, generates or regenerates individual sections truthfully, and saves edited drafts. |
| `POST` | `/api/exports/document` | Generates downloadable `.pdf` (`pdf-lib`) or `.docx` (`docx`) binary buffer. |

## AI Interview Coach & Career Intelligence

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/ai/interview` | Lists interview history or returns full session Q&A + report when `?sessionId=` is passed. |
| `POST` | `/api/ai/interview` | Discriminated actions: `start`, `answer` (rubric evaluation + follow-up), and `finish` (generates 6-axis evaluation report & triggers `interview.completed` automation). |
| `GET` / `POST` / `PATCH` | `/api/ai/career-intelligence` | Synthesizes grounded skill gaps + learning roadmap from real user data; toggles milestone completion. |

## Job Applications, Smart Automations, Notifications & Privacy

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` | `/api/applications` | Lists applications + status history; creates new application with baseline history & automation triggers. |
| `PATCH` / `DELETE` | `/api/applications/[id]` | Updates application; calls transactional `transition_application_status` RPC on status changes and emits interview/rejection automations. |
| `GET` / `PATCH` / `POST` | `/api/automations` | Lists rules & execution logs, toggles rule status, or manually retries failed executions. |
| `GET` | `/api/cron/reminders` | Bearer-protected (`CRON_SECRET`) scheduled scan for interviews due within 24h. |
| `GET` / `PATCH` | `/api/notifications` | Lists notifications and marks unread items as read. |
| `GET` / `DELETE` | `/api/privacy/data` | Downloads complete JSON data export or permanently deletes all user resumes & Storage objects. |
