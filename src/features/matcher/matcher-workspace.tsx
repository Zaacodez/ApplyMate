'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertTriangle, Check, Mail, Sparkles, Target, X } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/lib/i18n/routing';
import {
  DEFAULT_MATCH_WEIGHTS,
  type JobMatchRow,
  type MatchWeights
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorAlert, ScoreRing } from '@/components/shared/primitives';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export interface JobMatchWithMeta extends JobMatchRow {
  job_descriptions?: { company_name: string; position_title: string } | null;
}

export function MatcherWorkspace({
  versions,
  initialMatches,
  defaultWeights
}: {
  versions: VersionOption[];
  initialMatches: JobMatchWithMeta[];
  defaultWeights: MatchWeights;
}) {
  const t = useTranslations('matcher');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [matches, setMatches] = React.useState<JobMatchWithMeta[]>(initialMatches);
  const [activeId, setActiveId] = React.useState<string>(initialMatches[0]?.id ?? '');
  const [resumeVersionId, setResumeVersionId] = React.useState<string>(versions[0]?.id ?? '');
  const [companyName, setCompanyName] = React.useState('');
  const [positionTitle, setPositionTitle] = React.useState('');
  const [jobUrl, setJobUrl] = React.useState('');
  const [rawDescription, setRawDescription] = React.useState('');
  const [weights, setWeights] = React.useState<MatchWeights>(defaultWeights);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const weightSum =
    weights.technicalSkills +
    weights.experience +
    weights.education +
    weights.projects +
    weights.certifications;

  const active = matches.find((m) => m.id === activeId) ?? matches[0] ?? null;

  // Transparent deterministic preview when dragging weights on an existing report
  const previewScore = React.useMemo(() => {
    if (!active) return 0;
    if (weightSum <= 0) return 0;
    const c = active.category_scores;
    return Math.round(
      (c.technicalSkills * weights.technicalSkills +
        c.experience * weights.experience +
        c.education * weights.education +
        c.projects * weights.projects +
        c.certifications * weights.certifications) /
        weightSum
    );
  }, [active, weights, weightSum]);

  async function handleRunMatch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!resumeVersionId) {
      setError('Please upload and select a resume first.');
      return;
    }
    if (weightSum !== 100) {
      setError(`Scoring weights must sum to 100% (currently ${weightSum}%).`);
      return;
    }

    setRunning(true);
    try {
      const res = await fetch('/api/ai/match-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeVersionId,
          companyName,
          positionTitle,
          jobUrl,
          rawDescription,
          weights,
          language: locale
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      const created = data.match as JobMatchWithMeta;
      setMatches((prev) => [created, ...prev]);
      setActiveId(created.id);
      toast.success('Compatibility analysis saved');
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Input Form */}
      <Card className="p-5">
        <form onSubmit={handleRunMatch} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('pasteJd')}</h2>
              <p className="text-xs text-[#64748B]">{t('subtitle')}</p>
            </div>
            {matches.length > 1 ? (
              <select
                value={active?.id ?? ''}
                onChange={(e) => setActiveId(e.target.value)}
                className="h-8 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs text-[#475569]"
              >
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.job_descriptions?.position_title ?? 'Job Match'} · {m.compatibility_score}%
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="match-resume">{t('selectResume')}</Label>
              <select
                id="match-resume"
                value={resumeVersionId}
                onChange={(e) => setResumeVersionId(e.target.value)}
                className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
              >
                {versions.length === 0 ? (
                  <option value="">Upload a resume first</option>
                ) : (
                  versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="match-company">{t('companyName')}</Label>
              <Input
                id="match-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. GoTo Financial"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="match-position">{t('positionTitle')}</Label>
              <Input
                id="match-position"
                required
                value={positionTitle}
                onChange={(e) => setPositionTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="match-jd">{t('jdLabel')}</Label>
            <Textarea
              id="match-jd"
              required
              rows={4}
              value={rawDescription}
              onChange={(e) => setRawDescription(e.target.value)}
              placeholder="Paste the full job description including qualifications, required skills, and responsibilities..."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder={t('jobUrl')}
              className="max-w-sm text-xs"
            />
            <Button type="submit" disabled={running || !resumeVersionId || weightSum !== 100}>
              <Target className="h-4 w-4" />
              {running ? t('matching') : t('runMatch')}
            </Button>
          </div>
        </form>
      </Card>

      {error ? <ErrorAlert message={error} /> : null}

      {/* Configurable Weights + Deterministic Result */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex flex-col justify-between gap-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('scoreTitle')}</h3>
            <Badge variant="neutral">Formula Computed</Badge>
          </div>

          {active ? (
            <div className="flex items-center gap-5">
              <ScoreRing score={previewScore} size={102} stroke={8} />
              <div className="space-y-1.5 text-xs">
                <div className="text-sm font-semibold text-[#0F172A]">
                  {active.job_descriptions?.position_title ?? 'Compatibility Report'}
                </div>
                <p className="text-[#64748B] leading-snug">{t('scoreNote')}</p>
                <div className="font-mono text-[11px] text-[#475569]">
                  Keyword coverage: <strong>{active.keyword_coverage_pct}%</strong>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">{t('scoreNote')}</p>
          )}

          <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs">
            <span>
              Weight sum:{' '}
              <strong
                className={`font-mono ${weightSum === 100 ? 'text-[#059669]' : 'text-[#DC2626]'}`}
              >
                {weightSum}%
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setWeights(DEFAULT_MATCH_WEIGHTS)}
              className="font-medium text-[#2563EB] hover:underline"
            >
              {t('resetWeights')}
            </button>
          </div>
        </Card>

        <Card className="space-y-3 p-5 lg:col-span-7">
          <h3 className="text-sm font-semibold text-[#0F172A]">{t('weightsTitle')}</h3>
          <div className="space-y-3">
            {(
              [
                ['technicalSkills', t('weightTech')],
                ['experience', t('weightExp')],
                ['education', t('weightEdu')],
                ['projects', t('weightProj')],
                ['certifications', t('weightCert')]
              ] as const
            ).map(([key, label]) => {
              const catScore = active?.category_scores[key] ?? 0;
              return (
                <div key={key} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <span className="col-span-4 font-medium text-[#334155]">{label}</span>
                  <div className="col-span-4 flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={5}
                      value={weights[key]}
                      onChange={(e) =>
                        setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2563EB]"
                      aria-label={label}
                    />
                    <span className="w-9 text-right font-mono text-[#64748B]">{weights[key]}%</span>
                  </div>
                  <div className="col-span-4 flex items-center gap-2">
                    <Progress value={catScore} className="flex-1" />
                    <span className="w-8 text-right font-mono font-semibold text-[#0F172A]">
                      {active ? `${catScore}%` : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Report Body */}
      {!active ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No job matches yet"
          description="Paste a job description above and compare it against your uploaded resume to see evidence-backed compatibility."
        />
      ) : (
        <Card className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {active.job_descriptions?.company_name
                  ? `${active.job_descriptions.company_name} — `
                  : ''}
                {active.job_descriptions?.position_title ?? 'Match Breakdown'}
              </h3>
              <p className="text-xs text-[#64748B]">
                Experience alignment: {active.experience_alignment.candidateYears} yrs vs{' '}
                {active.experience_alignment.requiredYears} yrs required
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" asChild>
                <Link
                  href={`/optimizer?versionId=${active.resume_version_id}&jobId=${active.job_description_id}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('tailorResume')}
                </Link>
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <Link
                  href={`/cover-letters?versionId=${active.resume_version_id}&jobId=${active.job_description_id}`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {t('draftCover')}
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
            <div className="space-y-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#059669]">
                <Check className="h-4 w-4" />
                {t('matchingSkills')} ({active.matched_skills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {active.matched_skills.map((s, i) => (
                  <Badge key={i} variant="success">
                    {s.skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]/70 p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#B45309]">
                <AlertTriangle className="h-4 w-4" />
                {t('partialSkills')} ({active.partial_skills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {active.partial_skills.map((s, i) => (
                  <Badge key={i} variant="warning">
                    {s.skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2]/70 p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#DC2626]">
                <X className="h-4 w-4" />
                {t('missingSkills')} ({active.missing_skills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {active.missing_skills.map((s, i) => (
                  <Badge key={i} variant="danger">
                    {s.skill}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <Tabs defaultValue="evidence">
            <TabsList>
              <TabsTrigger value="evidence">{t('evidenceTab')}</TabsTrigger>
              <TabsTrigger value="interpretation">{t('interpretationTab')}</TabsTrigger>
            </TabsList>

            <TabsContent value="evidence">
              <div className="overflow-hidden rounded-lg border border-[#E2E8F0] text-xs">
                <div className="divide-y divide-[#F1F5F9]">
                  {active.extracted_evidence.map((ev, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-3 p-3.5 md:grid-cols-2">
                      <div>
                        <div className="text-[11px] font-semibold uppercase text-[#64748B]">
                          JD · {ev.category}
                        </div>
                        <p className="mt-0.5 text-[#0F172A]">{ev.jdRequirement}</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase text-[#64748B]">
                            Resume Proof
                          </span>
                          <Badge
                            variant={
                              ev.status === 'matched'
                                ? 'success'
                                : ev.status === 'partial'
                                  ? 'warning'
                                  : 'danger'
                            }
                          >
                            {ev.status}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[#334155]">{ev.resumeProof}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="interpretation">
              <div className="space-y-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 text-xs">
                <p className="text-[#0F172A] leading-relaxed">
                  <strong>Summary:</strong> {active.ai_interpretation.summary}
                </p>
                {active.ai_interpretation.potentialWeaknesses.length > 0 ? (
                  <div>
                    <div className="font-semibold text-[#1D4ED8]">Potential Weaknesses</div>
                    <ul className="mt-1 space-y-1 text-[#334155]">
                      {active.ai_interpretation.potentialWeaknesses.map((w, i) => (
                        <li key={i}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div>
                  <div className="font-semibold text-[#1D4ED8]">Actionable Recommendations</div>
                  <ul className="mt-1 space-y-1 text-[#334155]">
                    {active.recommendations.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      )}
    </div>
  );
}
