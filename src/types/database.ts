export type AppLanguage = 'en' | 'id';

export type ExperienceLevel =
  | 'student'
  | 'fresh_graduate'
  | 'junior'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'career_switcher';

export type ApplicationStatus =
  | 'wishlist'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export type InterviewType = 'hr' | 'technical' | 'behavioral' | 'situational' | 'general';
export type InterviewDifficulty = 'entry' | 'mid' | 'senior' | 'lead';

export type AutomationTriggerEvent =
  | 'resume.uploaded'
  | 'job_description.saved'
  | 'application.created'
  | 'interview.scheduled'
  | 'interview.completed'
  | 'application.rejected';

export type AutomationActionType =
  | 'run_resume_analysis'
  | 'offer_job_match'
  | 'init_application_history'
  | 'create_interview_reminder'
  | 'offer_interview_report'
  | 'offer_rejection_review';

export interface MatchWeights {
  technicalSkills: number;
  experience: number;
  education: number;
  projects: number;
  certifications: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  technicalSkills: 40,
  experience: 25,
  education: 15,
  projects: 15,
  certifications: 5
};

export interface ParsedResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
  };
  summary: string;
  workExperience: Array<{
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    graduationYear: string;
  }>;
  technicalSkills: string[];
  softSkills: string[];
  certifications: Array<{
    name: string;
    issuer: string;
    year: string;
  }>;
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
  }>;
  languages: string[];
  totalYearsExperience: number;
}

export interface ProfileRow {
  id: string;
  full_name: string;
  headline: string;
  target_role: string;
  experience_level: ExperienceLevel;
  location: string;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesRow {
  user_id: string;
  language: AppLanguage;
  default_match_weights: MatchWeights;
  email_notifications: boolean;
  demo_mode_enabled: boolean;
  updated_at: string;
}

export interface ResumeRow {
  id: string;
  user_id: string;
  title: string;
  is_primary: boolean;
  current_version_id: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResumeVersionRow {
  id: string;
  resume_id: string;
  user_id: string;
  version_number: number;
  source_type: 'upload' | 'optimized' | 'manual';
  file_path: string | null;
  file_name: string;
  file_mime: string;
  file_size_bytes: number;
  raw_text: string;
  parsed_data: Partial<ParsedResumeData>;
  parent_version_id: string | null;
  target_job_id: string | null;
  created_at: string;
}

export interface ResumeAnalysisRow {
  id: string;
  user_id: string;
  resume_version_id: string;
  language: AppLanguage;
  overall_score: number;
  clarity_score: number;
  structure_score: number;
  keyword_score: number;
  section_assessments: Array<{
    section: string;
    score: number;
    status: 'strong' | 'needs_work' | 'missing';
    feedback: string;
  }>;
  strengths: string[];
  weaknesses: string[];
  weak_bullets: Array<{
    section: string;
    original: string;
    issue: string;
    direction: string;
  }>;
  missing_info: string[];
  recommendations: Array<{
    priority: 'high' | 'medium' | 'low';
    title: string;
    detail: string;
  }>;
  created_at: string;
}

export interface JobDescriptionRow {
  id: string;
  user_id: string;
  company_name: string;
  position_title: string;
  location: string;
  job_url: string;
  raw_description: string;
  extracted_data: {
    requiredQualifications?: string[];
    preferredQualifications?: string[];
    technicalSkills?: string[];
    softSkills?: string[];
    minYearsExperience?: number;
    educationRequirements?: string[];
    responsibilities?: string[];
    keywords?: string[];
    certifications?: string[];
  };
  language: AppLanguage;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobMatchRow {
  id: string;
  user_id: string;
  resume_version_id: string;
  job_description_id: string;
  weights_used: MatchWeights;
  compatibility_score: number;
  category_scores: {
    technicalSkills: number;
    experience: number;
    education: number;
    projects: number;
    certifications: number;
  };
  matched_skills: Array<{ skill: string; resumeEvidence: string; jdEvidence: string }>;
  partial_skills: Array<{ skill: string; resumeEvidence: string; jdEvidence: string; gap: string }>;
  missing_skills: Array<{ skill: string; jdEvidence: string; required: boolean }>;
  experience_alignment: {
    candidateYears: number;
    requiredYears: number;
    summary: string;
  };
  keyword_coverage_pct: number;
  extracted_evidence: Array<{
    category: string;
    jdRequirement: string;
    resumeProof: string;
    status: 'matched' | 'partial' | 'missing';
  }>;
  ai_interpretation: {
    summary: string;
    potentialWeaknesses: string[];
  };
  recommendations: string[];
  language: AppLanguage;
  created_at: string;
}

export interface CoverLetterRow {
  id: string;
  user_id: string;
  resume_version_id: string | null;
  job_description_id: string | null;
  company_name: string;
  position_title: string;
  template_key: 'modern' | 'classic' | 'concise';
  tone: 'professional' | 'warm' | 'concise' | 'executive';
  language: AppLanguage;
  additional_context: string;
  sections: Array<{
    key: 'opening' | 'body_1' | 'body_2' | 'closing';
    label: string;
    content: string;
    evidenceUsed: string[];
  }>;
  full_text: string;
  is_draft: boolean;
  created_at: string;
  updated_at: string;
}

export interface InterviewSessionRow {
  id: string;
  user_id: string;
  resume_version_id: string | null;
  job_description_id: string | null;
  job_position: string;
  interview_type: InterviewType;
  difficulty: InterviewDifficulty;
  language: AppLanguage;
  target_question_count: number;
  current_question_index: number;
  introduction: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  started_at: string;
  completed_at: string | null;
}

export interface InterviewQuestionRow {
  id: string;
  session_id: string;
  user_id: string;
  sequence_no: number;
  question_text: string;
  question_category: string;
  is_followup: boolean;
  asked_at: string;
}

export interface InterviewCriteriaScores {
  technicalAccuracy: number;
  relevance: number;
  communication: number;
  clarity: number;
  completeness: number;
  problemSolving: number;
}

export interface InterviewAnswerRow {
  id: string;
  question_id: string;
  session_id: string;
  user_id: string;
  answer_text: string;
  scores: InterviewCriteriaScores;
  feedback: string;
  strengths: string[];
  improvements: string[];
  suggested_answer: string;
  answered_at: string;
}

export interface InterviewReportRow {
  id: string;
  session_id: string;
  user_id: string;
  overall_score: number;
  criteria_scores: InterviewCriteriaScores;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  study_topics: string[];
  created_at: string;
}

export interface JobApplicationRow {
  id: string;
  user_id: string;
  job_description_id: string | null;
  resume_version_id: string | null;
  company_name: string;
  position_title: string;
  location: string;
  job_url: string;
  job_description_text: string;
  status: ApplicationStatus;
  position_order: number;
  applied_at: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  next_interview_at: string | null;
  follow_up_at: string | null;
  notes: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApplicationStatusHistoryRow {
  id: string;
  application_id: string;
  user_id: string;
  from_status: ApplicationStatus | null;
  to_status: ApplicationStatus;
  note: string;
  changed_at: string;
}

export interface CareerInsightRow {
  id: string;
  user_id: string;
  resume_version_id: string | null;
  target_career_path: string;
  language: AppLanguage;
  readiness_score: number;
  readiness_summary: string;
  skill_gaps: Array<{
    skill: string;
    currentLevel: number;
    targetLevel: number;
    evidenceNote: string;
  }>;
  recommended_skills: Array<{
    skill: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
  }>;
  portfolio_projects: Array<{
    title: string;
    description: string;
    targetGap: string;
    deliverables: string[];
  }>;
  progression_paths: Array<{
    role: string;
    timeframe: string;
    requirements: string[];
  }>;
  market_prep: string[];
  evidence_sources: string[];
  created_at: string;
}

export interface LearningRoadmapRow {
  id: string;
  user_id: string;
  career_insight_id: string | null;
  title: string;
  target_role: string;
  milestones: Array<{
    id: string;
    phase: string;
    title: string;
    description: string;
    resources: string[];
    completed: boolean;
  }>;
  progress_pct: number;
  created_at: string;
  updated_at: string;
}

export interface AutomationRuleRow {
  id: string;
  user_id: string;
  trigger_event: AutomationTriggerEvent;
  action_type: AutomationActionType;
  is_enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AutomationExecutionRow {
  id: string;
  user_id: string;
  rule_id: string | null;
  trigger_event: AutomationTriggerEvent;
  action_type: AutomationActionType;
  entity_id: string | null;
  idempotency_key: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed';
  retry_count: number;
  error_message: string | null;
  payload: Record<string, unknown>;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: 'info' | 'success' | 'warning' | 'reminder' | 'automation';
  title: string;
  body: string;
  action_url: string;
  is_read: boolean;
  created_at: string;
}
