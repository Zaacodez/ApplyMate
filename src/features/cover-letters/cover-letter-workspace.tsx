'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Download, Mail, RefreshCw, Save, Shield } from 'lucide-react';
import { toast } from 'sonner';
import type { CoverLetterRow } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorAlert } from '@/components/shared/primitives';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export function CoverLetterWorkspace({
  versions,
  initialLetters,
  defaultVersionId
}: {
  versions: VersionOption[];
  initialLetters: CoverLetterRow[];
  defaultVersionId?: string;
}) {
  const t = useTranslations('coverLetters');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [letters, setLetters] = React.useState<CoverLetterRow[]>(initialLetters);
  const [active, setActive] = React.useState<CoverLetterRow | null>(initialLetters[0] ?? null);
  const [resumeVersionId, setResumeVersionId] = React.useState(defaultVersionId || versions[0]?.id || '');
  const [companyName, setCompanyName] = React.useState(initialLetters[0]?.company_name ?? '');
  const [positionTitle, setPositionTitle] = React.useState(initialLetters[0]?.position_title ?? '');
  const [jobDescription, setJobDescription] = React.useState('');
  const [tone, setTone] = React.useState<'professional' | 'warm' | 'concise' | 'executive'>('professional');
  const [templateKey, setTemplateKey] = React.useState<'modern' | 'classic' | 'concise'>('modern');
  const [language, setLanguage] = React.useState<'en' | 'id'>(locale);
  const [additionalContext, setAdditionalContext] = React.useState('');
  const [generating, setGenerating] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleGenerate(sectionKey?: string) {
    setError(null);
    if (!resumeVersionId || !companyName || !positionTitle || jobDescription.length < 20) {
      setError('Select a resume and enter company, position, and job description (20+ chars).');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeVersionId,
          companyName,
          positionTitle,
          jobDescription,
          tone,
          templateKey,
          language,
          additionalContext,
          sectionToRegenerate: sectionKey,
          existingLetterId: sectionKey ? active?.id : undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      const saved = data.coverLetter as CoverLetterRow;
      setActive(saved);
      setLetters((prev) => [saved, ...prev.filter((l) => l.id !== saved.id)]);
      if (data.fabricationCheck?.hasPotentialFabrication) {
        toast.warning('Review highlighted claims against your resume before exporting.');
      } else {
        toast.success(sectionKey ? 'Section regenerated' : 'Cover letter generated');
      }
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveDraft() {
    if (!active) return;
    setSaving(true);
    try {
      const res = await fetch('/api/ai/cover-letter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: active.id, sections: active.sections })
      });
      const data = await res.json();
      if (res.ok && data.coverLetter) {
        setActive(data.coverLetter);
        toast.success('Draft saved');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(format: 'pdf' | 'docx') {
    if (!active) return;
    const res = await fetch('/api/exports/document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        format,
        filename: `cover-letter-${active.company_name}`,
        title: `Cover Letter — ${active.position_title}`,
        subtitle: `${active.company_name} · Tone: ${active.tone}`,
        sections: [{ paragraphs: active.sections.map((s) => s.content) }]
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
    a.download = `cover-letter-${active.company_name.toLowerCase().replace(/\s+/g, '-')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Configuration Rail */}
      <Card className="space-y-4 self-start p-5 lg:col-span-4">
        <h2 className="text-sm font-semibold text-[#0F172A]">{t('parameters')}</h2>
        {error ? <ErrorAlert message={error} /> : null}

        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <Label>Resume</Label>
            <select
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
            <Label>Company Name</Label>
            <Input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Xendit"
            />
          </div>

          <div className="space-y-1">
            <Label>Position Title</Label>
            <Input
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              placeholder="e.g. Product Engineer"
            />
          </div>

          <div className="space-y-1">
            <Label>Job Description</Label>
            <Textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job requirements..."
            />
          </div>

          <div className="space-y-1">
            <Label>{t('tone')}</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['professional', 'warm', 'concise', 'executive'] as const).map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setTone(tk)}
                  className={`rounded-md border px-2 py-1.5 text-xs ${
                    tone === tk
                      ? 'border-[#2563EB] bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                      : 'border-[#E2E8F0] bg-white text-[#475569]'
                  }`}
                >
                  {t(`tones.${tk}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Language</Label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'id')}
                className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs"
              >
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t('template')}</Label>
              <select
                value={templateKey}
                onChange={(e) => setTemplateKey(e.target.value as 'modern' | 'classic' | 'concise')}
                className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs"
              >
                <option value="modern">{t('templates.modern')}</option>
                <option value="classic">{t('templates.classic')}</option>
                <option value="concise">{t('templates.concise')}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>{t('additionalContext')}</Label>
            <Textarea
              rows={2}
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="Optional highlights or motivation..."
            />
          </div>

          <Button className="w-full" onClick={() => handleGenerate()} disabled={generating}>
            <Mail className="h-4 w-4" />
            {generating ? t('generating') : t('generate')}
          </Button>
        </div>

        {letters.length > 0 ? (
          <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {t('savedDrafts')} ({letters.length})
            </div>
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {letters.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setActive(l)}
                  className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs ${
                    active?.id === l.id
                      ? 'bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                      : 'text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {l.company_name} — {l.position_title}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      {/* Right Editable Document Canvas */}
      <div className="lg:col-span-8">
        {!active ? (
          <EmptyState
            icon={<Mail className="h-5 w-5" />}
            title={t('title')}
            description="Configure your target company, tone, and language on the left to draft an editable, truthful cover letter."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  {active.company_name} · {active.position_title}
                </span>
                <Badge variant="success">
                  <Shield className="h-3 w-3" />
                  Grounded Draft
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={handleSaveDraft} disabled={saving}>
                  <Save className="h-3.5 w-3.5" />
                  {t('saveDraft')}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleExport('docx')}>
                  <Download className="h-3.5 w-3.5" />
                  {tCommon('exportDocx')}
                </Button>
                <Button size="sm" onClick={() => handleExport('pdf')}>
                  <Download className="h-3.5 w-3.5" />
                  {tCommon('exportPdf')}
                </Button>
              </div>
            </div>

            <div className="space-y-5 bg-white p-6">
              {active.sections.map((sec, idx) => (
                <div
                  key={sec.key}
                  className="space-y-2 rounded-lg border border-transparent p-3 transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      {sec.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGenerate(sec.key)}
                      disabled={generating}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:underline"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t('regenerateSection')}
                    </button>
                  </div>
                  <Textarea
                    rows={4}
                    value={sec.content}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setActive((prev) => {
                        if (!prev) return prev;
                        const copy = [...prev.sections];
                        copy[idx] = { ...sec, content: nextVal };
                        return { ...prev, sections: copy };
                      });
                    }}
                    className="text-sm leading-relaxed"
                  />
                  {sec.evidenceUsed.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {sec.evidenceUsed.map((ev, i) => (
                        <Badge key={i} variant="neutral" className="text-[11px]">
                          CV Proof: {ev}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
