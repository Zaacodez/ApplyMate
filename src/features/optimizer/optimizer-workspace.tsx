'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertTriangle, Check, Download, Save, Shield, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorAlert } from '@/components/shared/primitives';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export interface SuggestionItem {
  id: string;
  section: string;
  category: string;
  before: string;
  after: string;
  reason: string;
  actionVerbsUsed: string[];
  fabricationCheck: {
    hasPotentialFabrication: boolean;
    flaggedTokens: string[];
    flaggedMetrics: string[];
  };
}

export function OptimizerWorkspace({
  versions,
  jobs,
  defaultVersionId,
  defaultJobId,
  initialSourceText = '',
  initialSuggestions = []
}: {
  versions: VersionOption[];
  jobs: Array<{ id: string; label: string }>;
  defaultVersionId?: string;
  defaultJobId?: string;
  initialSourceText?: string;
  initialSuggestions?: SuggestionItem[];
}) {
  const t = useTranslations('optimizer');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [resumeVersionId, setResumeVersionId] = React.useState(defaultVersionId || versions[0]?.id || '');
  const [targetJobId, setTargetJobId] = React.useState(defaultJobId || '');
  const [sourceText, setSourceText] = React.useState(initialSourceText);
  const [suggestions, setSuggestions] = React.useState<SuggestionItem[]>(initialSuggestions);
  const [decisions, setDecisions] = React.useState<Record<string, 'pending' | 'accepted' | 'rejected'>>(() => {
    const map: Record<string, 'pending' | 'accepted' | 'rejected'> = {};
    initialSuggestions.forEach((s, idx) => {
      map[s.id] = idx === 0 ? 'accepted' : 'pending';
    });
    return map;
  });
  const [editedAfter, setEditedAfter] = React.useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    initialSuggestions.forEach((s) => {
      map[s.id] = s.after;
    });
    return map;
  });
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const acceptedCount = Object.values(decisions).filter((d) => d === 'accepted').length;

  function buildFinalOptimizedText(): string {
    let result = sourceText;
    for (const s of suggestions) {
      if (decisions[s.id] === 'accepted') {
        const replacement = editedAfter[s.id] ?? s.after;
        if (result.includes(s.before)) {
          result = result.replace(s.before, replacement);
        } else {
          result = `${result}\n\n[${s.section}]\n${replacement}`;
        }
      }
    }
    return result;
  }

  async function handleGenerate() {
    if (!resumeVersionId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/optimize-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeVersionId,
          targetJobId: targetJobId || undefined,
          language: locale
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      const list = (data.suggestions ?? []) as SuggestionItem[];
      setSourceText(data.sourceText ?? '');
      setSuggestions(list);
      const initDec: Record<string, 'pending'> = {};
      const initEdit: Record<string, string> = {};
      for (const s of list) {
        initDec[s.id] = 'pending';
        initEdit[s.id] = s.after;
      }
      setDecisions(initDec);
      setEditedAfter(initEdit);
      toast.success(`Generated ${list.length} grounded rewrite suggestions`);
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveVersion() {
    if (!resumeVersionId || !sourceText) return;
    setSaving(true);
    try {
      const optimizedText = buildFinalOptimizedText();
      const res = await fetch('/api/ai/optimize-resume', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceVersionId: resumeVersionId,
          targetJobId: targetJobId || null,
          optimizedText
        })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? 'Could not save version');
        return;
      }
      toast.success(`Saved as version v${data.version.version_number} (original preserved)`);
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(format: 'pdf' | 'docx') {
    const content = buildFinalOptimizedText();
    if (!content) return;
    const res = await fetch('/api/exports/document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        format,
        filename: 'applymate-optimized-resume',
        title: 'Optimized Resume',
        subtitle: 'Generated & verified in ApplyMate (original preserved)',
        sections: [{ heading: 'Resume Content', paragraphs: content.split('\n\n') }]
      })
    });
    if (!res.ok) {
      toast.error('Export failed');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `applymate-optimized-resume.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Anti-Fabrication Guardrail Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs text-[#065F46]">
        <div className="flex items-center gap-2.5">
          <Shield className="h-4 w-4 shrink-0 text-[#059669]" />
          <span>{t('guardBanner')}</span>
        </div>
        {suggestions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-[#059669]">
              {acceptedCount}/{suggestions.length} {t('accepted')}
            </span>
            <Button variant="secondary" size="sm" onClick={() => handleExport('docx')}>
              <Download className="h-3.5 w-3.5" />
              {tCommon('exportDocx')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleExport('pdf')}>
              <Download className="h-3.5 w-3.5" />
              {tCommon('exportPdf')}
            </Button>
            <Button size="sm" onClick={handleSaveVersion} disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? tCommon('saving') : t('saveVersion')}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Selector Toolbar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={resumeVersionId}
              onChange={(e) => setResumeVersionId(e.target.value)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium"
            >
              {versions.length === 0 ? (
                <option value="">No resumes uploaded</option>
              ) : (
                versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))
              )}
            </select>

            <select
              value={targetJobId}
              onChange={(e) => setTargetJobId(e.target.value)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#475569]"
            >
              <option value="">{t('targetJobOptional')}</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={handleGenerate} disabled={loading || !resumeVersionId}>
            <Sparkles className="h-4 w-4" />
            {loading ? t('generating') : t('generateSuggestions')}
          </Button>
        </div>
      </Card>

      {error ? <ErrorAlert message={error} /> : null}

      {suggestions.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title={t('title')}
          description="Select a resume version (and optionally a target job description) to review side-by-side truthful rewrite suggestions."
        />
      ) : (
        <div className="space-y-4">
          {suggestions.map((s) => {
            const state = decisions[s.id] ?? 'pending';
            const flagged = s.fabricationCheck.hasPotentialFabrication;
            return (
              <Card key={s.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A]">{s.section}</span>
                    <Badge variant="default">{s.category}</Badge>
                    {state === 'accepted' ? (
                      <Badge variant="success">{t('accepted')}</Badge>
                    ) : state === 'rejected' ? (
                      <Badge variant="neutral">{t('rejected')}</Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={state === 'rejected' ? 'destructive' : 'secondary'}
                      onClick={() => setDecisions((p) => ({ ...p, [s.id]: 'rejected' }))}
                    >
                      <X className="h-3.5 w-3.5" />
                      {t('reject')}
                    </Button>
                    <Button
                      size="sm"
                      variant={state === 'accepted' ? 'default' : 'secondary'}
                      onClick={() => setDecisions((p) => ({ ...p, [s.id]: 'accepted' }))}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {t('accept')}
                    </Button>
                  </div>
                </div>

                {flagged ? (
                  <div className="flex items-center gap-2 border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-2 text-xs text-[#92400E]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    <span>
                      {t('flaggedWarning')}{' '}
                      <strong className="font-mono">
                        {[
                          ...s.fabricationCheck.flaggedTokens,
                          ...s.fabricationCheck.flaggedMetrics
                        ].join(', ')}
                      </strong>
                    </span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="space-y-1.5 bg-[#FEF2F2]/30 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
                      {t('beforeLabel')}
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">{s.before}</p>
                  </div>
                  <div className="space-y-1.5 bg-[#ECFDF5]/30 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                      {t('afterLabel')}
                    </div>
                    <Textarea
                      rows={3}
                      value={editedAfter[s.id] ?? s.after}
                      onChange={(e) =>
                        setEditedAfter((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="border-t border-[#F1F5F9] bg-white px-4 py-2 text-[11px] text-[#64748B]">
                  <strong>Why:</strong> {s.reason}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
