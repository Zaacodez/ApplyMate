import {
  DEFAULT_MATCH_WEIGHTS,
  type ApplicationStatusHistoryRow,
  type AutomationExecutionRow,
  type AutomationRuleRow,
  type CareerInsightRow,
  type CoverLetterRow,
  type InterviewAnswerRow,
  type InterviewQuestionRow,
  type InterviewReportRow,
  type InterviewSessionRow,
  type JobApplicationRow,
  type LearningRoadmapRow,
  type NotificationRow,
  type ProfileRow,
  type ResumeAnalysisRow
} from '@/types/database';
import type { ResumeListItem } from '@/features/resumes/resumes-workspace';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';
import type { JobMatchWithMeta } from '@/features/matcher/matcher-workspace';
import type { SessionSummary } from '@/features/interview/interview-workspace';

const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
const VER_V2_ID = '00000000-0000-4000-8000-000000000102';
const VER_V1_ID = '00000000-0000-4000-8000-000000000101';
const VER_ID_DOCX = '00000000-0000-4000-8000-000000000103';
const JOB_GOTO_ID = '00000000-0000-4000-8000-000000000201';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_PROFILE: ProfileRow = {
  id: DEMO_USER_ID,
  full_name: 'Nadia Kusuma',
  headline: 'Frontend Engineer · TypeScript, React & Next.js',
  target_role: 'Senior Frontend Engineer',
  experience_level: 'mid',
  location: 'Jakarta, Indonesia',
  avatar_path: null,
  created_at: '2026-10-01T08:00:00Z',
  updated_at: '2026-11-22T10:00:00Z'
};

export const DEMO_NOTIFICATIONS: NotificationRow[] = [
  {
    id: 'n-1',
    user_id: DEMO_USER_ID,
    type: 'automation',
    title: 'Resume analysis completed',
    body: 'Nadia_Kusuma_FE_v2.pdf scored 84/100 (+11 over v1). Review 3 weak bullets.',
    action_url: '/en/analyzer',
    is_read: false,
    created_at: '2026-11-22T16:04:00Z'
  },
  {
    id: 'n-2',
    user_id: DEMO_USER_ID,
    type: 'reminder',
    title: 'Interview scheduled — reminder created',
    body: 'GoTo Financial · Technical System Design round upcoming.',
    action_url: '/en/interview',
    is_read: false,
    created_at: '2026-11-21T09:15:00Z'
  },
  {
    id: 'n-3',
    user_id: DEMO_USER_ID,
    type: 'automation',
    title: 'Job description saved — ready to match',
    body: 'Compare Senior Frontend Engineer (GoTo Financial) against your primary resume.',
    action_url: '/en/matcher',
    is_read: true,
    created_at: '2026-11-20T14:20:00Z'
  }
];

export const DEMO_VERSION_OPTIONS: VersionOption[] = [
  { id: VER_V2_ID, label: 'Nadia Kusuma — Senior Frontend Engineer (v2 · optimized)' },
  { id: VER_V1_ID, label: 'Nadia Kusuma — Base Full-Stack CV (v1 · upload)' },
  { id: VER_ID_DOCX, label: 'CV Nadia Kusuma — Bahasa Indonesia (v1 · upload)' }
];

export const DEMO_JOB_OPTIONS = [
  { id: JOB_GOTO_ID, label: 'GoTo Financial — Senior Frontend Engineer' },
  { id: '00000000-0000-4000-8000-000000000202', label: 'Xendit — Product Engineer (Web)' }
];

export const DEMO_RESUMES: ResumeListItem[] = [
  {
    id: 'res-1',
    title: 'Nadia Kusuma — Senior Frontend Engineer',
    is_primary: true,
    current_version_id: VER_V2_ID,
    updated_at: '2026-11-22T16:00:00Z',
    latestScore: 84,
    versions: [
      {
        id: VER_V2_ID,
        version_number: 2,
        source_type: 'optimized',
        file_name: 'Nadia_Kusuma_FE_v2.pdf',
        file_size_bytes: 319488,
        created_at: '2026-11-22T16:00:00Z'
      },
      {
        id: VER_V1_ID,
        version_number: 1,
        source_type: 'upload',
        file_name: 'Nadia_Kusuma_FE_v1.pdf',
        file_size_bytes: 305152,
        created_at: '2026-11-10T11:30:00Z'
      }
    ]
  },
  {
    id: 'res-2',
    title: 'Nadia Kusuma — Base Full-Stack CV',
    is_primary: false,
    current_version_id: VER_V1_ID,
    updated_at: '2026-11-10T11:30:00Z',
    latestScore: 73,
    versions: [
      {
        id: VER_V1_ID,
        version_number: 1,
        source_type: 'upload',
        file_name: 'Nadia_Kusuma_Base_v1.pdf',
        file_size_bytes: 305152,
        created_at: '2026-11-10T11:30:00Z'
      }
    ]
  },
  {
    id: 'res-3',
    title: 'CV Nadia Kusuma — Bahasa Indonesia',
    is_primary: false,
    current_version_id: VER_ID_DOCX,
    updated_at: '2026-11-04T09:15:00Z',
    latestScore: 79,
    versions: [
      {
        id: VER_ID_DOCX,
        version_number: 1,
        source_type: 'upload',
        file_name: 'CV_Nadia_Kusuma_ID.docx',
        file_size_bytes: 188416,
        created_at: '2026-11-04T09:15:00Z'
      }
    ]
  }
];

export const DEMO_ANALYSES: ResumeAnalysisRow[] = [
  {
    id: 'ana-1',
    user_id: DEMO_USER_ID,
    resume_version_id: VER_V2_ID,
    language: 'en',
    overall_score: 84,
    clarity_score: 88,
    structure_score: 91,
    keyword_score: 74,
    section_assessments: [
      { section: 'Work Experience', score: 86, status: 'strong', feedback: 'Strong checkout performance metrics and clear chronological ownership.' },
      { section: 'Technical Skills', score: 85, status: 'strong', feedback: 'Well-grouped TypeScript, React, Next.js, PostgreSQL, and Playwright stack.' },
      { section: 'Projects & Impact', score: 72, status: 'needs_work', feedback: 'Add architectural scale and test coverage context on KasirLite POS.' },
      { section: 'Professional Summary', score: 78, status: 'needs_work', feedback: 'Lead with fintech checkout domain and Core Web Vitals outcomes.' }
    ],
    strengths: [
      'Clean reverse-chronological layout with consistent date alignment across all roles.',
      'Quantified checkout optimization at PayFlow ID (LCP improved from 3.4s to 1.6s across 180k MAU).',
      'Clear separation of core frontend stack, backend integrations, and Playwright E2E tooling.'
    ],
    weaknesses: [
      'Three experience and project bullets describe duties without concrete engineering scope or outcomes.',
      'Observability and CI/CD reliability keywords appear sparse relative to senior frontend target postings.'
    ],
    weak_bullets: [
      {
        section: 'Experience · PayFlow ID',
        original: 'Responsible for maintaining internal merchant dashboard components.',
        issue: 'Passive verb ("Responsible for") obscures ownership and component architecture scale.',
        direction: 'Use an active verb and state how many screens or form primitives were standardized.'
      },
      {
        section: 'Experience · PayFlow ID',
        original: 'Worked with backend team to integrate REST APIs for onboarding.',
        issue: 'Generic collaboration phrasing without highlighting schema validation or error resilience.',
        direction: 'Clarify Zod contract validation, retry handling, or onboarding completion improvements.'
      },
      {
        section: 'Projects · KasirLite POS',
        original: 'Built a web app using React and PostgreSQL for small shops.',
        issue: 'Understates engineering complexity such as RBAC cashier roles and printable receipt flows.',
        direction: 'Describe architecture decisions without fabricating adoption metrics.'
      }
    ],
    missing_info: ['GitHub / portfolio repository link in contact header'],
    recommendations: [
      {
        priority: 'high',
        title: 'Strengthen 3 Passive Experience Bullets',
        detail: 'Replace "Responsible for" and "Worked with" with verified architectural actions in Resume Optimizer.'
      },
      {
        priority: 'medium',
        title: 'Add Portfolio & GitHub URLs',
        detail: 'Include direct links to public engineering work in your header contact section.'
      },
      {
        priority: 'medium',
        title: 'Highlight Web Performance & Testing Rigor',
        detail: 'Surface Lighthouse budgets, Playwright suites, and error monitoring tools you already use.'
      },
      {
        priority: 'low',
        title: 'Trim Older University Coursework',
        detail: 'Reclaim 3 lines to expand high-signal fintech engineering accomplishments.'
      }
    ],
    created_at: '2026-11-22T16:04:00Z'
  }
];

export const DEMO_MATCHES: JobMatchWithMeta[] = [
  {
    id: 'match-1',
    user_id: DEMO_USER_ID,
    resume_version_id: VER_V2_ID,
    job_description_id: JOB_GOTO_ID,
    weights_used: DEFAULT_MATCH_WEIGHTS,
    compatibility_score: 82,
    category_scores: {
      technicalSkills: 86,
      experience: 80,
      education: 100,
      projects: 75,
      certifications: 100
    },
    matched_skills: [
      { skill: 'TypeScript', resumeEvidence: '4 yrs production TS at PayFlow ID', jdEvidence: 'Strong TypeScript proficiency required' },
      { skill: 'React 18 / 19', resumeEvidence: 'Merchant checkout & dashboard UI', jdEvidence: 'Modern React architecture' },
      { skill: 'Next.js App Router', resumeEvidence: 'Led RSC migration cutting LCP to 1.6s', jdEvidence: 'Next.js SSR & Server Components' },
      { skill: 'Tailwind CSS', resumeEvidence: 'Design token system across 12 screens', jdEvidence: 'Component library styling' },
      { skill: 'REST APIs & Zod', resumeEvidence: 'Typed onboarding API contracts', jdEvidence: 'Type-safe API integration' },
      { skill: 'Playwright E2E', resumeEvidence: 'Checkout regression CI suite', jdEvidence: 'Automated frontend testing' },
      { skill: 'Core Web Vitals', resumeEvidence: 'LCP 3.4s -> 1.6s verified via web-vitals', jdEvidence: 'Performance optimization at scale' }
    ],
    partial_skills: [
      { skill: 'GraphQL', resumeEvidence: 'Used in side project', jdEvidence: 'GraphQL or REST BFF experience', gap: 'Production caching experience not shown' },
      { skill: 'Design Systems', resumeEvidence: 'Built 12 shared primitives', jdEvidence: 'Multi-team design system governance', gap: 'Cross-squad RFC process not detailed' }
    ],
    missing_skills: [
      { skill: 'OpenTelemetry RUM', jdEvidence: 'Browser observability via OpenTelemetry / Datadog RUM', required: false },
      { skill: 'Kubernetes Ingress', jdEvidence: 'Familiarity with containerized frontend routing', required: false }
    ],
    experience_alignment: {
      candidateYears: 4,
      requiredYears: 5,
      summary: '4 years of direct fintech web experience closely aligns with the 5-year senior target; checkout scale bridges most of the tenure gap.'
    },
    keyword_coverage_pct: 78,
    extracted_evidence: [
      {
        category: 'Technical Stack',
        jdRequirement: 'Production expertise with TypeScript, React, and Next.js in high-traffic web apps.',
        resumeProof: 'Built Next.js + TypeScript merchant checkout serving 180k MAU at PayFlow ID (2022–Present).',
        status: 'matched'
      },
      {
        category: 'Performance',
        jdRequirement: 'Proven track record improving Core Web Vitals on mobile networks.',
        resumeProof: 'Reduced Largest Contentful Paint from 3.4s to 1.6s via RSC streaming and bundle splitting.',
        status: 'matched'
      },
      {
        category: 'Observability',
        jdRequirement: 'Preferred experience with OpenTelemetry browser tracing or Datadog RUM.',
        resumeProof: 'No explicit OpenTelemetry or Datadog RUM mention found in Nadia_Kusuma_FE_v2.pdf.',
        status: 'missing'
      }
    ],
    ai_interpretation: {
      summary: 'Strong fintech frontend alignment with verified Core Web Vitals and Next.js production depth. Missing items are preferred infrastructure/observability signals rather than hard blockers.',
      potentialWeaknesses: [
        '4 years total tenure vs 5+ years listed — emphasize architectural ownership and mentoring scope.',
        'Browser telemetry tooling is absent; prepare to explain your real-user web-vitals instrumentation.'
      ]
    },
    recommendations: [
      'Move your PayFlow ID LCP improvement (3.4s -> 1.6s) into the opening professional summary.',
      'Do not add OpenTelemetry to your CV unless practiced; discuss Sentry/web-vitals monitoring in interviews.',
      'Reference your reusable Radix + Tailwind primitives to reinforce design system readiness.'
    ],
    language: 'en',
    created_at: '2026-11-22T17:10:00Z',
    job_descriptions: {
      company_name: 'GoTo Financial',
      position_title: 'Senior Frontend Engineer (Web)'
    }
  }
];

export const DEMO_OPTIMIZER_SOURCE = `Nadia Kusuma — Frontend Engineer
Frontend developer with 4 years of experience working with React, TypeScript, and web apps. Looking for a senior role where I can build good products.

PayFlow ID — Frontend Engineer (2022–Present)
- Built Next.js and TypeScript checkout serving 180k MAU; cut LCP from 3.4s to 1.6s.
- Responsible for maintaining internal merchant dashboard components.

Projects — KasirLite POS
- Built a web app using React and PostgreSQL for small shops.`;

export const DEMO_OPTIMIZER_SUGGESTIONS = [
  {
    id: 's1',
    section: 'Professional Summary',
    category: 'summary',
    before:
      'Frontend developer with 4 years of experience working with React, TypeScript, and web apps. Looking for a senior role where I can build good products.',
    after:
      'Frontend Engineer with 4 years of production experience building high-traffic TypeScript, React, and Next.js fintech applications. Led checkout performance improvements (LCP 3.4s → 1.6s) serving 180k monthly active merchants.',
    reason: 'Replaces vague phrasing with verified metrics already present in your PayFlow ID role.',
    actionVerbsUsed: ['Led', 'Building'],
    fabricationCheck: { hasPotentialFabrication: false, flaggedTokens: [], flaggedMetrics: [] }
  },
  {
    id: 's2',
    section: 'Work Experience · PayFlow ID',
    category: 'experience',
    before: 'Responsible for maintaining internal merchant dashboard components.',
    after:
      'Architected and maintained reusable React + Tailwind merchant dashboard primitives, standardizing accessible form validation and table states across internal operations screens.',
    reason: 'Replaces passive "Responsible for" with concrete component ownership without inventing numbers.',
    actionVerbsUsed: ['Architected', 'Standardizing'],
    fabricationCheck: { hasPotentialFabrication: false, flaggedTokens: [], flaggedMetrics: [] }
  },
  {
    id: 's3',
    section: 'Projects · KasirLite POS',
    category: 'project',
    before: 'Built a web app using React and PostgreSQL for small shops.',
    after:
      'Developed KasirLite POS with React, TypeScript, and PostgreSQL featuring role-based cashier permissions and printable receipt workflows [add verified active shop count if applicable].',
    reason: 'Highlights real stack keywords and inserts an explicit user placeholder instead of inventing metrics.',
    actionVerbsUsed: ['Developed'],
    fabricationCheck: { hasPotentialFabrication: false, flaggedTokens: [], flaggedMetrics: [] }
  }
];

export const DEMO_COVER_LETTERS: CoverLetterRow[] = [
  {
    id: 'cl-1',
    user_id: DEMO_USER_ID,
    resume_version_id: VER_V2_ID,
    job_description_id: JOB_GOTO_ID,
    company_name: 'GoTo Financial',
    position_title: 'Senior Frontend Engineer (Web)',
    template_key: 'modern',
    tone: 'professional',
    language: 'en',
    additional_context: 'Highlight fintech checkout performance and design system reliability.',
    sections: [
      {
        key: 'opening',
        label: 'Opening',
        content:
          'I am writing to apply for the Senior Frontend Engineer (Web) role at GoTo Financial. Over the past four years at PayFlow ID, I have architected and scaled TypeScript, React, and Next.js merchant web experiences serving more than 180,000 monthly active users.',
        evidenceUsed: ['PayFlow ID (4 yrs)', 'TypeScript + Next.js', '180k MAU']
      },
      {
        key: 'body_1',
        label: 'Relevant Experience',
        content:
          'During our checkout migration to Next.js App Router, I diagnosed sequential network waterfalls and reduced Largest Contentful Paint from 3.4s to 1.6s on mobile connections. To protect release quality, I established Playwright end-to-end test suites verifying critical payment state transitions before deployment.',
        evidenceUsed: ['LCP 3.4s → 1.6s', 'Next.js App Router', 'Playwright E2E']
      },
      {
        key: 'body_2',
        label: 'Value & Alignment',
        content:
          'Beyond checkout performance, I partnered with product designers to build reusable accessible form and table primitives with Tailwind CSS, reducing UI inconsistency across internal merchant workflows. I would be excited to bring this disciplined frontend craft to GoTo Financial’s merchant platform.',
        evidenceUsed: ['Accessible UI primitives', 'Tailwind CSS']
      },
      {
        key: 'closing',
        label: 'Closing',
        content:
          'Thank you for considering my application. I would welcome the opportunity to discuss how my frontend architecture experience can contribute to GoTo Financial’s engineering team.',
        evidenceUsed: []
      }
    ],
    full_text: '',
    is_draft: true,
    created_at: '2026-11-22T18:00:00Z',
    updated_at: '2026-11-22T18:15:00Z'
  }
];

export const DEMO_INTERVIEW_SESSION: InterviewSessionRow = {
  id: 'int-1',
  user_id: DEMO_USER_ID,
  resume_version_id: VER_V2_ID,
  job_description_id: JOB_GOTO_ID,
  job_position: 'Senior Frontend Engineer',
  interview_type: 'technical',
  difficulty: 'senior',
  language: 'en',
  target_question_count: 5,
  current_question_index: 5,
  introduction:
    'Welcome Nadia. Today we will focus on frontend performance architecture, React Server Components, and checkout reliability for a Senior Frontend Engineer role.',
  status: 'completed',
  started_at: '2026-11-21T14:00:00Z',
  completed_at: '2026-11-21T14:28:00Z'
};

export const DEMO_INTERVIEW_SESSIONS: SessionSummary[] = [
  { ...DEMO_INTERVIEW_SESSION, interview_reports: { overall_score: 82 } },
  {
    ...DEMO_INTERVIEW_SESSION,
    id: 'int-2',
    job_position: 'Product Engineer (Web)',
    interview_type: 'behavioral',
    difficulty: 'mid',
    started_at: '2026-11-18T10:00:00Z',
    interview_reports: { overall_score: 85 }
  }
];

export const DEMO_INTERVIEW_QUESTIONS: InterviewQuestionRow[] = [
  {
    id: 'iq-1',
    session_id: 'int-1',
    user_id: DEMO_USER_ID,
    sequence_no: 1,
    question_text:
      'You reduced checkout LCP from 3.4s to 1.6s at PayFlow ID. Walk through how you diagnosed the root bottleneck and verified the improvement in production.',
    question_category: 'Web Performance',
    is_followup: false,
    asked_at: '2026-11-21T14:01:00Z'
  },
  {
    id: 'iq-2',
    session_id: 'int-1',
    user_id: DEMO_USER_ID,
    sequence_no: 2,
    question_text:
      'When moving checkout initialization to Next.js Server Components, how did you avoid stale cached promo pricing during flash traffic?',
    question_category: 'Architecture & Caching',
    is_followup: true,
    asked_at: '2026-11-21T14:06:00Z'
  }
];

export const DEMO_INTERVIEW_ANSWERS: InterviewAnswerRow[] = [
  {
    id: 'ia-1',
    question_id: 'iq-1',
    session_id: 'int-1',
    user_id: DEMO_USER_ID,
    answer_text:
      'I profiled on throttled 4G using Chrome Performance traces and found three sequential client fetches plus a 420KB date/chart bundle blocking hydration. I moved config loading to Server Components, split secondary bank modals dynamically, and tracked p75 LCP via web-vitals.',
    scores: {
      technicalAccuracy: 86,
      relevance: 90,
      communication: 80,
      clarity: 84,
      completeness: 78,
      problemSolving: 82
    },
    feedback: 'Clear diagnostic sequence grounded in real browser telemetry and p75 verification.',
    strengths: ['Diagnosed network waterfall before optimizing', 'Verified p75 production metric'],
    improvements: ['Mention automated CI Lighthouse budgets to prevent future regressions'],
    suggested_answer:
      'Add a closing sentence explaining how you enforced bundle-size and LCP thresholds in CI so regressions could not silently ship later.',
    answered_at: '2026-11-21T14:05:00Z'
  },
  {
    id: 'ia-2',
    question_id: 'iq-2',
    session_id: 'int-1',
    user_id: DEMO_USER_ID,
    answer_text:
      'We kept pricing calculations uncached with force-dynamic on checkout routes, validated promo tokens server-side with idempotency keys, and showed optimistic UI validation while treating server-calculated totals as the single source of truth.',
    scores: {
      technicalAccuracy: 84,
      relevance: 88,
      communication: 78,
      clarity: 82,
      completeness: 76,
      problemSolving: 80
    },
    feedback: 'Strong security-first separation between optimistic UX and authoritative server totals.',
    strengths: ['Explicit idempotency key discipline', 'Avoided caching volatile checkout totals'],
    improvements: ['Discuss graceful fallback behavior if the promo service times out'],
    suggested_answer:
      'Also describe your circuit-breaker timeout strategy so checkout remains completable if an optional promo microservice degrades.',
    answered_at: '2026-11-21T14:11:00Z'
  }
];

export const DEMO_INTERVIEW_REPORT: InterviewReportRow = {
  id: 'ir-1',
  session_id: 'int-1',
  user_id: DEMO_USER_ID,
  overall_score: 82,
  criteria_scores: {
    technicalAccuracy: 85,
    relevance: 89,
    communication: 79,
    clarity: 83,
    completeness: 77,
    problemSolving: 81
  },
  summary:
    'Strong senior-level reasoning on Core Web Vitals, Next.js Server Components, and transactional checkout integrity. Strengthening failure-mode and observability trade-offs will push performance into the 90+ tier.',
  strengths: [
    'Root-cause-first debugging backed by Chrome traces and p75 field metrics.',
    'Clear distinction between optimistic UI and authoritative server validation.'
  ],
  weaknesses: [
    'Could cover degraded-service fallbacks and canary rollback plans more proactively.',
    'Keep architectural trade-offs summarized upfront before diving into details.'
  ],
  study_topics: [
    'Next.js Cache Tag Invalidation Patterns',
    'OpenTelemetry Browser RUM Instrumentation',
    'Idempotent Checkout & Circuit Breakers',
    'Concise System Design Trade-off Framing'
  ],
  created_at: '2026-11-21T14:29:00Z'
};

export const DEMO_APPLICATIONS: JobApplicationRow[] = [
  {
    id: 'app-1',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V2_ID,
    company_name: 'Wise',
    position_title: 'Senior Frontend Engineer',
    location: 'Singapore / Remote',
    job_url: 'https://wise.jobs',
    job_description_text: '',
    status: 'wishlist',
    position_order: 0,
    applied_at: null,
    salary_min: 4800,
    salary_max: 6000,
    salary_currency: 'USD',
    next_interview_at: null,
    follow_up_at: futureIso(4),
    notes: 'Strong design-system fit; tailor checkout latency story before applying.',
    is_demo: true,
    created_at: '2026-11-20T09:00:00Z',
    updated_at: '2026-11-20T09:00:00Z'
  },
  {
    id: 'app-2',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V2_ID,
    company_name: 'Xendit',
    position_title: 'Product Engineer (Web)',
    location: 'Jakarta (Hybrid)',
    job_url: 'https://xendit.co/careers',
    job_description_text: '',
    status: 'applied',
    position_order: 0,
    applied_at: '2026-11-18',
    salary_min: 24000000,
    salary_max: 30000000,
    salary_currency: 'IDR',
    next_interview_at: null,
    follow_up_at: futureIso(2),
    notes: 'Submitted v2 resume and grounded fintech cover letter.',
    is_demo: true,
    created_at: '2026-11-18T14:00:00Z',
    updated_at: '2026-11-18T14:00:00Z'
  },
  {
    id: 'app-3',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V1_ID,
    company_name: 'Traveloka',
    position_title: 'Software Engineer II — Web',
    location: 'BSD / Hybrid',
    job_url: 'https://traveloka.com/careers',
    job_description_text: '',
    status: 'assessment',
    position_order: 0,
    applied_at: '2026-11-12',
    salary_min: 22000000,
    salary_max: 28000000,
    salary_currency: 'IDR',
    next_interview_at: null,
    follow_up_at: futureIso(1),
    notes: 'Frontend performance & TypeScript state architecture take-home assignment.',
    is_demo: true,
    created_at: '2026-11-12T10:00:00Z',
    updated_at: '2026-11-19T10:00:00Z'
  },
  {
    id: 'app-4',
    user_id: DEMO_USER_ID,
    job_description_id: JOB_GOTO_ID,
    resume_version_id: VER_V2_ID,
    company_name: 'GoTo Financial',
    position_title: 'Senior Frontend Engineer',
    location: 'Jakarta (Hybrid)',
    job_url: 'https://gotocompany.com/careers',
    job_description_text: '',
    status: 'interview',
    position_order: 0,
    applied_at: '2026-11-06',
    salary_min: 28000000,
    salary_max: 36000000,
    salary_currency: 'IDR',
    next_interview_at: futureIso(1),
    follow_up_at: null,
    notes: 'Passed HR screen & coding round (92%); Technical System Design round next.',
    is_demo: true,
    created_at: '2026-11-06T11:00:00Z',
    updated_at: '2026-11-20T16:30:00Z'
  },
  {
    id: 'app-5',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V2_ID,
    company_name: 'Mekari',
    position_title: 'Lead Frontend Developer',
    location: 'Jakarta (Remote)',
    job_url: 'https://mekari.com/careers',
    job_description_text: '',
    status: 'interview',
    position_order: 1,
    applied_at: '2026-11-08',
    salary_min: 26000000,
    salary_max: 33000000,
    salary_currency: 'IDR',
    next_interview_at: futureIso(3),
    follow_up_at: null,
    notes: 'Hiring manager interview focused on Next.js App Router & design tokens.',
    is_demo: true,
    created_at: '2026-11-08T08:30:00Z',
    updated_at: '2026-11-17T11:20:00Z'
  },
  {
    id: 'app-6',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V1_ID,
    company_name: 'Kargo Tech',
    position_title: 'Frontend Engineer',
    location: 'Jakarta (Hybrid)',
    job_url: 'https://kargo.tech',
    job_description_text: '',
    status: 'offer',
    position_order: 0,
    applied_at: '2026-10-28',
    salary_min: 25000000,
    salary_max: 27000000,
    salary_currency: 'IDR',
    next_interview_at: null,
    follow_up_at: futureIso(5),
    notes: 'Formal offer received; reviewing engineering scope alongside GoTo Financial.',
    is_demo: true,
    created_at: '2026-10-28T09:00:00Z',
    updated_at: '2026-11-21T17:05:00Z'
  },
  {
    id: 'app-7',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V1_ID,
    company_name: 'Stripe',
    position_title: 'Frontend Engineer, Checkout',
    location: 'Singapore',
    job_url: 'https://stripe.com/jobs',
    job_description_text: '',
    status: 'rejected',
    position_order: 0,
    applied_at: '2026-10-21',
    salary_min: 5500,
    salary_max: 6800,
    salary_currency: 'USD',
    next_interview_at: null,
    follow_up_at: null,
    notes: 'Feedback highlighted deeper browser RUM observability examples for global scale.',
    is_demo: true,
    created_at: '2026-10-21T10:00:00Z',
    updated_at: '2026-11-14T08:45:00Z'
  },
  {
    id: 'app-8',
    user_id: DEMO_USER_ID,
    job_description_id: null,
    resume_version_id: VER_V1_ID,
    company_name: 'Nusantara Retail',
    position_title: 'Web Developer',
    location: 'Jakarta (Onsite)',
    job_url: '',
    job_description_text: '',
    status: 'withdrawn',
    position_order: 0,
    applied_at: '2026-10-15',
    salary_min: 15000000,
    salary_max: 18000000,
    salary_currency: 'IDR',
    next_interview_at: null,
    follow_up_at: null,
    notes: 'Withdrew politely due to legacy stack mismatch.',
    is_demo: true,
    created_at: '2026-10-15T12:00:00Z',
    updated_at: '2026-10-30T15:00:00Z'
  }
];

export const DEMO_STATUS_HISTORY: ApplicationStatusHistoryRow[] = [
  {
    id: 'h-1',
    application_id: 'app-4',
    user_id: DEMO_USER_ID,
    from_status: 'assessment',
    to_status: 'interview',
    note: 'Scheduled Technical System Design round with Staff FE',
    changed_at: '2026-11-20T16:30:00Z'
  },
  {
    id: 'h-2',
    application_id: 'app-4',
    user_id: DEMO_USER_ID,
    from_status: 'applied',
    to_status: 'assessment',
    note: 'Completed online coding challenge (92%)',
    changed_at: '2026-11-11T09:15:00Z'
  }
];

export const DEMO_CAREER_INSIGHT: CareerInsightRow = {
  id: 'ci-1',
  user_id: DEMO_USER_ID,
  resume_version_id: VER_V2_ID,
  target_career_path: 'Senior / Staff Frontend Engineer',
  language: 'en',
  readiness_score: 76,
  readiness_summary:
    'Strong TypeScript, Next.js, and Core Web Vitals production depth. Closing browser observability (OpenTelemetry RUM) and cross-team architecture RFC skills will elevate readiness for Staff-track roles.',
  skill_gaps: [
    { skill: 'TypeScript & Next.js', currentLevel: 90, targetLevel: 90, evidenceNote: '4 yrs production delivery' },
    { skill: 'Core Web Vitals', currentLevel: 84, targetLevel: 85, evidenceNote: 'LCP 3.4s -> 1.6s verified' },
    { skill: 'Testing & E2E CI', currentLevel: 76, targetLevel: 85, evidenceNote: 'Playwright checkout suite' },
    { skill: 'System Design & RFCs', currentLevel: 58, targetLevel: 85, evidenceNote: 'Component primitives across 12 screens' },
    { skill: 'Browser Observability', currentLevel: 35, targetLevel: 80, evidenceNote: 'Missing in 2 recent target JDs' }
  ],
  recommended_skills: [
    { skill: 'OpenTelemetry Web RUM', priority: 'high', reason: 'Appeared as a gap in GoTo Financial & Stripe applications.' },
    { skill: 'Frontend System Design & RFCs', priority: 'high', reason: 'Key differentiator moving from Mid-Senior to Staff Frontend.' },
    { skill: 'GraphQL Cache Normalization', priority: 'medium', reason: 'Strengthens partial match across regional fintech roles.' }
  ],
  portfolio_projects: [
    {
      title: 'Checkout Telemetry & RUM Inspector',
      description: 'Open-source Next.js checkout sandbox instrumented with OpenTelemetry Web SDK and p75 Core Web Vitals latency charts.',
      targetGap: 'Browser Observability (RUM)',
      deliverables: ['OTel Web instrumentation', 'Synthetic + RUM dashboard', 'Architecture README']
    },
    {
      title: 'Accessible Multi-Currency Fintech UI Kit',
      description: 'Six WCAG AA form, table, and IDR/USD/SGD currency primitives with automated Playwright keyboard accessibility tests.',
      targetGap: 'Design System Governance',
      deliverables: ['Token spec', 'Playwright a11y suite', 'RFC documentation']
    }
  ],
  progression_paths: [
    { role: 'Senior Frontend Engineer', timeframe: 'Ready now', requirements: ['System design articulation', 'CI performance budgets'] },
    { role: 'Staff Frontend Architect', timeframe: '12–18 months', requirements: ['Cross-squad RFC leadership', 'Full-stack RUM observability'] }
  ],
  market_prep: [
    'Prepare two crisp 5-minute architecture stories around PayFlow checkout migration.',
    'Practice live degraded-network and idempotency trade-offs in Interview Coach.'
  ],
  evidence_sources: ['Nadia_Kusuma_FE_v2.pdf', '8 Tracked Applications', 'GoTo Financial Match (82%)'],
  created_at: '2026-11-22T19:00:00Z'
};

export const DEMO_ROADMAP: LearningRoadmapRow = {
  id: 'rm-1',
  user_id: DEMO_USER_ID,
  career_insight_id: 'ci-1',
  title: '8-Week Senior-to-Staff Frontend Roadmap',
  target_role: 'Senior / Staff Frontend Engineer',
  progress_pct: 50,
  milestones: [
    {
      id: 'm1',
      phase: 'Weeks 1–2',
      title: 'Document PayFlow Checkout Case Study',
      description: 'Structure LCP 3.4s -> 1.6s root-cause analysis into a crisp architecture narrative.',
      resources: ['Chrome DevTools Performance Guide'],
      completed: true
    },
    {
      id: 'm2',
      phase: 'Weeks 3–4',
      title: 'Next.js Caching & Idempotent Mutations',
      description: 'Master force-dynamic vs cache tags and server-side checkout verification.',
      resources: ['Next.js App Router Architecture Docs'],
      completed: true
    },
    {
      id: 'm3',
      phase: 'Weeks 5–6',
      title: 'OpenTelemetry Browser RUM Tracing',
      description: 'Instrument fetch spans, web-vitals, and error correlation in a live Next.js app.',
      resources: ['OpenTelemetry JS Browser Docs'],
      completed: false
    },
    {
      id: 'm4',
      phase: 'Weeks 7–8',
      title: 'Senior Technical System Design Mocks',
      description: 'Complete 3 Senior technical rounds in Interview Coach targeting 88+ overall score.',
      resources: ['ApplyMate Interview Coach'],
      completed: false
    }
  ],
  created_at: '2026-11-22T19:00:00Z',
  updated_at: '2026-11-22T19:00:00Z'
};

export const DEMO_AUTOMATION_RULES: AutomationRuleRow[] = [
  { id: 'ar-1', user_id: DEMO_USER_ID, trigger_event: 'resume.uploaded', action_type: 'run_resume_analysis', is_enabled: true, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
  { id: 'ar-2', user_id: DEMO_USER_ID, trigger_event: 'job_description.saved', action_type: 'offer_job_match', is_enabled: true, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
  { id: 'ar-3', user_id: DEMO_USER_ID, trigger_event: 'application.created', action_type: 'init_application_history', is_enabled: true, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
  { id: 'ar-4', user_id: DEMO_USER_ID, trigger_event: 'interview.scheduled', action_type: 'create_interview_reminder', is_enabled: true, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
  { id: 'ar-5', user_id: DEMO_USER_ID, trigger_event: 'interview.completed', action_type: 'offer_interview_report', is_enabled: true, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
  { id: 'ar-6', user_id: DEMO_USER_ID, trigger_event: 'application.rejected', action_type: 'offer_rejection_review', is_enabled: false, config: {}, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' }
];

export const DEMO_AUTOMATION_EXECUTIONS: AutomationExecutionRow[] = [
  {
    id: 'ae-1',
    user_id: DEMO_USER_ID,
    rule_id: 'ar-1',
    trigger_event: 'resume.uploaded',
    action_type: 'run_resume_analysis',
    entity_id: VER_V2_ID,
    idempotency_key: 'resume.uploaded:run_resume_analysis:demo1',
    status: 'succeeded',
    retry_count: 0,
    error_message: null,
    payload: {},
    started_at: '2026-11-22T16:03:50Z',
    completed_at: '2026-11-22T16:04:00Z',
    created_at: '2026-11-22T16:03:50Z'
  },
  {
    id: 'ae-2',
    user_id: DEMO_USER_ID,
    rule_id: 'ar-4',
    trigger_event: 'interview.scheduled',
    action_type: 'create_interview_reminder',
    entity_id: 'app-4',
    idempotency_key: 'interview.scheduled:create_interview_reminder:demo2',
    status: 'succeeded',
    retry_count: 0,
    error_message: null,
    payload: {},
    started_at: '2026-11-20T16:30:05Z',
    completed_at: '2026-11-20T16:30:06Z',
    created_at: '2026-11-20T16:30:05Z'
  }
];
