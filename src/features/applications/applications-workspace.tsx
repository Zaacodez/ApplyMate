'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent
} from '@dnd-kit/core';
import {
  Calendar,
  ExternalLink,
  Kanban,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { toast } from 'sonner';
import type {
  ApplicationStatus,
  ApplicationStatusHistoryRow,
  JobApplicationRow
} from '@/types/database';
import { formatDate, formatSalaryRange } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/primitives';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

const STATUS_ORDER: Array<{ key: ApplicationStatus; color: string }> = [
  { key: 'wishlist', color: '#64748B' },
  { key: 'applied', color: '#2563EB' },
  { key: 'assessment', color: '#D97706' },
  { key: 'interview', color: '#7C3AED' },
  { key: 'offer', color: '#059669' },
  { key: 'rejected', color: '#DC2626' },
  { key: 'withdrawn', color: '#94A3B8' }
];

function KanbanColumn({
  status,
  label,
  dotColor,
  count,
  children
}: {
  status: ApplicationStatus;
  label: string;
  dotColor: string;
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`flex w-[260px] shrink-0 flex-col gap-2.5 rounded-xl border p-2.5 transition-colors ${
        isOver ? 'border-[#2563EB] bg-[#EFF6FF]/60' : 'border-[#E2E8F0] bg-[#F1F5F9]/70'
      }`}
    >
      <div className="flex items-center justify-between px-1.5 py-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dotColor }} />
          <span className="text-xs font-semibold text-[#0F172A]">{label}</span>
        </div>
        <span className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#64748B]">
          {count}
        </span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function DraggableAppCard({
  app,
  locale,
  onSelect,
  onStatusChange
}: {
  app: JobApplicationRow;
  locale: 'en' | 'id';
  onSelect: () => void;
  onStatusChange: (status: ApplicationStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: app.id
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-2xs transition-colors hover:border-[#2563EB] ${
        isDragging ? 'opacity-60 shadow-lg' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 text-left"
        >
          <div className="truncate text-xs font-semibold text-[#0F172A]">{app.company_name}</div>
          <div className="mt-0.5 line-clamp-2 text-xs text-[#475569]">{app.position_title}</div>
        </button>
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label="Drag card"
          className="cursor-grab rounded px-1 text-xs text-[#94A3B8] hover:bg-[#F1F5F9] active:cursor-grabbing"
        >
          ⋮⋮
        </button>
      </div>

      {app.salary_min || app.salary_max ? (
        <div className="mt-2 font-mono text-[11px] text-[#475569]">
          {formatSalaryRange(app.salary_min, app.salary_max, app.salary_currency)}
        </div>
      ) : null}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2 text-[11px] text-[#64748B]">
        <span>{formatDate(app.applied_at ?? app.created_at, locale)}</span>
        <select
          aria-label="Change status"
          value={app.status}
          onChange={(e) => onStatusChange(e.target.value as ApplicationStatus)}
          className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] text-[#334155]"
        >
          {STATUS_ORDER.map((s) => (
            <option key={s.key} value={s.key}>
              {s.key}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function ApplicationsWorkspace({
  initialApps,
  initialHistory,
  versions
}: {
  initialApps: JobApplicationRow[];
  initialHistory: ApplicationStatusHistoryRow[];
  versions: VersionOption[];
}) {
  const t = useTranslations('applications');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [apps, setApps] = React.useState<JobApplicationRow[]>(initialApps);
  const [history, setHistory] = React.useState<ApplicationStatusHistoryRow[]>(initialHistory);
  const [view, setView] = React.useState<'kanban' | 'list' | 'calendar' | 'analytics'>('kanban');
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);

  // New application form state
  const [company, setCompany] = React.useState('');
  const [position, setPosition] = React.useState('');
  const [location, setLocation] = React.useState('');
  const [jobUrl, setJobUrl] = React.useState('');
  const [status, setStatus] = React.useState<ApplicationStatus>('applied');
  const [resumeVersionId, setResumeVersionId] = React.useState(versions[0]?.id ?? '');
  const [salaryMin, setSalaryMin] = React.useState('');
  const [salaryMax, setSalaryMax] = React.useState('');
  const [salaryCurrency, setSalaryCurrency] = React.useState('IDR');
  const [nextInterviewAt, setNextInterviewAt] = React.useState('');
  const [followUpAt, setFollowUpAt] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const filteredApps = apps.filter((a) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.company_name.toLowerCase().includes(q) ||
      a.position_title.toLowerCase().includes(q) ||
      a.location.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedApp = apps.find((a) => a.id === selectedId) ?? null;
  const selectedHistory = history.filter((h) => h.application_id === selectedId);

  async function refreshAll() {
    const res = await fetch('/api/applications');
    if (!res.ok) return;
    const data = await res.json();
    setApps(data.applications ?? []);
    setHistory(data.history ?? []);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: company.trim(),
          position_title: position.trim(),
          location: location.trim(),
          job_url: jobUrl.trim(),
          status,
          resume_version_id: resumeVersionId || null,
          salary_min: salaryMin ? Number(salaryMin) : null,
          salary_max: salaryMax ? Number(salaryMax) : null,
          salary_currency: salaryCurrency,
          next_interview_at: nextInterviewAt ? new Date(nextInterviewAt).toISOString() : null,
          follow_up_at: followUpAt ? new Date(followUpAt).toISOString() : null,
          notes,
          language: locale
        })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? tCommon('errorGeneric'));
        return;
      }
      toast.success('Application added');
      setDialogOpen(false);
      setCompany('');
      setPosition('');
      setNotes('');
      await refreshAll();
    } finally {
      setSaving(false);
    }
  }

  async function moveStatus(appId: string, toStatus: ApplicationStatus) {
    const existing = apps.find((a) => a.id === appId);
    if (!existing || existing.status === toStatus) return;

    // Optimistic UI update
    setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, status: toStatus } : a)));

    const res = await fetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: toStatus, language: locale })
    });

    if (!res.ok) {
      toast.error('Failed to update status');
      await refreshAll();
      return;
    }
    toast.success(`Moved ${existing.company_name} to ${toStatus}`);
    await refreshAll();
  }

  async function handleDelete(appId: string) {
    if (!window.confirm('Delete this application permanently?')) return;
    const res = await fetch(`/api/applications/${appId}`, { method: 'DELETE' });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== appId));
      setSelectedId(null);
      toast.success('Application deleted');
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const toStatus = over.id as ApplicationStatus;
    if (STATUS_ORDER.some((s) => s.key === toStatus)) {
      moveStatus(String(active.id), toStatus);
    }
  }

  const analyticsData = STATUS_ORDER.map((s) => ({
    status: t(`statuses.${s.key}`),
    count: apps.filter((a) => a.status === s.key).length
  }));

  const calendarEvents = apps
    .filter((a) => a.next_interview_at || a.follow_up_at)
    .sort((a, b) =>
      String(a.next_interview_at ?? a.follow_up_at).localeCompare(
        String(b.next_interview_at ?? b.follow_up_at)
      )
    );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tCommon('search')}
              className="h-8 w-52 pl-8 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs"
          >
            <option value="all">All Statuses</option>
            {STATUS_ORDER.map((s) => (
              <option key={s.key} value={s.key}>
                {t(`statuses.${s.key}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 text-xs">
            {(['kanban', 'list', 'calendar', 'analytics'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  view === v
                    ? 'bg-white font-semibold text-[#0F172A] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {t(`views.${v}`)}
              </button>
            ))}
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                {t('addNew')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('addNew')}</DialogTitle>
                <DialogDescription>{t('subtitle')}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Company Name</Label>
                    <Input required value={company} onChange={(e) => setCompany(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Position Title</Label>
                    <Input required value={position} onChange={(e) => setPosition(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                      className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs"
                    >
                      {STATUS_ORDER.map((s) => (
                        <option key={s.key} value={s.key}>
                          {t(`statuses.${s.key}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Selected Resume</Label>
                    <select
                      value={resumeVersionId}
                      onChange={(e) => setResumeVersionId(e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs"
                    >
                      <option value="">None</option>
                      {versions.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label>Currency</Label>
                    <select
                      value={salaryCurrency}
                      onChange={(e) => setSalaryCurrency(e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs"
                    >
                      <option value="IDR">IDR</option>
                      <option value="USD">USD</option>
                      <option value="SGD">SGD</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Salary Min</Label>
                    <Input
                      type="number"
                      value={salaryMin}
                      onChange={(e) => setSalaryMin(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Salary Max</Label>
                    <Input
                      type="number"
                      value={salaryMax}
                      onChange={(e) => setSalaryMax(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{t('interviewDate')}</Label>
                    <Input
                      type="datetime-local"
                      value={nextInterviewAt}
                      onChange={(e) => setNextInterviewAt(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t('followUpDate')}</Label>
                    <Input
                      type="datetime-local"
                      value={followUpAt}
                      onChange={(e) => setFollowUpAt(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Location</Label>
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Job URL</Label>
                    <Input value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{t('notes')}</Label>
                  <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                    {tCommon('cancel')}
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? tCommon('saving') : tCommon('save')}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Views */}
      {apps.length === 0 ? (
        <EmptyState
          icon={<Kanban className="h-5 w-5" />}
          title={t('emptyTitle')}
          description={t('emptyDesc')}
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('addNew')}
            </Button>
          }
        />
      ) : view === 'kanban' ? (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {STATUS_ORDER.map((col) => {
              const items = filteredApps.filter((a) => a.status === col.key);
              return (
                <KanbanColumn
                  key={col.key}
                  status={col.key}
                  label={t(`statuses.${col.key}`)}
                  dotColor={col.color}
                  count={items.length}
                >
                  {items.map((app) => (
                    <DraggableAppCard
                      key={app.id}
                      app={app}
                      locale={locale}
                      onSelect={() => setSelectedId(app.id)}
                      onStatusChange={(nextSt) => moveStatus(app.id, nextSt)}
                    />
                  ))}
                </KanbanColumn>
              );
            })}
          </div>
        </DndContext>
      ) : view === 'list' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-medium">Company & Position</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">{t('salaryRange')}</th>
                <th className="px-4 py-3 font-medium">Applied</th>
                <th className="px-4 py-3 font-medium">Next Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredApps.map((app) => (
                <tr
                  key={app.id}
                  onClick={() => setSelectedId(app.id)}
                  className="cursor-pointer hover:bg-[#F8FAFC]"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0F172A]">{app.company_name}</div>
                    <div className="text-[#64748B]">{app.position_title}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="default">{t(`statuses.${app.status}`)}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#475569]">
                    {formatSalaryRange(app.salary_min, app.salary_max, app.salary_currency)}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {formatDate(app.applied_at ?? app.created_at, locale)}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {formatDate(app.next_interview_at ?? app.follow_up_at, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : view === 'calendar' ? (
        <Card className="space-y-3 p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <Calendar className="h-4 w-4 text-[#2563EB]" />
            Scheduled Interviews & Follow-up Reminders ({calendarEvents.length})
          </h3>
          {calendarEvents.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Add an interview date or follow-up reminder on any application to populate your schedule.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] text-xs">
              {calendarEvents.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => setSelectedId(ev.id)}
                  className="flex cursor-pointer items-center justify-between gap-3 py-3 hover:bg-[#F8FAFC]"
                >
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      {ev.company_name} — {ev.position_title}
                    </div>
                    <div className="text-[#64748B]">
                      {ev.next_interview_at
                        ? `Interview: ${formatDate(ev.next_interview_at, locale)}`
                        : `Follow-up: ${formatDate(ev.follow_up_at, locale)}`}
                    </div>
                  </div>
                  <Badge variant="default">{t(`statuses.${ev.status}`)}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card className="space-y-4 p-5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Pipeline Distribution</h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analyticsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Details & Audited Status History Drawer */}
      {selectedApp ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/30">
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[#E2E8F0] bg-white p-5 shadow-xl">
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div>
                  <Badge variant="default">{t(`statuses.${selectedApp.status}`)}</Badge>
                  <h3 className="mt-1.5 text-base font-bold text-[#0F172A]">
                    {selectedApp.company_name}
                  </h3>
                  <div className="text-[#475569]">
                    {selectedApp.position_title}
                    {selectedApp.location ? ` · ${selectedApp.location}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9]"
                  aria-label="Close drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[#64748B]">{t('salaryRange')}</div>
                  <div className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                    {formatSalaryRange(
                      selectedApp.salary_min,
                      selectedApp.salary_max,
                      selectedApp.salary_currency
                    )}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[#64748B]">{t('interviewDate')}</div>
                  <div className="mt-0.5 font-semibold text-[#0F172A]">
                    {formatDate(selectedApp.next_interview_at, locale)}
                  </div>
                </div>
              </div>

              {selectedApp.job_url ? (
                <a
                  href={selectedApp.job_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                >
                  Open Job Posting
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}

              {selectedApp.notes ? (
                <div className="space-y-1">
                  <div className="font-semibold text-[#0F172A]">{t('notes')}</div>
                  <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[#475569]">
                    {selectedApp.notes}
                  </p>
                </div>
              ) : null}

              <div className="space-y-2">
                <div className="font-semibold text-[#0F172A]">{t('statusHistory')}</div>
                <div className="ml-1 space-y-2.5 border-l-2 border-[#E2E8F0] pl-3">
                  {selectedHistory.length === 0 ? (
                    <div className="text-[#64748B]">No transitions recorded yet.</div>
                  ) : (
                    selectedHistory.map((h) => (
                      <div key={h.id}>
                        <div className="font-semibold text-[#0F172A]">
                          {h.from_status ?? 'New'} → {h.to_status}{' '}
                          <span className="ml-1 font-mono font-normal text-[#64748B]">
                            {formatDate(h.changed_at, locale)}
                          </span>
                        </div>
                        {h.note ? <div className="text-[#64748B]">{h.note}</div> : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
              <Button variant="destructive" size="sm" onClick={() => handleDelete(selectedApp.id)}>
                <Trash2 className="h-3.5 w-3.5" />
                {tCommon('delete')}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
