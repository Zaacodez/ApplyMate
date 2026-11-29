# ApplyMate Testing Documentation

## Running Tests

```bash
# TypeScript strict mode check
npm run typecheck

# Automated unit, integration, i18n parity, and RLS coverage tests
npm test

# Watch mode during development
npm run test:watch

# Lint check
npm run lint

# Production build check
npm run build
```

## Automated Test Coverage

| Suite | File | What It Verifies |
|---|---|---|
| Deterministic Job Matcher | `tests/unit/match-calculator.test.ts` | Default 40/25/15/15/5 weight validation, rejection when sum ≠ 100%, partial skill credit (0.5), zero-certification non-penalty, exact weighted score math. |
| Anti-Fabrication Guard | `tests/unit/fabrication-guard.test.ts` | Truthful phrasing upgrades pass cleanly; unverified technologies/certifications and invented numeric metrics (`45%`, `$2M`) are deterministically flagged. |
| Document Pipeline | `tests/unit/document-pipeline.test.ts` | Spoofed magic-byte rejection, 5 MB file limit enforcement, real PDF (`pdf-lib`) & DOCX (`docx`) generation, and round-trip text extraction (`unpdf`, `mammoth`). |
| AI Output Schemas | `tests/unit/ai-schemas.test.ts` | Strict Zod validation rejecting out-of-range scores and malformed JSON; ensures Job Matcher schema omits AI-invented compatibility scores. |
| i18n, RLS & Automation | `tests/integration/automation-and-i18n.test.ts` | 100% translation key parity between `messages/en.json` and `messages/id.json`; confirms all 21 PostgreSQL tables enable RLS in `0002_rls_policies.sql`; validates automation idempotency key generation and disabled-rule skipping. |

## Manual Verification Checklist (Connected Supabase + Gemini)

1. Register a new account with email/password → verify `profiles`, `user_preferences`, and 6 `automation_rules` auto-provisioned.
2. Upload a real PDF and DOCX resume → confirm Storage object exists under `{user_id}/`, text extracts accurately, and auto-analysis runs.
3. Verify cross-tenant RLS by logging in with User B and confirming User A's resumes, matches, applications, and Storage URLs are inaccessible.
4. Switch language EN ↔ ID in Settings and top bar → verify navigation, forms, and newly generated AI outputs match active language.
5. Run Job Matcher with custom weights, optimize bullets in Optimizer (accept 1, reject 1, save v2), generate & export PDF/DOCX Cover Letter, complete a 3-question Interview Coach session to view the 6-axis Radar Report, drag a Kanban card across columns, and inspect `automation_executions` in Settings.
