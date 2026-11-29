'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Download, RefreshCw, Shield, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { usePathname, useRouter } from '@/lib/i18n/routing';
import { formatDate } from '@/lib/utils';
import type {
  AutomationExecutionRow,
  AutomationRuleRow,
  ExperienceLevel,
  ProfileRow
} from '@/types/database';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const RULE_LABELS: Record<string, { title: string; desc: string }> = {
  run_resume_analysis: {
    title: 'New Resume Uploaded → Auto-Run AI Analysis',
    desc: 'Runs structured resume audit automatically once PDF/DOCX extraction completes.'
  },
  offer_job_match: {
    title: 'Job Description Saved → Offer Automatic Matching',
    desc: 'Notifies you to match newly saved job descriptions against your primary resume.'
  },
  init_application_history: {
    title: 'Application Created → Initialize Tracking History',
    desc: 'Logs baseline status history whenever a new application is created.'
  },
  create_interview_reminder: {
    title: 'Interview Scheduled → Create Reminder',
    desc: 'Creates reminder notifications ahead of scheduled interview timestamps.'
  },
  offer_interview_report: {
    title: 'Interview Completed → Evaluation Report Notification',
    desc: 'Alerts you with a direct link when an interview simulation finishes.'
  },
  offer_rejection_review: {
    title: 'Application Rejected → Offer Outcome Analysis',
    desc: 'Suggests reviewing missing skills to improve subsequent applications.'
  }
};

export function SettingsWorkspace({
  initialProfile,
  initialRules,
  initialExecutions,
  avatarUrl: initialAvatarUrl
}: {
  initialProfile: ProfileRow | null;
  initialRules: AutomationRuleRow[];
  initialExecutions: AutomationExecutionRow[];
  avatarUrl: string | null;
}) {
  const t = useTranslations('settings');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';
  const router = useRouter();
  const pathname = usePathname();

  const [tab, setTab] = React.useState<'profile' | 'language' | 'automation' | 'privacy'>('profile');
  const [fullName, setFullName] = React.useState(initialProfile?.full_name ?? '');
  const [headline, setHeadline] = React.useState(initialProfile?.headline ?? '');
  const [targetRole, setTargetRole] = React.useState(initialProfile?.target_role ?? '');
  const [location, setLocation] = React.useState(initialProfile?.location ?? '');
  const [experienceLevel, setExperienceLevel] = React.useState<ExperienceLevel>(
    initialProfile?.experience_level ?? 'mid'
  );
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(initialAvatarUrl);
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [rules, setRules] = React.useState<AutomationRuleRow[]>(initialRules);
  const [executions, setExecutions] = React.useState<AutomationExecutionRow[]>(initialExecutions);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          headline,
          target_role: targetRole,
          location,
          experience_level: experienceLevel
        })
      });
      if (res.ok) {
        toast.success('Profile updated');
        router.refresh();
      } else {
        toast.error(tCommon('errorGeneric'));
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'Avatar upload failed');
      return;
    }
    setAvatarUrl(data.avatarUrl);
    toast.success('Profile picture updated');
  }

  async function switchLanguage(nextLang: 'en' | 'id') {
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: nextLang })
    }).catch(() => null);
    router.replace(pathname, { locale: nextLang });
  }

  async function toggleRule(ruleId: string, enabled: boolean) {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, is_enabled: enabled } : r)));
    const res = await fetch('/api/automations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ruleId, is_enabled: enabled })
    });
    if (!res.ok) {
      toast.error('Failed to update rule');
    }
  }

  async function retryExecution(executionId: string) {
    const res = await fetch('/api/automations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ executionId })
    });
    if (res.ok) {
      toast.success('Retry triggered');
      const refresh = await fetch('/api/automations');
      if (refresh.ok) {
        const d = await refresh.json();
        setExecutions(d.executions ?? []);
      }
    } else {
      toast.error('Retry failed');
    }
  }

  async function deleteAllResumes() {
    if (!window.confirm('Permanently delete ALL your uploaded resumes and private files?')) return;
    const res = await fetch('/api/privacy/data', { method: 'DELETE' });
    if (res.ok) {
      toast.success('All uploaded resumes deleted');
      router.refresh();
    } else {
      toast.error(tCommon('errorGeneric'));
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Sub-navigation */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:col-span-3 lg:flex-col">
        {(
          [
            ['profile', t('tabs.profile')],
            ['language', t('tabs.language')],
            ['automation', t('tabs.automation')],
            ['privacy', t('tabs.privacy')]
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`shrink-0 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
              tab === k
                ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="space-y-5 lg:col-span-9">
        {tab === 'profile' ? (
          <Card className="p-5">
            <form onSubmit={saveProfile} className="space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('profileTitle')}</h2>

              <div className="flex items-center gap-4">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt="Profile avatar"
                    className="h-14 w-14 rounded-full border border-[#E2E8F0] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2563EB] text-base font-bold text-white">
                    {(fullName || 'AM').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                    />
                  </label>
                  <p className="mt-1 text-[11px] text-[#64748B]">JPG, PNG, or WebP · Max 2 MB</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Full Name</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{t('headline')}</Label>
                  <Input
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Frontend Engineer · TypeScript & React"
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('targetRole')}</Label>
                  <Input
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t('location')}</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Jakarta, Indonesia"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>{t('experienceLevel')}</Label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs"
                  >
                    <option value="student">University Student</option>
                    <option value="fresh_graduate">Fresh Graduate</option>
                    <option value="junior">Junior (1–2 yrs)</option>
                    <option value="mid">Mid-Level (3–5 yrs)</option>
                    <option value="senior">Senior (5+ yrs)</option>
                    <option value="lead">Lead / Staff</option>
                    <option value="career_switcher">Career Switcher</option>
                  </select>
                </div>
              </div>

              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? tCommon('saving') : tCommon('save')}
              </Button>
            </form>
          </Card>
        ) : tab === 'language' ? (
          <Card className="space-y-4 p-5 text-xs">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('languageTitle')}</h2>
              <p className="mt-0.5 text-[#64748B]">{t('languageSub')}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  locale === 'en'
                    ? 'border-[#2563EB] bg-[#EFF6FF]/60'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="font-semibold text-[#0F172A]">English (EN)</div>
                <div className="mt-0.5 text-[#64748B]">
                  International interface and English AI feedback
                </div>
              </button>
              <button
                type="button"
                onClick={() => switchLanguage('id')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  locale === 'id'
                    ? 'border-[#2563EB] bg-[#EFF6FF]/60'
                    : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="font-semibold text-[#0F172A]">Bahasa Indonesia (ID)</div>
                <div className="mt-0.5 text-[#64748B]">
                  Antarmuka lengkap dan analisis AI berbahasa Indonesia
                </div>
              </button>
            </div>
          </Card>
        ) : tab === 'automation' ? (
          <>
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">{t('automationTitle')}</h2>
                <p className="text-xs text-[#64748B]">{t('automationSub')}</p>
              </div>
              {rules.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Sign in with Supabase configured to manage your 6 default automation rules.
                </p>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {rules.map((rule) => {
                    const meta = RULE_LABELS[rule.action_type] ?? {
                      title: `${rule.trigger_event} → ${rule.action_type}`,
                      desc: ''
                    };
                    return (
                      <div key={rule.id} className="flex items-center justify-between gap-4 py-3">
                        <div>
                          <div className="text-xs font-semibold text-[#0F172A]">{meta.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#64748B]">{meta.desc}</div>
                        </div>
                        <Switch
                          checked={rule.is_enabled}
                          onCheckedChange={(val) => toggleRule(rule.id, val)}
                          aria-label={meta.title}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-[#E2E8F0] px-5 py-3.5">
                <h3 className="text-sm font-semibold text-[#0F172A]">{t('executionHistory')}</h3>
              </div>
              {executions.length === 0 ? (
                <p className="p-5 text-xs text-[#64748B]">{tCommon('noData')}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Trigger → Action</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 font-medium">Retries</th>
                        <th className="px-4 py-2.5 font-medium">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {executions.map((ex) => (
                        <tr key={ex.id}>
                          <td className="px-4 py-2.5 font-medium text-[#0F172A]">
                            {ex.trigger_event} → {ex.action_type}
                            {ex.error_message ? (
                              <div className="text-[11px] text-[#DC2626]">{ex.error_message}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge
                              variant={
                                ex.status === 'succeeded'
                                  ? 'success'
                                  : ex.status === 'failed'
                                    ? 'danger'
                                    : 'default'
                              }
                            >
                              {ex.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 font-mono">
                            {ex.retry_count}
                            {ex.status === 'failed' ? (
                              <button
                                type="button"
                                onClick={() => retryExecution(ex.id)}
                                className="ml-2 inline-flex items-center gap-1 text-[#2563EB] hover:underline"
                              >
                                <RefreshCw className="h-3 w-3" />
                                {tCommon('retry')}
                              </button>
                            ) : null}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[#64748B]">
                            {formatDate(ex.created_at, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        ) : (
          <Card className="space-y-4 p-5 text-xs">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <Shield className="h-4 w-4 text-[#2563EB]" />
              {t('privacyTitle')}
            </h2>
            <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 leading-relaxed text-[#475569]">
              {t('privacyBody')}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" asChild>
                <a href="/api/privacy/data" download="applymate-data-export.json">
                  <Download className="h-3.5 w-3.5" />
                  {t('exportData')}
                </a>
              </Button>
              <Button variant="destructive" onClick={deleteAllResumes}>
                <Trash2 className="h-3.5 w-3.5" />
                {t('deleteAccount')}
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
