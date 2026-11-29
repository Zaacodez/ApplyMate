'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  SearchCheck,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/lib/i18n/routing';
import { formatDate } from '@/lib/utils';
import type { ResumeAnalysisRow } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorAlert, ScoreRing } from '@/components/shared/primitives';

export interface VersionOption {
  id: string;
  label: string;
}

export function AnalyzerWorkspace({
  versions,
  initialAnalyses,
  defaultVersionId
}: {
  versions: VersionOption[];
  initialAnalyses: ResumeAnalysisRow[];
  defaultVersionId?: string;
}) {
  const t = useTranslations('analyzer');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [analyses, setAnalyses] = React.useState<ResumeAnalysisRow[]>(initialAnalyses);
  const [selectedVersionId, setSelectedVersionId] = React.useState<string>(
    defaultVersionId || versions[0]?.id || ''
  );
  const [activeId, setActiveId] = React.useState<string>(initialAnalyses[0]?.id || '');
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const active = analyses.find((a) => a.id === activeId) ?? analyses[0] ?? null;

  async function runAnalysis() {
    if (!selectedVersionId) return;
    setError(null);
    setRunning(true);
    try {
      const res = await fetch('/api/ai/analyze-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeVersionId: selectedVersionId, language: locale })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      const created = data.analysis as ResumeAnalysisRow;
      setAnalyses((prev) => [created, ...prev]);
      setActiveId(created.id);
      toast.success('Resume analysis complete');
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0F172A]"
              aria-label="Select resume version"
            >
              {versions.length === 0 ? (
                <option value="">No uploaded resumes</option>
              ) : (
                versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))
              )}
            </select>

            {analyses.length > 1 ? (
              <select
                value={active?.id ?? ''}
                onChange={(e) => setActiveId(e.target.value)}
                className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#475569]"
                aria-label="Saved analyses history"
              >
                {analyses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {formatDate(a.created_at, locale)} · {a.overall_score}/100 ({a.language.toUpperCase()})
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={runAnalysis} disabled={running || !selectedVersionId}>
              <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
              {running ? t('analyzing') : t('runAnalysis')}
            </Button>
            {active ? (
              <Button variant="secondary" asChild>
                <Link href={`/optimizer?versionId=${active.resume_version_id}`}>
                  <Sparkles className="h-4 w-4" />
                  {t('improveInOptimizer')}
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {error ? <ErrorAlert message={error} /> : null}

      {!active ? (
        <EmptyState
          icon={<SearchCheck className="h-5 w-5" />}
          title={t('emptyTitle')}
          description={t('emptyDesc')}
          action={
            versions.length > 0 ? (
              <Button onClick={runAnalysis} disabled={running}>
                {t('runAnalysis')}
              </Button>
            ) : (
              <Button asChild>
                <Link href="/resumes">Upload Resume</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Overall Score & Dimensions */}
          <Card className="grid grid-cols-1 items-center gap-6 p-5 lg:grid-cols-12">
            <div className="flex items-center gap-5 lg:col-span-4 lg:border-r lg:border-[#E2E8F0] lg:pr-6">
              <ScoreRing score={active.overall_score} size={96} stroke={8} />
              <div>
                <div className="text-xs font-medium text-[#64748B]">{t('overallScore')}</div>
                <div className="text-lg font-bold text-[#0F172A]">
                  {active.overall_score >= 80
                    ? 'Strong Foundation'
                    : active.overall_score >= 65
                      ? 'Solid — Targeted Fixes Needed'
                      : 'Needs Structural Rework'}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[#64748B]">
                  {t('atsDisclaimer')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:col-span-8">
              {[
                { label: 'Clarity & Impact', score: active.clarity_score },
                { label: 'Structure & Readability', score: active.structure_score },
                { label: 'Keyword Coverage', score: active.keyword_score },
                ...active.section_assessments.slice(0, 3).map((s) => ({
                  label: s.section,
                  score: s.score
                }))
              ].map((metric) => (
                <div key={metric.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#334155]">{metric.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                      {metric.score}%
                    </span>
                  </div>
                  <Progress
                    value={metric.score}
                    indicatorClassName={
                      metric.score >= 80
                        ? 'bg-[#059669]'
                        : metric.score >= 65
                          ? 'bg-[#2563EB]'
                          : 'bg-[#D97706]'
                    }
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                {t('strengths')}
              </h3>
              <ul className="space-y-2 text-xs text-[#334155]">
                {active.strengths.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-[#059669]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="space-y-3 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                {t('weaknesses')}
              </h3>
              <ul className="space-y-2 text-xs text-[#334155]">
                {active.weaknesses.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-[#D97706]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
                {active.missing_info.map((item, idx) => (
                  <li key={`m-${idx}`} className="flex gap-2">
                    <span className="font-bold text-[#DC2626]">•</span>
                    <span>Missing: {item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Weak Bullet Points */}
          {active.weak_bullets.length > 0 ? (
            <Card className="space-y-3 p-5">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {t('weakBullets')} ({active.weak_bullets.length})
              </h3>
              <div className="space-y-2.5">
                {active.weak_bullets.map((wb, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-xs">
                      <Badge variant="neutral">{wb.section}</Badge>
                      <div className="font-medium text-[#0F172A]">&ldquo;{wb.original}&rdquo;</div>
                      <div className="text-[#B45309]">{wb.issue}</div>
                      <div className="text-[#475569]">{wb.direction}</div>
                    </div>
                    <Button variant="secondary" size="sm" asChild className="shrink-0">
                      <Link href={`/optimizer?versionId=${active.resume_version_id}`}>
                        {t('improveInOptimizer')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Recommendations */}
          <Card className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('recommendations')}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {active.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">{rec.title}</span>
                    <Badge
                      variant={
                        rec.priority === 'high'
                          ? 'danger'
                          : rec.priority === 'medium'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {rec.priority}
                    </Badge>
                  </div>
                  <p className="text-[#475569] leading-relaxed">{rec.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
