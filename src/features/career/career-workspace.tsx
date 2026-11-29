'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Compass, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { toast } from 'sonner';
import type { CareerInsightRow, LearningRoadmapRow } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorAlert, ScoreRing } from '@/components/shared/primitives';

export function CareerWorkspace({
  initialInsight,
  initialRoadmap,
  defaultTargetRole
}: {
  initialInsight: CareerInsightRow | null;
  initialRoadmap: LearningRoadmapRow | null;
  defaultTargetRole: string;
}) {
  const t = useTranslations('career');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [targetCareerPath, setTargetCareerPath] = React.useState(
    initialInsight?.target_career_path || defaultTargetRole || ''
  );
  const [insight, setInsight] = React.useState<CareerInsightRow | null>(initialInsight);
  const [roadmap, setRoadmap] = React.useState<LearningRoadmapRow | null>(initialRoadmap);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!targetCareerPath.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/career-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetCareerPath: targetCareerPath.trim(), language: locale })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      setInsight(data.insight);
      setRoadmap(data.roadmap ?? null);
      toast.success('Career insights generated');
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }

  async function toggleMilestone(milestoneId: string, nextVal: boolean) {
    if (!roadmap) return;
    const res = await fetch('/api/ai/career-intelligence', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roadmapId: roadmap.id, milestoneId, completed: nextVal })
    });
    const data = await res.json();
    if (res.ok && data.roadmap) {
      setRoadmap(data.roadmap);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <form
          onSubmit={handleGenerate}
          className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <Input
              value={targetCareerPath}
              onChange={(e) => setTargetCareerPath(e.target.value)}
              placeholder={`${t('targetCareer')} (e.g. Senior Frontend Engineer, Data Analyst)`}
              required
            />
          </div>
          <Button type="submit" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? t('generating') : t('generateInsights')}
          </Button>
        </form>
      </Card>

      {error ? <ErrorAlert message={error} /> : null}

      {!insight ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title={t('title')}
          description={t('disclaimer')}
        />
      ) : (
        <div className="space-y-5">
          {/* Readiness + Skill Gap Matrix */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="flex flex-col justify-between gap-4 p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">{t('readiness')}</h2>
                <Badge variant="default">Grounded</Badge>
              </div>
              <div className="flex items-center gap-4">
                <ScoreRing score={insight.readiness_score} size={92} stroke={8} />
                <div className="text-xs leading-relaxed text-[#475569]">
                  {insight.readiness_summary}
                </div>
              </div>
              <div className="space-y-1.5 border-t border-[#F1F5F9] pt-3">
                <div className="flex flex-wrap gap-1">
                  {insight.evidence_sources.map((src, i) => (
                    <Badge key={i} variant="neutral" className="text-[11px]">
                      {src}
                    </Badge>
                  ))}
                </div>
                <p className="text-[11px] text-[#64748B]">{t('disclaimer')}</p>
              </div>
            </Card>

            <Card className="space-y-3 p-5 lg:col-span-8">
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('skillGaps')}</h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={insight.skill_gaps} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="skill"
                      width={130}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="currentLevel" name="Current" fill="#2563EB" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="targetLevel" name="Target" fill="#CBD5E1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Learning Roadmap & Portfolio Projects */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="space-y-4 p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    {roadmap?.title || t('roadmap')}
                  </h3>
                  <p className="text-xs text-[#64748B]">{insight.target_career_path}</p>
                </div>
                {roadmap ? (
                  <span className="font-mono text-xs font-semibold text-[#2563EB]">
                    {roadmap.progress_pct}%
                  </span>
                ) : null}
              </div>

              {roadmap ? (
                <>
                  <Progress value={roadmap.progress_pct} />
                  <div className="space-y-2.5 text-xs">
                    {roadmap.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMilestone(m.id, !m.completed)}
                        className="flex w-full items-start gap-3 rounded-lg border border-[#E2E8F0] bg-white p-3 text-left transition-colors hover:border-[#2563EB]"
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            m.completed
                              ? 'border-[#2563EB] bg-[#2563EB] text-white'
                              : 'border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {m.completed ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <div className="space-y-0.5">
                          <div
                            className={`font-semibold ${
                              m.completed ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                            }`}
                          >
                            {m.phase} · {m.title}
                          </div>
                          <p className="text-[#64748B]">{m.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </Card>

            <div className="space-y-4 lg:col-span-5">
              <Card className="space-y-3 p-5 text-xs">
                <h3 className="text-sm font-semibold text-[#0F172A]">{t('portfolioProjects')}</h3>
                {insight.portfolio_projects.map((p, idx) => (
                  <div
                    key={idx}
                    className="space-y-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <div className="font-semibold text-[#0F172A]">{p.title}</div>
                    <p className="text-[#475569]">{p.description}</p>
                    <Badge variant="default">Closes: {p.targetGap}</Badge>
                  </div>
                ))}
              </Card>

              <Card className="space-y-3 p-5 text-xs">
                <h3 className="text-sm font-semibold text-[#0F172A]">{t('recommendedSkills')}</h3>
                <div className="space-y-2">
                  {insight.recommended_skills.map((rs, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#0F172A]">{rs.skill}</div>
                        <div className="text-[#64748B]">{rs.reason}</div>
                      </div>
                      <Badge
                        variant={
                          rs.priority === 'high'
                            ? 'danger'
                            : rs.priority === 'medium'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {rs.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
