'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Download,
  FileText,
  SearchCheck,
  Sparkles,
  Star,
  Trash2,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/lib/i18n/routing';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorAlert } from '@/components/shared/primitives';

export interface ResumeListItem {
  id: string;
  title: string;
  is_primary: boolean;
  current_version_id: string | null;
  updated_at: string;
  versions: Array<{
    id: string;
    version_number: number;
    source_type: string;
    file_name: string;
    file_size_bytes: number;
    created_at: string;
  }>;
  latestScore?: number | null;
}

export function ResumesWorkspace({ initialResumes }: { initialResumes: ResumeListItem[] }) {
  const t = useTranslations('resumes');
  const tCommon = useTranslations('common');
  const tVal = useTranslations('validation');
  const locale = useLocale() as 'en' | 'id';

  const [resumes, setResumes] = React.useState<ResumeListItem[]>(initialResumes);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  async function refreshList() {
    const res = await fetch('/api/resumes');
    if (!res.ok) return;
    const data = await res.json();
    const scoreMap = new Map<string, number>();
    for (const a of data.analyses ?? []) {
      if (!scoreMap.has(a.resume_version_id)) {
        scoreMap.set(a.resume_version_id, a.overall_score);
      }
    }
    const merged: ResumeListItem[] = (data.resumes ?? []).map((r: ResumeListItem) => ({
      ...r,
      latestScore: r.current_version_id ? (scoreMap.get(r.current_version_id) ?? null) : null
    }));
    setResumes(merged);
  }

  async function handleUploadFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setError(tVal('fileType'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(tVal('fileSize'));
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('language', locale);

      const res = await fetch('/api/resumes', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      toast.success(`Uploaded ${file.name}`);
      await refreshList();
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSetPrimary(id: string) {
    const res = await fetch(`/api/resumes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_primary: true })
    });
    if (res.ok) {
      toast.success('Primary resume updated');
      await refreshList();
    }
  }

  async function handleDownload(id: string) {
    const res = await fetch(`/api/resumes/${id}/download`);
    const data = await res.json();
    if (!res.ok || !data.url) {
      toast.error(data.error ?? 'Download failed');
      return;
    }
    window.open(data.url, '_blank', 'noopener,noreferrer');
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}" and all its versions & analyses?`)) return;
    const res = await fetch(`/api/resumes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Resume deleted');
      setResumes((prev) => prev.filter((r) => r.id !== id));
    } else {
      toast.error(tCommon('errorGeneric'));
    }
  }

  return (
    <div className="space-y-5">
      <Card
        className="border-2 border-dashed border-[#CBD5E1] p-5 transition-colors hover:border-[#2563EB]"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleUploadFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('uploadTitle')}</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">{t('uploadHint')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleUploadFile(e.target.files?.[0])}
            />
            <Button
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              {uploading ? t('uploading') : t('chooseFile')}
            </Button>
          </div>
        </div>
      </Card>

      {error ? <ErrorAlert message={error} /> : null}

      {resumes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title={t('emptyTitle')}
          description={t('emptyDesc')}
          action={
            <Button onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              {t('chooseFile')}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {t('savedTitle')} ({resumes.length})
            </h2>
            <p className="text-xs text-[#64748B]">{t('savedSub')}</p>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {resumes.map((resume) => {
              const latestVersion = [...(resume.versions ?? [])].sort(
                (a, b) => b.version_number - a.version_number
              )[0];
              const sizeKb = latestVersion
                ? Math.max(1, Math.round(latestVersion.file_size_bytes / 1024))
                : 0;

              return (
                <div
                  key={resume.id}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[#F8FAFC] md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#0F172A]">
                          {resume.title}
                        </span>
                        {resume.is_primary ? (
                          <Badge variant="default">{t('primaryBadge')}</Badge>
                        ) : null}
                        {latestVersion ? (
                          <Badge variant="neutral" className="font-mono">
                            v{latestVersion.version_number} · {latestVersion.source_type}
                          </Badge>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        {latestVersion?.file_name ? (
                          <span className="font-mono">{latestVersion.file_name}</span>
                        ) : null}
                        {sizeKb > 0 ? <span>· {sizeKb} KB</span> : null}
                        <span>· {resume.versions?.length ?? 0} version(s)</span>
                        <span>· {formatDate(resume.updated_at, locale)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {resume.latestScore != null ? (
                      <Badge
                        variant={resume.latestScore >= 80 ? 'success' : 'warning'}
                        className="font-mono"
                      >
                        {resume.latestScore}/100
                      </Badge>
                    ) : null}
                    {!resume.is_primary ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetPrimary(resume.id)}
                      >
                        <Star className="h-3.5 w-3.5" />
                        {t('setPrimary')}
                      </Button>
                    ) : null}
                    <Button variant="secondary" size="sm" asChild>
                      <Link
                        href={
                          resume.current_version_id
                            ? `/analyzer?versionId=${resume.current_version_id}`
                            : '/analyzer'
                        }
                      >
                        <SearchCheck className="h-3.5 w-3.5" />
                        {t('analyze')}
                      </Link>
                    </Button>
                    <Button variant="secondary" size="sm" asChild>
                      <Link
                        href={
                          resume.current_version_id
                            ? `/optimizer?versionId=${resume.current_version_id}`
                            : '/optimizer'
                        }
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('optimize')}
                      </Link>
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDownload(resume.id)}
                      title={tCommon('download')}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDelete(resume.id, resume.title)}
                      title={tCommon('delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
