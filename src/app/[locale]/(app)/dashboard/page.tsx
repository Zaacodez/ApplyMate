import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, Plus, Target, Upload } from 'lucide-react';
import { Link } from '@/lib/i18n/routing';
import { isDemoPreviewEnabled, isSupabaseConfigured } from '@/lib/supabase/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  DEMO_ANALYSES,
  DEMO_APPLICATIONS,
  DEMO_CAREER_INSIGHT,
  DEMO_PROFILE
} from '@/lib/demo-data';
import { formatDate } from '@/lib/utils';
import type {
  CareerInsightRow,
  JobApplicationRow,
  ResumeAnalysisRow
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScoreRing } from '@/components/shared/primitives';

export default async function DashboardPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('dashboard');
  const tCommon = await getTranslations('common');
  const loc = locale as 'en' | 'id';

  const demo = isDemoPreviewEnabled();
  let userName = demo ? DEMO_PROFILE.full_name : 'Workspace';
  let applications: JobApplicationRow[] = demo ? DEMO_APPLICATIONS : [];
  let analyses: ResumeAnalysisRow[] = demo ? DEMO_ANALYSES : [];
  let latestInsight: CareerInsightRow | null = demo ? DEMO_CAREER_INSIGHT : null;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profile }, { data: appRows }, { data: analysisRows }, { data: insights }] =
        await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
          supabase
            .from('job_applications')
            .select('*')
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false }),
          supabase
            .from('resume_analyses')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5),
          supabase
            .from('career_insights')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
        ]);

      userName = profile?.full_name || user.email?.split('@')[0] || 'there';
      applications = (appRows as JobApplicationRow[] | null) ?? [];
      analyses = (analysisRows as ResumeAnalysisRow[] | null) ?? [];
      latestInsight = (insights?.[0] as CareerInsightRow | undefined) ?? null;
    }
  }

  const totalApps = applications.length;
  const activeApps = applications.filter((a) =>
    ['applied', 'assessment', 'interview'].includes(a.status)
  ).length;
  const upcomingInterviews = applications.filter(
    (a) => a.next_interview_at && new Date(a.next_interview_at) >= new Date()
  );
  const latestAnalysis = analyses[0] ?? null;

  const assessmentOrLater = applications.filter((a) =>
    ['assessment', 'interview', 'offer'].includes(a.status)
  ).length;
  const interviewOrOffer = applications.filter((a) =>
    ['interview', 'offer'].includes(a.status)
  ).length;
  const offers = applications.filter((a) => a.status === 'offer').length;

  const pct = (n: number) => (totalApps > 0 ? Math.round((n / totalApps) * 100) : 0);

  return (
    <div className="space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
            {t('welcome', { name: userName })}
          </h2>
          <p className="mt-0.5 text-sm text-[#475569]">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/resumes">
              <Upload className="h-3.5 w-3.5" />
              {t('quickUpload')}
            </Link>
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/matcher">
              <Target className="h-3.5 w-3.5" />
              {t('quickMatch')}
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/applications">
              <Plus className="h-3.5 w-3.5" />
              {t('quickAddApp')}
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 Real-Data KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium text-[#64748B]">{t('kpi.totalApps')}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {totalApps}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">{offers} offer(s) recorded</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-[#64748B]">{t('kpi.activePipeline')}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {activeApps}
          </div>
          <div className="mt-1 text-xs text-[#059669]">Applied · Assessment · Interview</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-[#64748B]">{t('kpi.resumeHealth')}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {latestAnalysis ? `${latestAnalysis.overall_score}/100` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#2563EB]">
            {latestAnalysis
              ? `${latestAnalysis.weak_bullets.length} weak bullet(s) flagged`
              : 'Run Resume Analyzer'}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-[#64748B]">{t('kpi.upcomingInterviews')}</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
            {upcomingInterviews.length}
          </div>
          <div className="mt-1 text-xs text-[#D97706]">
            {upcomingInterviews[0]?.next_interview_at
              ? formatDate(upcomingInterviews[0].next_interview_at, loc)
              : 'No scheduled dates'}
          </div>
        </Card>
      </div>

      {/* Funnel & Resume Health */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="space-y-4 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">{t('funnelTitle')}</h3>
              <p className="text-xs text-[#64748B]">{t('funnelSubtitle')}</p>
            </div>
            <Badge variant="default" className="font-mono">
              {pct(interviewOrOffer)}% interview rate
            </Badge>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Total Tracked', count: totalApps, val: totalApps > 0 ? 100 : 0 },
              { label: 'Assessment+', count: assessmentOrLater, val: pct(assessmentOrLater) },
              { label: 'Interview+', count: interviewOrOffer, val: pct(interviewOrOffer) },
              { label: 'Offer', count: offers, val: pct(offers) }
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#334155]">{row.label}</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    {row.count} <span className="font-normal text-[#64748B]">({row.val}%)</span>
                  </span>
                </div>
                <Progress value={row.val} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('resumeHealthTitle')}</h3>
            <Link href="/analyzer" className="text-xs font-medium text-[#2563EB] hover:underline">
              {tCommon('viewAll')} →
            </Link>
          </div>
          {latestAnalysis ? (
            <div className="flex items-center gap-5">
              <ScoreRing score={latestAnalysis.overall_score} size={88} stroke={7} />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#475569]">Clarity</span>
                  <span className="font-mono font-semibold">{latestAnalysis.clarity_score}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Structure</span>
                  <span className="font-mono font-semibold">{latestAnalysis.structure_score}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Keywords</span>
                  <span className="font-mono font-semibold">{latestAnalysis.keyword_score}%</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">
              Upload a resume and run AI Resume Analyzer to see real health metrics here.
            </p>
          )}
          <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3 text-xs">
            <span className="text-[#64748B]">
              {latestAnalysis ? formatDate(latestAnalysis.created_at, loc) : 'No audit yet'}
            </span>
            <Link
              href="/optimizer"
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
            >
              Optimize CV
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Bottom 3 Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('upcomingTitle')}</h3>
            <Link href="/applications" className="text-xs text-[#2563EB] hover:underline">
              {tCommon('viewAll')}
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="text-xs text-[#64748B]">{tCommon('noData')}</p>
          ) : (
            <div className="space-y-2 text-xs">
              {upcomingInterviews.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex justify-between font-semibold text-[#0F172A]">
                    <span>{item.company_name}</span>
                    <span className="font-mono text-[#2563EB]">
                      {formatDate(item.next_interview_at, loc)}
                    </span>
                  </div>
                  <div className="text-[#64748B]">{item.position_title}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('recentAnalysesTitle')}</h3>
            <Link href="/analyzer" className="text-xs text-[#2563EB] hover:underline">
              {tCommon('viewAll')}
            </Link>
          </div>
          {analyses.length === 0 ? (
            <p className="text-xs text-[#64748B]">{tCommon('noData')}</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] text-xs">
              {analyses.slice(0, 4).map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-[#0F172A]">Resume Audit ({a.language.toUpperCase()})</div>
                    <div className="text-[11px] text-[#64748B]">{formatDate(a.created_at, loc)}</div>
                  </div>
                  <Badge variant="default" className="font-mono">
                    {a.overall_score}/100
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('careerRecsTitle')}</h3>
            <Link href="/career" className="text-xs text-[#2563EB] hover:underline">
              {tCommon('viewAll')}
            </Link>
          </div>
          {!latestInsight ? (
            <p className="text-xs text-[#64748B]">
              Generate grounded Career Intelligence insights to view recommended skills and roadmap tasks.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {latestInsight.recommended_skills.slice(0, 2).map((s, idx) => (
                <div key={idx} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="font-semibold text-[#0F172A]">{s.skill}</div>
                  <div className="mt-0.5 text-[#64748B]">{s.reason}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
