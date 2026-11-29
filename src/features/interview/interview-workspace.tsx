'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, Flag, MessageSquare, Play, Send } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { toast } from 'sonner';
import type {
  InterviewAnswerRow,
  InterviewDifficulty,
  InterviewQuestionRow,
  InterviewReportRow,
  InterviewSessionRow,
  InterviewType
} from '@/types/database';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { ErrorAlert, ScoreRing } from '@/components/shared/primitives';
import type { VersionOption } from '@/features/analyzer/analyzer-workspace';

export interface SessionSummary extends InterviewSessionRow {
  interview_reports?: { overall_score: number } | null;
}

export function InterviewWorkspace({
  versions,
  initialSessions,
  initialActiveSession = null,
  initialQuestions = [],
  initialAnswers = [],
  initialReport = null
}: {
  versions: VersionOption[];
  initialSessions: SessionSummary[];
  initialActiveSession?: InterviewSessionRow | null;
  initialQuestions?: InterviewQuestionRow[];
  initialAnswers?: InterviewAnswerRow[];
  initialReport?: InterviewReportRow | null;
}) {
  const t = useTranslations('interview');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';

  const [sessions, setSessions] = React.useState<SessionSummary[]>(initialSessions);
  const [activeSession, setActiveSession] = React.useState<InterviewSessionRow | null>(initialActiveSession);
  const [questions, setQuestions] = React.useState<InterviewQuestionRow[]>(initialQuestions);
  const [answers, setAnswers] = React.useState<InterviewAnswerRow[]>(initialAnswers);
  const [report, setReport] = React.useState<InterviewReportRow | null>(initialReport);

  // Setup state
  const [jobPosition, setJobPosition] = React.useState('Senior Frontend Engineer');
  const [interviewType, setInterviewType] = React.useState<InterviewType>('technical');
  const [difficulty, setDifficulty] = React.useState<InterviewDifficulty>('mid');
  const [language, setLanguage] = React.useState<'en' | 'id'>(locale);
  const [questionCount, setQuestionCount] = React.useState(5);
  const [resumeVersionId, setResumeVersionId] = React.useState(versions[0]?.id ?? '');

  // Live chat state
  const [draftAnswer, setDraftAnswer] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const answerMap = new Map(answers.map((a) => [a.question_id, a]));
  const unansweredQuestion = questions.find((q) => !answerMap.has(q.id)) ?? null;

  async function loadSession(id: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/ai/interview?sessionId=${id}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not load session');
        return;
      }
      setActiveSession(data.session);
      setQuestions(data.questions ?? []);
      setAnswers(data.answers ?? []);
      setReport(data.report ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          jobPosition,
          interviewType,
          difficulty,
          language,
          targetQuestionCount: questionCount,
          resumeVersionId: resumeVersionId || null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      setActiveSession(data.session);
      setQuestions(data.questions ?? []);
      setAnswers([]);
      setReport(null);
      setSessions((prev) => [data.session, ...prev]);
      toast.success('Interview started');
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setBusy(false);
    }
  }

  async function handleAnswer() {
    if (!activeSession || !unansweredQuestion || draftAnswer.trim().length < 5) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'answer',
          sessionId: activeSession.id,
          questionId: unansweredQuestion.id,
          answerText: draftAnswer.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      setAnswers((prev) => [...prev, data.answer]);
      if (data.nextQuestion) {
        setQuestions((prev) => [...prev, data.nextQuestion]);
      }
      setDraftAnswer('');
      if (data.readyToFinish) {
        toast.info('All questions answered! Click Finish & Generate Report.');
      }
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setBusy(false);
    }
  }

  async function handleFinish() {
    if (!activeSession) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'finish', sessionId: activeSession.id })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? tCommon('errorGeneric'));
        return;
      }
      setReport(data.report);
      setActiveSession((prev) => (prev ? { ...prev, status: 'completed' } : prev));
      toast.success('Evaluation report ready');
    } catch {
      setError(tCommon('errorGeneric'));
    } finally {
      setBusy(false);
    }
  }

  const radarData = report
    ? [
        { metric: 'Technical', score: report.criteria_scores.technicalAccuracy },
        { metric: 'Relevance', score: report.criteria_scores.relevance },
        { metric: 'Comm.', score: report.criteria_scores.communication },
        { metric: 'Clarity', score: report.criteria_scores.clarity },
        { metric: 'Complete', score: report.criteria_scores.completeness },
        { metric: 'Problem-Solving', score: report.criteria_scores.problemSolving }
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Config & History Sidebar */}
      <div className="space-y-4 lg:col-span-4">
        <Card className="p-5">
          <form onSubmit={handleStart} className="space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-[#0F172A]">{t('startSession')}</h2>

            <div className="space-y-1">
              <Label>{t('jobPosition')}</Label>
              <Input
                required
                value={jobPosition}
                onChange={(e) => setJobPosition(e.target.value)}
                placeholder="e.g. Backend Engineer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>{t('interviewType')}</Label>
                <select
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value as InterviewType)}
                  className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs"
                >
                  {(['hr', 'technical', 'behavioral', 'situational', 'general'] as const).map((k) => (
                    <option key={k} value={k}>
                      {t(`types.${k}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t('difficulty')}</Label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
                  className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs"
                >
                  {(['entry', 'mid', 'senior', 'lead'] as const).map((k) => (
                    <option key={k} value={k}>
                      {t(`difficulties.${k}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Language</Label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'en' | 'id')}
                  className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs"
                >
                  <option value="en">English</option>
                  <option value="id">Bahasa Indonesia</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t('questionCount')}</Label>
                <Input
                  type="number"
                  min={3}
                  max={10}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                />
              </div>
            </div>

            {versions.length > 0 ? (
              <div className="space-y-1">
                <Label>Resume Context (optional)</Label>
                <select
                  value={resumeVersionId}
                  onChange={(e) => setResumeVersionId(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2 text-xs"
                >
                  <option value="">None</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={busy}>
              <Play className="h-3.5 w-3.5" />
              {busy ? t('starting') : t('startSession')}
            </Button>
          </form>
        </Card>

        <Card className="space-y-3 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {t('history')} ({sessions.length})
          </h3>
          {sessions.length === 0 ? (
            <p className="text-xs text-[#64748B]">{tCommon('noData')}</p>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadSession(s.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors ${
                    activeSession?.id === s.id
                      ? 'border-[#2563EB] bg-[#EFF6FF]'
                      : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#0F172A]">{s.job_position}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {s.interview_type} · {s.difficulty} · {formatDate(s.started_at, locale)}
                    </div>
                  </div>
                  {s.interview_reports?.overall_score != null ? (
                    <Badge variant="default" className="font-mono shrink-0">
                      {s.interview_reports.overall_score}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">{s.status}</Badge>
                  )}
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Right Simulation / Report Panel */}
      <div className="space-y-4 lg:col-span-8">
        {error ? <ErrorAlert message={error} /> : null}

        {!activeSession ? (
          <Card className="flex min-h-[460px] flex-col items-center justify-center p-8 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-[#0F172A]">{t('title')}</h3>
            <p className="mt-1 max-w-md text-xs text-[#64748B]">{t('subtitle')}</p>
          </Card>
        ) : (
          <>
            {/* Session Header */}
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#0F172A]">{activeSession.job_position}</span>
                  <Badge variant="neutral">{activeSession.interview_type}</Badge>
                  <Badge variant="neutral">{activeSession.difficulty}</Badge>
                  <Badge variant="default" className="font-mono">
                    {answers.length} / {activeSession.target_question_count} answered
                  </Badge>
                </div>
                {answers.length > 0 && !report ? (
                  <Button variant="secondary" size="sm" onClick={handleFinish} disabled={busy}>
                    <Flag className="h-3.5 w-3.5" />
                    {t('finishReport')}
                  </Button>
                ) : null}
              </div>
              <Progress
                value={(answers.length / Math.max(1, activeSession.target_question_count)) * 100}
                className="mt-3"
              />
            </Card>

            {/* Report View */}
            {report ? (
              <div className="space-y-4">
                <Card className="grid grid-cols-1 items-center gap-6 p-5 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-6">
                    <div className="flex items-center gap-4">
                      <ScoreRing score={report.overall_score} size={92} stroke={8} />
                      <div>
                        <div className="text-xs font-medium text-[#64748B]">
                          {t('evaluationReport')}
                        </div>
                        <div className="text-base font-bold text-[#0F172A]">
                          Overall Interview Readiness
                        </div>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">{report.summary}</p>
                  </div>

                  <div className="h-[240px] md:col-span-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="#E2E8F0" />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} />
                        <Tooltip />
                        <Radar
                          dataKey="score"
                          stroke="#2563EB"
                          fill="#2563EB"
                          fillOpacity={0.18}
                          strokeWidth={2}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                  <Card className="space-y-2 p-4">
                    <div className="font-semibold text-[#059669]">Strengths</div>
                    <ul className="space-y-1.5 text-[#334155]">
                      {report.strengths.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </Card>
                  <Card className="space-y-2 p-4">
                    <div className="font-semibold text-[#D97706]">Areas to Strengthen</div>
                    <ul className="space-y-1.5 text-[#334155]">
                      {report.weaknesses.map((w, i) => (
                        <li key={i}>• {w}</li>
                      ))}
                    </ul>
                  </Card>
                </div>

                <Card className="space-y-2.5 p-4 text-xs">
                  <div className="font-semibold text-[#0F172A]">{t('studyTopics')}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {report.study_topics.map((topic, i) => (
                      <Badge key={i} variant="default">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </div>
            ) : null}

            {/* Live Q&A Transcript */}
            <Card className="overflow-hidden">
              <div className="space-y-4 p-5 text-xs leading-relaxed">
                {activeSession.introduction ? (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[#334155]">
                    <div className="mb-1 text-[11px] font-semibold text-[#2563EB]">
                      Interviewer Introduction
                    </div>
                    {activeSession.introduction}
                  </div>
                ) : null}

                {questions.map((q) => {
                  const ans = answerMap.get(q.id);
                  return (
                    <div key={q.id} className="space-y-3">
                      <div className="flex gap-3">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] font-bold text-[#2563EB]">
                          AI
                        </div>
                        <div className="max-w-[88%] space-y-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#2563EB]">
                            <span>
                              Question {q.sequence_no} · {q.question_category}
                            </span>
                            {q.is_followup ? <Badge variant="neutral">Follow-up</Badge> : null}
                          </div>
                          <p className="text-[#0F172A]">{q.question_text}</p>
                        </div>
                      </div>

                      {ans ? (
                        <>
                          <div className="flex justify-end">
                            <div className="max-w-[85%] rounded-xl bg-[#2563EB] p-3.5 text-white">
                              {ans.answer_text}
                            </div>
                          </div>
                          <div className="ml-10 space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                              <span className="font-semibold text-[#0F172A]">Evaluation Feedback</span>
                              <span className="font-mono text-[11px] text-[#2563EB]">
                                Tech {ans.scores.technicalAccuracy} · Clarity {ans.scores.clarity} ·
                                Relevance {ans.scores.relevance}
                              </span>
                            </div>
                            <p className="text-[#475569]">{ans.feedback}</p>
                            {ans.suggested_answer ? (
                              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[#0F172A]">
                                <strong>{t('suggestedAnswer')}:</strong> {ans.suggested_answer}
                              </div>
                            ) : null}
                          </div>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {unansweredQuestion && !report ? (
                <div className="space-y-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <Textarea
                    rows={3}
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    placeholder="Type your response clearly using concrete examples and reasoning..."
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      onClick={handleAnswer}
                      disabled={busy || draftAnswer.trim().length < 5}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {busy ? tCommon('loading') : t('submitAnswer')}
                    </Button>
                  </div>
                </div>
              ) : null}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
