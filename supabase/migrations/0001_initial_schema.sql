-- ApplyMate Initial Normalized Schema (21 tables)
-- Migration 0001: Core tables, constraints, indexes, and updated_at triggers

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 1. profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  headline text NOT NULL DEFAULT '',
  target_role text NOT NULL DEFAULT '',
  experience_level text NOT NULL DEFAULT 'mid'
    CHECK (experience_level IN ('student', 'fresh_graduate', 'junior', 'mid', 'senior', 'lead', 'career_switcher')),
  location text NOT NULL DEFAULT '',
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. user_preferences (1:1 with profiles)
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  default_match_weights jsonb NOT NULL DEFAULT '{"technicalSkills": 40, "experience": 25, "education": 15, "projects": 15, "certifications": 5}'::jsonb,
  email_notifications boolean NOT NULL DEFAULT true,
  demo_mode_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. resumes
CREATE TABLE public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  current_version_id uuid,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_resumes_user_updated ON public.resumes(user_id, updated_at DESC);
CREATE TRIGGER trg_resumes_updated_at
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. job_descriptions (created before resume_versions so target_job_id FK resolves cleanly)
CREATE TABLE public.job_descriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL DEFAULT '',
  position_title text NOT NULL,
  location text NOT NULL DEFAULT '',
  job_url text NOT NULL DEFAULT '',
  raw_description text NOT NULL,
  extracted_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_job_descriptions_user_created ON public.job_descriptions(user_id, created_at DESC);
CREATE TRIGGER trg_job_descriptions_updated_at
  BEFORE UPDATE ON public.job_descriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. resume_versions (preserves immutable originals alongside optimized versions)
CREATE TABLE public.resume_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number > 0),
  source_type text NOT NULL DEFAULT 'upload' CHECK (source_type IN ('upload', 'optimized', 'manual')),
  file_path text,
  file_name text NOT NULL DEFAULT '',
  file_mime text NOT NULL DEFAULT '',
  file_size_bytes integer NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0 AND file_size_bytes <= 5242880),
  raw_text text NOT NULL DEFAULT '',
  parsed_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  parent_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  target_job_id uuid REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (resume_id, version_number)
);

CREATE INDEX idx_resume_versions_resume ON public.resume_versions(resume_id, version_number DESC);
CREATE INDEX idx_resume_versions_user ON public.resume_versions(user_id);

ALTER TABLE public.resumes
  ADD CONSTRAINT fk_resumes_current_version
  FOREIGN KEY (current_version_id) REFERENCES public.resume_versions(id) ON DELETE SET NULL;

-- 6. resume_analyses
CREATE TABLE public.resume_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid NOT NULL REFERENCES public.resume_versions(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  overall_score integer NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  clarity_score integer NOT NULL CHECK (clarity_score BETWEEN 0 AND 100),
  structure_score integer NOT NULL CHECK (structure_score BETWEEN 0 AND 100),
  keyword_score integer NOT NULL CHECK (keyword_score BETWEEN 0 AND 100),
  section_assessments jsonb NOT NULL DEFAULT '[]'::jsonb,
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  weaknesses jsonb NOT NULL DEFAULT '[]'::jsonb,
  weak_bullets jsonb NOT NULL DEFAULT '[]'::jsonb,
  missing_info jsonb NOT NULL DEFAULT '[]'::jsonb,
  recommendations jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_resume_analyses_user_created ON public.resume_analyses(user_id, created_at DESC);
CREATE INDEX idx_resume_analyses_version ON public.resume_analyses(resume_version_id);

-- 7. resume_skills
CREATE TABLE public.resume_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid NOT NULL REFERENCES public.resume_versions(id) ON DELETE CASCADE,
  name text NOT NULL,
  normalized_name text NOT NULL,
  category text NOT NULL DEFAULT 'technical' CHECK (category IN ('technical', 'soft', 'tool', 'language')),
  proficiency text NOT NULL DEFAULT 'unspecified',
  evidence_excerpt text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_resume_skills_user_norm ON public.resume_skills(user_id, normalized_name);
CREATE INDEX idx_resume_skills_version ON public.resume_skills(resume_version_id);

-- 8. job_matches
CREATE TABLE public.job_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid NOT NULL REFERENCES public.resume_versions(id) ON DELETE CASCADE,
  job_description_id uuid NOT NULL REFERENCES public.job_descriptions(id) ON DELETE CASCADE,
  weights_used jsonb NOT NULL,
  compatibility_score integer NOT NULL CHECK (compatibility_score BETWEEN 0 AND 100),
  category_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  matched_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  partial_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  missing_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  experience_alignment jsonb NOT NULL DEFAULT '{}'::jsonb,
  keyword_coverage_pct integer NOT NULL DEFAULT 0 CHECK (keyword_coverage_pct BETWEEN 0 AND 100),
  extracted_evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_interpretation jsonb NOT NULL DEFAULT '{}'::jsonb,
  recommendations jsonb NOT NULL DEFAULT '[]'::jsonb,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_job_matches_user_created ON public.job_matches(user_id, created_at DESC);
CREATE INDEX idx_job_matches_pair ON public.job_matches(resume_version_id, job_description_id);

-- 9. cover_letters
CREATE TABLE public.cover_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  job_description_id uuid REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  position_title text NOT NULL,
  template_key text NOT NULL DEFAULT 'modern' CHECK (template_key IN ('modern', 'classic', 'concise')),
  tone text NOT NULL DEFAULT 'professional' CHECK (tone IN ('professional', 'warm', 'concise', 'executive')),
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  additional_context text NOT NULL DEFAULT '',
  sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  full_text text NOT NULL DEFAULT '',
  is_draft boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_cover_letters_user_updated ON public.cover_letters(user_id, updated_at DESC);
CREATE TRIGGER trg_cover_letters_updated_at
  BEFORE UPDATE ON public.cover_letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. interview_sessions
CREATE TABLE public.interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  job_description_id uuid REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  job_position text NOT NULL,
  interview_type text NOT NULL CHECK (interview_type IN ('hr', 'technical', 'behavioral', 'situational', 'general')),
  difficulty text NOT NULL CHECK (difficulty IN ('entry', 'mid', 'senior', 'lead')),
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  target_question_count integer NOT NULL DEFAULT 5 CHECK (target_question_count BETWEEN 3 AND 12),
  current_question_index integer NOT NULL DEFAULT 0,
  introduction text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  completed_at timestamptz
);

CREATE INDEX idx_interview_sessions_user_started ON public.interview_sessions(user_id, started_at DESC);

-- 11. interview_questions
CREATE TABLE public.interview_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sequence_no integer NOT NULL CHECK (sequence_no > 0),
  question_text text NOT NULL,
  question_category text NOT NULL DEFAULT 'general',
  is_followup boolean NOT NULL DEFAULT false,
  asked_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (session_id, sequence_no)
);

CREATE INDEX idx_interview_questions_session ON public.interview_questions(session_id, sequence_no);

-- 12. interview_answers
CREATE TABLE public.interview_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL UNIQUE REFERENCES public.interview_questions(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answer_text text NOT NULL,
  scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  feedback text NOT NULL DEFAULT '',
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  improvements jsonb NOT NULL DEFAULT '[]'::jsonb,
  suggested_answer text NOT NULL DEFAULT '',
  answered_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_interview_answers_session ON public.interview_answers(session_id);

-- 13. interview_reports
CREATE TABLE public.interview_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  overall_score integer NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  criteria_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary text NOT NULL DEFAULT '',
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  weaknesses jsonb NOT NULL DEFAULT '[]'::jsonb,
  study_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_interview_reports_user_created ON public.interview_reports(user_id, created_at DESC);

-- 14. job_applications
CREATE TABLE public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_description_id uuid REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  resume_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  position_title text NOT NULL,
  location text NOT NULL DEFAULT '',
  job_url text NOT NULL DEFAULT '',
  job_description_text text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'wishlist'
    CHECK (status IN ('wishlist', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn')),
  position_order integer NOT NULL DEFAULT 0,
  applied_at date,
  salary_min integer CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max integer CHECK (salary_max IS NULL OR salary_max >= 0),
  salary_currency text NOT NULL DEFAULT 'IDR',
  next_interview_at timestamptz,
  follow_up_at timestamptz,
  notes text NOT NULL DEFAULT '',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_job_applications_user_status ON public.job_applications(user_id, status, position_order);
CREATE INDEX idx_job_applications_followup ON public.job_applications(user_id, follow_up_at);
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. application_status_history
CREATE TABLE public.application_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.job_applications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL
    CHECK (to_status IN ('wishlist', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn')),
  note text NOT NULL DEFAULT '',
  changed_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_app_status_history_app ON public.application_status_history(application_id, changed_at DESC);

-- 16. career_insights
CREATE TABLE public.career_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  target_career_path text NOT NULL,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  readiness_score integer NOT NULL CHECK (readiness_score BETWEEN 0 AND 100),
  readiness_summary text NOT NULL DEFAULT '',
  skill_gaps jsonb NOT NULL DEFAULT '[]'::jsonb,
  recommended_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  portfolio_projects jsonb NOT NULL DEFAULT '[]'::jsonb,
  progression_paths jsonb NOT NULL DEFAULT '[]'::jsonb,
  market_prep jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence_sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_career_insights_user_created ON public.career_insights(user_id, created_at DESC);

-- 17. learning_roadmaps
CREATE TABLE public.learning_roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  career_insight_id uuid REFERENCES public.career_insights(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_role text NOT NULL,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  progress_pct integer NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_learning_roadmaps_user_updated ON public.learning_roadmaps(user_id, updated_at DESC);
CREATE TRIGGER trg_learning_roadmaps_updated_at
  BEFORE UPDATE ON public.learning_roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 18. automation_rules
CREATE TABLE public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trigger_event text NOT NULL CHECK (trigger_event IN (
    'resume.uploaded',
    'job_description.saved',
    'application.created',
    'interview.scheduled',
    'interview.completed',
    'application.rejected'
  )),
  action_type text NOT NULL CHECK (action_type IN (
    'run_resume_analysis',
    'offer_job_match',
    'init_application_history',
    'create_interview_reminder',
    'offer_interview_report',
    'offer_rejection_review'
  )),
  is_enabled boolean NOT NULL DEFAULT true,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, trigger_event, action_type)
);

CREATE TRIGGER trg_automation_rules_updated_at
  BEFORE UPDATE ON public.automation_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 19. automation_executions
CREATE TABLE public.automation_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.automation_rules(id) ON DELETE SET NULL,
  trigger_event text NOT NULL,
  action_type text NOT NULL,
  entity_id uuid,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'succeeded', 'failed')),
  retry_count integer NOT NULL DEFAULT 0 CHECK (retry_count >= 0 AND retry_count <= 5),
  error_message text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_automation_executions_user_created ON public.automation_executions(user_id, created_at DESC);
CREATE INDEX idx_automation_executions_status ON public.automation_executions(status);

-- 20. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'reminder', 'automation')),
  title text NOT NULL,
  body text NOT NULL,
  action_url text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- 21. ai_usage_logs (PII-free telemetry & rate-limit accounting)
CREATE TABLE public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module text NOT NULL,
  model text NOT NULL,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  latency_ms integer NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('succeeded', 'failed', 'rate_limited')),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_ai_usage_logs_user_created ON public.ai_usage_logs(user_id, created_at DESC);
