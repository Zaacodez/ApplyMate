# ApplyMate — Portfolio Project Presentation

## Executive Summary

**ApplyMate** is a full-stack, bilingual (English & Bahasa Indonesia) AI career management platform built to guide job seekers from resume auditing to offer tracking with transparency and zero fabricated credentials.

---

## Problem Statement

Job seekers routinely juggle fragmented tools: static CV editors, opaque "ATS score" checkers that invent arbitrary numbers, AI writers that hallucinate skills candidates don't possess, and spreadsheets for tracking interviews.

## Engineering Solution

ApplyMate unifies the entire job search lifecycle into one calm, Light-SaaS workspace with four architectural pillars:

1. **Transparent Deterministic Scoring + Verifiable AI Evidence**
   - Gemini extracts structured entities and verbatim Resume ↔ JD quotes.
   - TypeScript deterministically computes compatibility percentages using user-configurable weights (`40% Tech / 25% Exp / 15% Edu / 15% Projects / 5% Certs`).
   - UI strictly separates **Extracted Evidence** from **AI Interpretation**.

2. **Zero-Fabrication Guardrails**
   - Resume Optimizer and Cover Letter Generator operate under strict grounding prompts AND a deterministic post-check (`src/lib/scoring/fabrication-guard.ts`) that flags any novel technology, certification, or invented numeric metric before acceptance.
   - Original uploaded resume versions are preserved immutably in `resume_versions`.

3. **Security-First Document Handling**
   - Magic-byte file validation (`%PDF`, `PK\x03\x04`) blocks spoofed uploads.
   - Private Supabase Storage buckets (`resumes`, `avatars`) enforced by folder-scoped RLS (`{user_id}/...`) and 60-second signed URLs.
   - Row-Level Security enabled on all **21 normalized PostgreSQL tables**.
   - PII-free AI telemetry (`ai_usage_logs`) with per-user sliding-window rate limiting.

4. **End-to-End Automation & Bilingual Craft**
   - 6 configurable workflow automations tracked with idempotency keys, retry counts, and execution history.
   - 100% EN/ID translation key parity verified automatically in CI tests, paired with locale-matched Gemini outputs.

---

## Architecture Highlights

- **10 Primary App Modules + Landing & Auth**: Dashboard, My Resumes, Resume Analyzer, Job Matcher, Resume Optimizer, Cover Letter Generator, AI Interview Coach (with 6-axis Recharts Radar report), Job Applications (Kanban `@dnd-kit` + List + Calendar + Analytics + transactional Status History), Career Intelligence (Skill Gap BarChart + interactive Learning Roadmap), and Settings.
- **Document Pipeline**: In-memory PDF (`unpdf`) & DOCX (`mammoth`) text extraction and ATS-clean PDF (`pdf-lib`) & DOCX (`docx`) generation — zero headless Chromium overhead.
- **Database Integrity**: Normalized 21-table PostgreSQL schema with composite indexes, cascading deletes, auth auto-provisioning trigger, and transactional `transition_application_status` RPC.

---

## Verification & Quality Gates

- TypeScript `strict: true` with `noUncheckedIndexedAccess: true`
- Vitest automated test suites covering deterministic scoring math, anti-fabrication detection, PDF/DOCX round-trip pipeline, Zod AI output contracts, 100% EN/ID key parity, and 21/21 table RLS enforcement
- Production `next build` verification & OWASP HTTP security headers
